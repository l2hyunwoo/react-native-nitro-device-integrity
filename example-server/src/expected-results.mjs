/** What `example/src/serverChecks.ts` must find, for each kind of installation. */
const requests = {
  'first request': 'accepted',
  'second request': 'accepted',
  'same request again': 'new-request',
};

const offline = {
  'same call after going online': 'accepted',
};

const EXPECTED = {
  android: {
    checks: {
      ...requests,
      'changed request': 'stop',
      'Classic request': 'accepted',
      'short nonce': 'fix-integration NONCE_TOO_SHORT',
      'nonce that is not base64': 'fix-integration NONCE_IS_NOT_BASE64',
      'wrong project number': 'fix-integration CLOUD_PROJECT_NUMBER_IS_INVALID',
      'long request hash': 'fix-integration REQUEST_HASH_TOO_LONG',
    },
    offline: { offline: 'retry NETWORK_ERROR', ...offline },
  },
  ios: {
    checks: {
      ...requests,
      'changed request': 'unknown',
      'unknown key': 'new-key INVALID_KEY',
      'key attested twice': 'new-key INVALID_KEY',
      'DeviceCheck token': 'accepted',
      'server for the other environment': 'fix-integration',
    },
    offline: { offline: 'retry SERVER_UNAVAILABLE', ...offline },
  },
  sideloaded: {
    checks: { 'first request': 'ask-user UNRECOGNIZED_VERSION' },
    offline: {},
  },
};

/** Compares a report with the expected results. A missing result is a failure. */
export function compare(mode, results) {
  const isOffline = results.some(({ name }) => name === 'offline');
  const expected = EXPECTED[mode][isOffline ? 'offline' : 'checks'];
  const actual = Object.fromEntries(
    results.map((result) => [result.name, result.actual])
  );
  return Object.keys({ ...expected, ...actual }).map((name) => ({
    name,
    expected: expected[name] ?? '',
    actual: actual[name] ?? 'missing',
    result:
      expected[name] === undefined
        ? 'not judged'
        : expected[name] === actual[name]
          ? 'PASS'
          : 'FAIL',
  }));
}

/** The verdicts without the request data. */
export const verdictSummary = (payload) => ({
  device: payload?.deviceIntegrity?.deviceRecognitionVerdict ?? [],
  app: payload?.appIntegrity?.appRecognitionVerdict,
  license: payload?.accountDetails?.appLicensingVerdict,
});
