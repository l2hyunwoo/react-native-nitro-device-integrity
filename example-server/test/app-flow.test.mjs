import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { encode } from 'cbor2';
import { createAppAttest } from '../src/app-attest.mjs';
import { createChallenges, KEY_CHALLENGE_TTL_MS } from '../src/challenges.mjs';
import { compare } from '../src/expected-results.mjs';
import { createService } from '../src/service.mjs';

// Runs the TypeScript sources of the demo app and the library without React Native.
const actions = new URL('../../packages/core/src/actions.ts', import.meta.url)
  .href;
registerHooks({
  resolve: (specifier, context, next) => {
    if (specifier === '@nitro-device-integrity/react-native') {
      return { url: actions, format: 'module-typescript', shortCircuit: true };
    }
    return next(
      specifier === './protectedRequest' ? `${specifier}.ts` : specifier,
      context
    );
  },
});
const { withAction } = await import(actions);
const { createProtectedRequest } =
  await import('../../example/src/protectedRequest.ts');
const { runOfflineChecks, runServerChecks } =
  await import('../../example/src/serverChecks.ts');

const PACKAGE = 'com.example.app';
const TEAM = 'TEAM123456';
const sha256 = (data) => createHash('sha256').update(data).digest();
const failure = (method, code) =>
  withAction(
    Object.assign(new Error(`${code}: x`), { code }),
    method,
    `${code}: x`
  );

/**
 * The app flow connected to the real server code. `fail[method]` lists what each
 * call does: an error code to reject with, or undefined to work.
 */
function connect(providerType, fail = {}, { attests = () => true, now } = {}) {
  const calls = [];
  const waits = [];
  const posts = [];
  const devices = new Map();
  const step = (method, ...args) => {
    calls.push([method, ...args]);
    const code = fail[method]?.shift();
    if (code) throw failure(method, code);
  };
  let counter = 0;
  const integrity = {
    providerType,
    async prepareStandardProvider(number) {
      step('prepareStandardProvider', number);
    },
    async requestIntegrityToken(requestHash) {
      step('requestIntegrityToken', requestHash);
      return requestHash;
    },
    async requestClassicIntegrityToken(nonce, number) {
      step('requestClassicIntegrityToken', nonce, number);
      return nonce;
    },
    async getDeviceCheckToken() {
      step('getDeviceCheckToken');
      return 'token';
    },
    async generateKey() {
      step('generateKey');
      const keyId = `key-${devices.size + 1}`;
      devices.set(keyId, generateKeyPairSync('ec', { namedCurve: 'P-256' }));
      return keyId;
    },
    async attestKey(keyId, hash) {
      step('attestKey', keyId, hash);
      return 'AA==';
    },
    async generateAssertion(keyId, hash) {
      step('generateAssertion', keyId, hash);
      const authenticatorData = Buffer.alloc(37);
      sha256(`${TEAM}.${PACKAGE}`).copy(authenticatorData);
      authenticatorData.writeUInt32BE(++counter, 33);
      const nonce = sha256(
        Buffer.concat([authenticatorData, Buffer.from(hash, 'base64')])
      );
      // cbor2 encodes a Buffer as JSON, not as bytes.
      return Buffer.from(
        encode({
          signature: new Uint8Array(
            sign('sha256', nonce, devices.get(keyId).privateKey)
          ),
          authenticatorData: new Uint8Array(authenticatorData),
        })
      ).toString('base64');
    },
  };
  const service = createService({
    challenges: createChallenges({ now }),
    keyChallenges: createChallenges({ ttlMs: KEY_CHALLENGE_TTL_MS, now }),
    appAttest: createAppAttest({
      teamIdentifier: TEAM,
      bundleIdentifier: PACKAGE,
      environment: 'production',
      verifyAttestation({ keyId }) {
        if (!attests(keyId)) throw new Error('not attested');
        const { publicKey } = devices.get(keyId);
        return {
          publicKey: publicKey.export({ type: 'spki', format: 'pem' }),
          environment: 'production',
        };
      },
    }),
    play: {
      packageName: PACKAGE,
      async decode(requestHash) {
        let verdict = 'PLAY_RECOGNIZED';
        const status = fail.decode?.shift();
        if (typeof status === 'string') verdict = status;
        else if (status) throw Object.assign(new Error('decode'), { status });
        return {
          requestDetails: {
            requestPackageName: PACKAGE,
            requestHash,
            nonce: requestHash,
            timestampMillis: String(Date.now()),
          },
          deviceIntegrity: {
            deviceRecognitionVerdict: ['MEETS_DEVICE_INTEGRITY'],
          },
          appIntegrity: {
            appRecognitionVerdict: verdict,
            packageName: PACKAGE,
          },
        };
      },
    },
    log: () => {},
  });
  const routes = {
    '/challenge': service.issueChallenge,
    '/app-attest/challenge': service.issueKeyChallenge,
    '/app-attest/keys': service.registerKey,
    '/protected': service.protectedRequest,
  };
  const options = {
    integrity,
    post: async (path, body) => {
      posts.push(path);
      return routes[path](JSON.parse(JSON.stringify(body)));
    },
    sha256Base64: async (text) => sha256(text).toString('base64'),
    cloudProjectNumber: '123456789012',
    wait: async (ms) => {
      waits.push(ms);
    },
  };
  const send = createProtectedRequest(options);
  const count = (method) => calls.filter(([name]) => name === method).length;
  return { send, options, calls, waits, posts, count };
}

