import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { test } from 'node:test';
import { encode } from 'cbor2';
import { createAppAttest } from '../src/app-attest.mjs';
import { createChallenges } from '../src/challenges.mjs';
import { createService } from '../src/service.mjs';
import {
  app as realApp,
  development,
  production,
} from './real-attestations.mjs';

const PACKAGE = 'com.example.app';
const APP = { teamIdentifier: 'TEAM123456', bundleIdentifier: PACKAGE };
const sha256 = (data) => createHash('sha256').update(data).digest();
const reject = (action, reason) =>
  reason ? { ok: false, action, reason } : { ok: false, action };

function goodVerdict(overrides = {}) {
  return {
    deviceIntegrity: { deviceRecognitionVerdict: ['MEETS_DEVICE_INTEGRITY'] },
    appIntegrity: {
      appRecognitionVerdict: 'PLAY_RECOGNIZED',
      packageName: PACKAGE,
    },
    accountDetails: { appLicensingVerdict: 'LICENSED' },
    ...overrides,
  };
}

/** A server whose Google decoder returns the token itself, which is a verdict. */
function setUp({ play, appAttest, now = Date.now } = {}) {
  const logs = [];
  const service = createService({
    challenges: createChallenges({ now }),
    keyChallenges: createChallenges({ now }),
    appAttest:
      appAttest ?? createAppAttest({ ...APP, environment: 'production' }),
    play: {
      packageName: PACKAGE,
      decode: async (token) => JSON.parse(token),
      ...play,
    },
    log: (line) => logs.push(line),
  });
  return { service, logs };
}

function playRequest(
  service,
  { type = 'play-standard', verdict, details } = {}
) {
  const { challenge } = service.issueChallenge();
  const clientData = JSON.stringify({ challenge, payload: 'item-42' });
  const digest = sha256(clientData);
  const token = JSON.stringify({
    requestDetails: {
      requestPackageName: PACKAGE,
      timestampMillis: String(Date.now()),
      ...(type === 'play-standard'
        ? { requestHash: digest.toString('base64') }
        : { nonce: digest.toString('base64url') }),
      ...details,
    },
    ...(verdict ?? goodVerdict()),
  });
  return { clientData, proof: { type, token } };
}

for (const type of ['play-standard', 'play-classic']) {
  test(`${type}: a good token passes once`, async () => {
    const { service } = setUp();
    const request = playRequest(service, { type });
    assert.deepEqual(await service.protectedRequest(request), {
      ok: true,
      result: 'Accepted: item-42',
    });
    assert.deepEqual(
      await service.protectedRequest(request),
      reject('new-request')
    );
  });

  test(`${type}: a token for another request is rejected`, async () => {
    const { service } = setUp();
    const { proof } = playRequest(service, { type });
    const other = playRequest(service, { type });
    assert.deepEqual(
      await service.protectedRequest({ ...other, proof }),
      reject('stop')
    );
  });
}

for (const [name, options, expected, play] of [
  [
    'a token for another package',
    { details: { requestPackageName: 'com.other' } },
    reject('stop'),
  ],
  [
    'an old token',
    { details: { timestampMillis: String(Date.now() - 6 * 60_000) } },
    reject('new-request'),
  ],
  [
    'a token without a time',
    { details: { timestampMillis: undefined } },
    reject('new-request'),
  ],
  [
    'no device verdict',
    { verdict: goodVerdict({ deviceIntegrity: {} }) },
    reject('ask-user', 'NO_DEVICE_INTEGRITY'),
  ],
  [
    'a build that Google Play does not know',
    {
      verdict: goodVerdict({
        appIntegrity: { appRecognitionVerdict: 'UNRECOGNIZED_VERSION' },
      }),
    },
    reject('ask-user', 'UNRECOGNIZED_VERSION'),
  ],
  [
    'an app that was not evaluated',
    {
      verdict: goodVerdict({
        appIntegrity: { appRecognitionVerdict: 'UNEVALUATED' },
      }),
    },
    reject('unknown'),
  ],
  [
    'another app from Google Play',
    {
      verdict: goodVerdict({
        appIntegrity: {
          appRecognitionVerdict: 'PLAY_RECOGNIZED',
          packageName: 'com.other',
        },
      }),
    },
    reject('stop'),
  ],
  [
    'an unlicensed account when a license is required',
    {
      verdict: goodVerdict({
        accountDetails: { appLicensingVerdict: 'UNLICENSED' },
      }),
    },
    reject('ask-user', 'UNLICENSED'),
    { requireLicense: true },
  ],
  [
    'an account that was not evaluated when a license is required',
    {
      verdict: goodVerdict({
        accountDetails: { appLicensingVerdict: 'UNEVALUATED' },
      }),
    },
    reject('unknown'),
    { requireLicense: true },
  ],
]) {
  test(`Play: ${name} gives ${expected.action}`, async () => {
    const { service, logs } = setUp({ play });
    assert.deepEqual(
      await service.protectedRequest(playRequest(service, options)),
      expected
    );
    assert.equal(logs.length, 1);
  });
}

for (const [status, action] of [
  [429, 'new-request'],
  [500, 'new-request'],
  [503, 'new-request'],
  [401, 'fix-integration'],
  [403, 'fix-integration'],
  [400, 'unknown'],
  [undefined, 'unknown'],
]) {
  test(`Play: decode error ${status} gives ${action}`, async () => {
    const decode = () =>
      Promise.reject(Object.assign(new Error('decode'), { status }));
    const { service } = setUp({ play: { decode } });
    assert.deepEqual(
      await service.protectedRequest(playRequest(service)),
      reject(action)
    );
  });
}

