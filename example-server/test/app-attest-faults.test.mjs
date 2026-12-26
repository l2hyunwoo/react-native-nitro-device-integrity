/**
 * Runs the real app flow against the real server code for every combination of
 * up to MAX_FAULTS faults in the first requests, then without faults.
 *
 *   MAX_FAULTS=4 node --test test/app-attest-faults.test.mjs     Wider check
 */
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { encode } from 'cbor2';
import { createAppAttest } from '../src/app-attest.mjs';
import { createChallenges, KEY_CHALLENGE_TTL_MS } from '../src/challenges.mjs';
import { createService } from '../src/service.mjs';

const actions = new URL('../../packages/core/src/actions.ts', import.meta.url)
  .href;
registerHooks({
  resolve: (specifier, context, next) =>
    specifier === '@nitro-device-integrity/react-native'
      ? { url: actions, format: 'module-typescript', shortCircuit: true }
      : next(specifier, context),
});
const { withAction } = await import(actions);
const { createProtectedRequest } =
  await import('../../example/src/protectedRequest.ts');

const MAX_FAULTS = Number(process.env.MAX_FAULTS ?? 3);
const REQUESTS_WITH_FAULTS = 3;
const KEY_FAULTS = /the key is gone|two days pass/;
const TEAM = 'TEAM123456';
const PACKAGE = 'com.example.app';
const sha256 = (data) => createHash('sha256').update(data).digest();
// Key generation is slow, and a run never needs more than a few keys.
const KEY_PAIRS = Array.from({ length: 16 }, () =>
  generateKeyPairSync('ec', { namedCurve: 'P-256' })
);

function start(choose) {
  const keys = new Map();
  const trace = [];
  const acceptedData = new Set();
  let counter = 0;
  let time = 0;
  let made = 0;

  function reject(method, code) {
    const message = `${code}: x`;
    throw withAction(
      Object.assign(new Error(message), { code }),
      method,
      message
    );
  }

  // The rules of Apple's documentation for DCAppAttestService and DCError.
  const integrity = {
    providerType: 'appAttest',
    async generateKey() {
      const keyId = `key-${++made}`;
      keys.set(keyId, { pair: KEY_PAIRS[made - 1], attested: false });
      return keyId;
    },
    async attestKey(keyId, hash) {
      const key = keys.get(keyId);
      assert.ok(
        key.hash === undefined || key.hash === hash,
        'attestKey must be repeated with the same clientDataHash'
      );
      key.hash = hash;
      if (choose('attestKey', ['works', 'Apple is not reachable'])) {
        reject('attestKey', 'SERVER_UNAVAILABLE');
      }
      if (key.attested) reject('attestKey', 'INVALID_KEY');
      key.attested = true;
      return Buffer.from(keyId).toString('base64');
    },
    async generateAssertion(keyId, hash) {
      if (choose('generateAssertion', ['works', 'the key is gone'])) {
        keys.get(keyId).attested = false;
      }
      if (!keys.get(keyId).attested) reject('generateAssertion', 'INVALID_KEY');
      const authenticatorData = Buffer.alloc(37);
      sha256(`${TEAM}.${PACKAGE}`).copy(authenticatorData);
      authenticatorData.writeUInt32BE(++counter, 33);
      const nonce = sha256(
        Buffer.concat([authenticatorData, Buffer.from(hash, 'base64')])
      );
      const { privateKey } = keys.get(keyId).pair;
      return Buffer.from(
        encode({
          signature: new Uint8Array(sign('sha256', nonce, privateKey)),
          authenticatorData: new Uint8Array(authenticatorData),
        })
      ).toString('base64');
    },
  };

  const service = createService({
    challenges: createChallenges({ now: () => time }),
    keyChallenges: createChallenges({
      ttlMs: KEY_CHALLENGE_TTL_MS,
      now: () => time,
    }),
    appAttest: createAppAttest({
      teamIdentifier: TEAM,
      bundleIdentifier: PACKAGE,
      environment: 'production',
      verifyAttestation({ keyId, attestation, challenge }) {
        const { attested, hash, pair } = keys.get(keyId);
        assert.equal(attestation.toString(), keyId);
        assert.ok(attested, 'only an attested key can be registered');
        assert.equal(hash, sha256(challenge).toString('base64'));
        return {
          publicKey: pair.publicKey.export({ type: 'spki', format: 'pem' }),
          environment: 'production',
        };
      },
    }),
    play: {},
    log: () => {},
  });
  const routes = {
    '/challenge': service.issueChallenge,
    '/app-attest/challenge': service.issueKeyChallenge,
    '/app-attest/keys': service.registerKey,
    '/protected': service.protectedRequest,
  };

  async function post(path, body) {
    const fault = choose(path, ['works', 'request lost', 'reply lost']);
    if (fault === 1) throw new TypeError('Network request failed');
    const reply = await routes[path](JSON.parse(JSON.stringify(body)));
    if (path === '/protected' && reply.ok) {
      assert.ok(body.proof, 'a request without a proof was accepted');
      assert.ok(!acceptedData.has(body.clientData), 'accepted twice');
      acceptedData.add(body.clientData);
    }
    if (fault === 2) throw new TypeError('Network request failed');
    return reply;
  }

  const send = createProtectedRequest({
    integrity,
    post,
    sha256Base64: async (text) => sha256(text).toString('base64'),
    cloudProjectNumber: '1',
    wait: async () => {},
  });
  return {
    trace,
    keyCount: () => made,
    async send() {
      if (choose('before the request', ['nothing', 'two days pass'])) {
        time += 2 * KEY_CHALLENGE_TTL_MS;
      }
      try {
        return await send('item');
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        return { ok: false, action: 'network' };
      }
    },
  };
}