const accepted = { ok: true, result: 'Accepted: item-42' };
const times = (count, value) => Array.from({ length: count }, () => value);

test.beforeEach((context) => context.mock.method(console, 'warn', () => {}));

test('Android and iOS requests pass from the app to the server', async () => {
  const android = connect('playIntegrity');
  assert.deepEqual(await android.send('item-42'), accepted);
  assert.deepEqual(await android.send('item-42'), accepted);
  assert.equal(android.count('prepareStandardProvider'), 1);

  const ios = connect('appAttest');
  assert.deepEqual(await ios.send('item-42'), accepted);
  assert.deepEqual(await ios.send('item-42'), accepted);
  assert.equal(ios.count('attestKey'), 1);
});

test('retry repeats the same call after each delay, then stops', async () => {
  const works = connect('appAttest', {
    attestKey: times(3, 'SERVER_UNAVAILABLE'),
  });
  assert.deepEqual(await works.send('item-42'), accepted);
  assert.deepEqual(works.waits, [5_000, 10_000, 20_000]);
  const attests = works.calls.filter(([name]) => name === 'attestKey');
  assert.equal(attests.length, 4);
  for (const call of attests) assert.deepEqual(call, attests[0]);

  const fails = connect('appAttest', {
    attestKey: times(4, 'SERVER_UNAVAILABLE'),
  });
  assert.deepEqual(await fails.send('item-42'), {
    ok: false,
    action: 'retry',
    reason: 'SERVER_UNAVAILABLE',
  });
  // The next request starts again and keeps the key.
  assert.deepEqual(await fails.send('item-42'), accepted);
  assert.equal(fails.count('generateKey'), 1);
});

test('new-request makes a new token, and the waits have one limit', async () => {
  const works = connect('playIntegrity', {
    requestIntegrityToken: ['STANDARD_INTEGRITY_ERROR_-3'],
    decode: [503],
  });
  assert.deepEqual(await works.send('item-42'), accepted);
  assert.deepEqual(works.waits, [5_000, 10_000]);
  const hashes = works.calls
    .filter(([name]) => name === 'requestIntegrityToken')
    .map(([, hash]) => hash);
  assert.equal(hashes[0], hashes[1]);
  assert.notEqual(hashes[1], hashes[2]);

  const fails = connect('playIntegrity', { decode: times(4, 503) });
  assert.deepEqual(await fails.send('item-42'), {
    ok: false,
    action: 'new-request',
  });
  assert.equal(fails.waits.length, 3);
});

test('prepare-provider prepares once more, then stops', async () => {
  const code = 'STANDARD_INTEGRITY_ERROR_-19';
  const works = connect('playIntegrity', { requestIntegrityToken: [code] });
  assert.deepEqual(await works.send('item-42'), accepted);
  assert.equal(works.count('prepareStandardProvider'), 2);

  const fails = connect('playIntegrity', {
    requestIntegrityToken: times(9, code),
  });
  assert.equal((await fails.send('item-42')).action, 'prepare-provider');
  assert.equal(fails.count('requestIntegrityToken'), 2);
});

test('new-key replaces the key once, and never again until the app restarts', async () => {
  const lost = connect('appAttest', {
    generateAssertion: [undefined, 'INVALID_KEY'],
  });
  assert.deepEqual(await lost.send('item-42'), accepted);
  assert.deepEqual(await lost.send('item-42'), accepted);
  assert.equal(lost.count('generateKey'), 2);

  const refused = connect('appAttest', {}, { attests: () => false });
  for (let request = 0; request < 3; request++) {
    assert.equal((await refused.send('item-42')).action, 'stop');
  }
  assert.equal(refused.count('generateKey'), 2);
  // The server still sees each request, without a proof.
  const requests = refused.posts.filter((path) => path === '/protected');
  assert.equal(requests.length, 3);
});