test('a request without a proof, or with a broken one, is rejected', async () => {
  const { service } = setUp();
  assert.deepEqual(
    await service.protectedRequest({ clientData: '{}' }),
    reject('stop')
  );
  for (const [clientData, proof] of [
    ['not json', { type: 'play-standard', token: '{}' }],
    [
      [JSON.stringify(service.issueChallenge())],
      { type: 'play-standard', token: '{}' },
    ],
    [
      JSON.stringify(service.issueChallenge()),
      { type: 'something-else', token: '{}' },
    ],
    [JSON.stringify(service.issueChallenge()), { type: 'play-standard' }],
  ]) {
    assert.deepEqual(
      await service.protectedRequest({ clientData, proof }),
      reject('fix-integration')
    );
  }
});

test('a challenge expires', () => {
  let time = 0;
  const challenges = createChallenges({ ttlMs: 10, now: () => time });
  const old = challenges.issue();
  time = 10;
  assert.equal(challenges.consume(old), false);
  assert.equal(challenges.consume(challenges.issue()), true);
  assert.equal(challenges.consume('made-up'), false);
});

for (const [environment, real] of Object.entries({ production, development })) {
  test(`App Attest: a real ${environment} key registers once`, () => {
    const appAttest = createAppAttest({ ...realApp, environment });
    appAttest.register(real);
    assert.ok(appAttest.isRegistered(real.keyId));
    assert.throws(() => appAttest.register(real), {
      action: 'new-key',
      message: /already registered/,
    });
  });
}

for (const [name, config, change, action, message] of [
  ['another challenge', {}, { challenge: 'other' }, 'new-key', /nonce/],
  ['another key ID', {}, { keyId: `${'A'.repeat(43)}=` }, 'new-key', /key/i],
  [
    'another app',
    { bundleIdentifier: 'com.other' },
    {},
    'new-key',
    /Attestation failed/,
  ],
  ['broken data', {}, { attestation: 'AAAA' }, 'new-key', /attestation/],
  [
    'another environment',
    { environment: 'development' },
    {},
    'fix-integration',
    /The key is for production/,
  ],
]) {
  test(`App Attest: a real key with ${name} gives ${action}`, () => {
    const appAttest = createAppAttest({
      ...realApp,
      environment: 'production',
      ...config,
    });
    assert.throws(() => appAttest.register({ ...production, ...change }), {
      action,
      message,
    });
    assert.equal(appAttest.isRegistered(production.keyId), false);
  });
}

/** Signs like the Secure Enclave does. Only Apple can make the attestation. */
function deviceKey() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', {
    namedCurve: 'P-256',
  });
  const pem = publicKey.export({ type: 'spki', format: 'pem' });
  return {
    verifyAttestation: () => ({ publicKey: pem, environment: 'production' }),
    assertion(clientData, counter, appId = `${APP.teamIdentifier}.${PACKAGE}`) {
      const authenticatorData = Buffer.alloc(37);
      sha256(appId).copy(authenticatorData);
      authenticatorData.writeUInt32BE(counter, 33);
      const nonce = sha256(
        Buffer.concat([authenticatorData, sha256(clientData)])
      );
      // cbor2 encodes a Buffer as JSON, not as bytes.
      return Buffer.from(
        encode({
          signature: new Uint8Array(sign('sha256', nonce, privateKey)),
          authenticatorData: new Uint8Array(authenticatorData),
        })
      ).toString('base64');
    },
  };
}

async function registered() {
  const device = deviceKey();
  const { service } = setUp({
    appAttest: createAppAttest({
      ...APP,
      environment: 'production',
      verifyAttestation: device.verifyAttestation,
    }),
  });
  const { challenge } = service.issueKeyChallenge();
  assert.deepEqual(
    await service.registerKey({ keyId: 'key', attestation: 'AA==', challenge }),
    { ok: true, result: 'key' }
  );
  const request = (counter, { appId, signed } = {}) => {
    const clientData = JSON.stringify({
      ...service.issueChallenge(),
      payload: 'item-42',
    });
    return {
      clientData,
      proof: {
        type: 'app-attest',
        keyId: 'key',
        assertion: device.assertion(signed ?? clientData, counter, appId),
      },
    };
  };
  return { service, request };
}

test('App Attest: signed requests pass while the counter goes up', async () => {
  const { service, request } = await registered();
  const first = request(1);
  assert.equal((await service.protectedRequest(first)).ok, true);
  assert.equal((await service.protectedRequest(request(2))).ok, true);
  assert.deepEqual(
    await service.protectedRequest(first),
    reject('new-request')
  );
  assert.deepEqual(
    await service.protectedRequest(request(2)),
    reject('new-request')
  );
  assert.equal((await service.protectedRequest(request(3))).ok, true);
});

test('App Attest: a changed request or another app gives unknown', async () => {
  const { service, request } = await registered();
  for (const options of [{ signed: 'other' }, { appId: 'TEAM123456.other' }]) {
    assert.deepEqual(
      await service.protectedRequest(request(1, options)),
      reject('unknown')
    );
  }
});

test('App Attest: a used challenge or an unregistered key gives new-key', async () => {
  const { service, request } = await registered();
  const { challenge } = service.issueKeyChallenge();
  const key = { keyId: 'other', attestation: 'AA==', challenge };
  assert.equal((await service.registerKey(key)).ok, true);
  assert.deepEqual(
    await service.registerKey({ ...key, keyId: 'third' }),
    reject('new-key')
  );
  const signed = request(1);
  assert.deepEqual(
    await service.protectedRequest({
      ...signed,
      proof: { ...signed.proof, keyId: 'missing' },
    }),
    reject('new-key')
  );
});