/** Calls `run` once for every sequence of choices with at most MAX_FAULTS faults. */
async function everyCombination(run) {
  let plan = [];
  let runs = 0;
  for (;;) {
    const taken = [];
    const trace = [];
    let quiet = false;
    const choose = (place, options) => {
      const index = taken.length;
      const faults = taken.filter(({ choice }) => choice > 0).length;
      if (quiet || faults === MAX_FAULTS) return 0;
      const choice = plan[index] ?? 0;
      taken.push({ choice, count: options.length });
      if (choice) trace.push(`${place}: ${options[choice]}`);
      return choice;
    };
    await run(choose, trace, () => (quiet = true));
    runs++;
    while (taken.length && taken.at(-1).choice === taken.at(-1).count - 1) {
      taken.pop();
    }
    if (!taken.length) return runs;
    plan = taken.map(({ choice }) => choice);
    plan[plan.length - 1]++;
  }
}

test('a genuine device recovers from every combination of faults', async (context) => {
  context.mock.method(console, 'warn', () => {});
  const stuck = new Map();
  const runs = await everyCombination(async (choose, trace, endFaults) => {
    const app = start(choose);
    try {
      for (let i = 0; i < REQUESTS_WITH_FAULTS; i++) await app.send();
      endFaults();
      const reply = await app.send();
      // The app may give up only after two keys really became useless.
      const uselessKeys = trace.filter((fault) =>
        KEY_FAULTS.test(fault)
      ).length;
      if (!reply.ok && uselessKeys < 2) {
        stuck.set(trace.join(' | '), reply.action);
      }
    } catch (error) {
      error.message += `\nafter: ${trace.join(' | ') || 'no fault'}`;
      throw error;
    }
  });
  const shortest = [...stuck].sort(
    ([a], [b]) => a.split('|').length - b.split('|').length
  );
  context.diagnostic(`${runs} runs, ${stuck.size} do not recover`);
  if (process.env.SHOW)
    console.log(shortest.slice(0, Number(process.env.SHOW)));
  assert.deepEqual(shortest.slice(0, 5), []);
});