test('a key survives a long time without a connection to Apple', async () => {
  let time = 0;
  const app = connect(
    'appAttest',
    { attestKey: times(4, 'SERVER_UNAVAILABLE') },
    { now: () => time }
  );
  assert.equal((await app.send('item-42')).action, 'retry');
  time = 60 * 60_000;
  assert.deepEqual(await app.send('item-42'), accepted);
  assert.equal(app.count('generateKey'), 1);
});

test('ask-user returns at once and prepares again on the next request', async () => {
  const app = connect('playIntegrity', {
    requestIntegrityToken: ['STANDARD_INTEGRITY_ERROR_-14'],
  });
  assert.deepEqual(await app.send('item-42'), {
    ok: false,
    action: 'ask-user',
    reason: 'PLAY_STORE_VERSION_OUTDATED',
  });
  assert.deepEqual(app.waits, []);
  assert.deepEqual(await app.send('item-42'), accepted);
  assert.equal(app.count('prepareStandardProvider'), 2);
});

test('other failures return without repeating the call', async () => {
  for (const [code, action] of [
    ['CLOUD_PROJECT_NUMBER_IS_INVALID', 'fix-integration'],
    ['UNSUPPORTED_PLATFORM', 'stop'],
    ['STANDARD_INTEGRITY_ERROR_-1', 'unknown'],
  ]) {
    const app = connect('unsupported', { prepareStandardProvider: [code] });
    assert.equal((await app.send('item-42')).action, action);
    assert.equal(app.calls.length, 1);
    assert.deepEqual(app.waits, []);
  }
});

const failedRows = (mode, results) =>
  compare(mode, results).filter(({ result }) => result === 'FAIL');

test('the device checks list what verify.mjs expects', async () => {
  const none = undefined;
  const android = connect('playIntegrity', {
    requestClassicIntegrityToken: [
      none,
      'CLASSIC_INTEGRITY_ERROR_-10',
      'CLASSIC_INTEGRITY_ERROR_-13',
      'CLASSIC_INTEGRITY_ERROR_-16',
    ],
    requestIntegrityToken: [none, none, 'STANDARD_INTEGRITY_ERROR_-17'],
  });
  assert.deepEqual(
    failedRows('android', await runServerChecks(android.options)),
    []
  );

  const ios = connect('appAttest', {
    attestKey: [none, 'INVALID_KEY'],
    generateAssertion: [none, none, 'INVALID_KEY'],
  });
  assert.deepEqual(
    failedRows('ios', [
      ...(await runServerChecks(ios.options)),
      { name: 'server for the other environment', actual: 'fix-integration' },
    ]),
    []
  );

  const sideloaded = connect('playIntegrity', {
    decode: times(3, 'UNRECOGNIZED_VERSION'),
  });
  assert.deepEqual(
    failedRows('sideloaded', await runServerChecks(sideloaded.options)),
    []
  );
});

test('the offline checks repeat the same call until it works', async () => {
  for (const [mode, provider, method, code] of [
    [
      'android',
      'playIntegrity',
      'requestClassicIntegrityToken',
      'CLASSIC_INTEGRITY_ERROR_-3',
    ],
    ['ios', 'appAttest', 'attestKey', 'SERVER_UNAVAILABLE'],
  ]) {
    const app = connect(provider, { [method]: times(3, code) });
    const results = await runOfflineChecks(app.options, app.options.wait);
    assert.deepEqual(failedRows(mode, results), []);
    assert.equal(app.waits.length, 3);
    const calls = app.calls.filter(([name]) => name === method);
    for (const call of calls) assert.deepEqual(call, calls[0]);
  }
});

test('a wrong or missing device result is a failure', () => {
  const rows = compare('sideloaded', [
    { name: 'first request', actual: 'accepted' },
  ]);
  assert.equal(rows[0].result, 'FAIL');
  assert.equal(failedRows('ios', []).length, 8);
});

test('the replay checks fail when the device never sent a proof', async () => {
  const app = connect('playIntegrity', {
    prepareStandardProvider: times(2, 'STANDARD_INTEGRITY_ERROR_-9'),
  });
  const failed = failedRows('android', await runServerChecks(app.options));
  const missing = failed.filter(({ actual }) => actual === 'missing');
  assert.deepEqual(
    missing.map(({ name }) => name),
    ['same request again', 'changed request']
  );
});
