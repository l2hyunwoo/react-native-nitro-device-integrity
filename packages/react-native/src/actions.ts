import type { DeviceIntegrity } from './DeviceIntegrity.nitro';

/**
 * What to do about a failure.
 *
 * - `retry`: wait, then make the same call again with the same arguments.
 * - `prepare-provider`: call `prepareStandardProvider()`, then request again.
 * - `new-key`: drop the stored key ID, then generate and attest a new key. Do it
 *   once. If the new key also fails, stop.
 * - `ask-user`: tell the user what to fix, and try again when they ask to.
 * - `fix-integration`: change the code or the setup. This build keeps failing.
 * - `stop`: do not retry. Continue without a token and let your server decide.
 * - `unknown`: the platform did not tell what went wrong or what to do.
 */
export type IntegrityAction =
  | 'retry'
  | 'prepare-provider'
  | 'new-key'
  | 'ask-user'
  | 'fix-integration'
  | 'stop'
  | 'unknown';

interface IntegrityFailure extends Error {
  /** Documented error code. Missing when the native error has none. */
  code?: string;
  /** Name of the cause, for example `NETWORK_ERROR`. `UNKNOWN` when there is none. */
  reason: string;
  /** Explanation for developers. Do not show it to users. */
  hint: string;
}

/** An error rejected by a `DeviceIntegrity` method. */
export type IntegrityError = IntegrityFailure &
  (
    | {
        action: 'retry';
        /** Wait before each retry. Stop retrying when there are no more values. */
        retryDelaysMs: readonly number[];
      }
    | { action: Exclude<IntegrityAction, 'retry'>; retryDelaysMs?: undefined }
  );

/** Narrows a caught value to an error that carries an `action`. */
export function isIntegrityError(error: unknown): error is IntegrityError {
  return error instanceof Error && 'action' in error && 'reason' in error;
}

// https://developer.android.com/google/play/integrity/error-codes#retry-logic
const RETRY_DELAYS_MS: readonly number[] = [5_000, 10_000, 20_000];

type Failure = readonly [reason: string, action: IntegrityAction, hint: string];

const UNKNOWN: Failure = [
  'UNKNOWN',
  'unknown',
  'The platform did not tell what went wrong. Log error.code and error.message.',
];

const CLIENT_TRANSIENT_ERROR: Failure = [
  'CLIENT_TRANSIENT_ERROR',
  'retry',
  'A temporary problem on the device.',
];

const INVALID_PROJECT_NUMBER: Failure = [
  'CLOUD_PROJECT_NUMBER_IS_INVALID',
  'fix-integration',
  'Pass the number of the Google Cloud project where the Play Integrity API is enabled.',
];

const PLAY_FAILURES: Readonly<Record<string, Failure>> = {
  '-1': [
    'API_NOT_AVAILABLE',
    'unknown',
    'Google does not tell which of two causes it is. First check that the Play Integrity API is enabled in Play Console. If it is, ask the user to update the Google Play Store app.',
  ],
  '-2': [
    'PLAY_STORE_NOT_FOUND',
    'ask-user',
    'Ask the user to install or enable the official Google Play Store app.',
  ],
  '-3': [
    'NETWORK_ERROR',
    'retry',
    'The device cannot reach Google Play. If retries fail, ask the user to check the connection.',
  ],
  '-5': [
    'APP_NOT_INSTALLED',
    'stop',
    'The calling app is not installed, which can be an attack. Treat it as a failed integrity check.',
  ],
  '-6': [
    'PLAY_SERVICES_NOT_FOUND',
    'ask-user',
    'Ask the user to install, update, or enable Google Play services.',
  ],
  '-7': [
    'APP_UID_MISMATCH',
    'stop',
    'The app does not match the installed one, which can be an attack. Treat it as a failed integrity check.',
  ],
  '-8': [
    'TOO_MANY_REQUESTS',
    'retry',
    'The app was throttled or used up its daily quota. If retries fail, check the quota in Google Cloud Console.',
  ],
  '-9': [
    'CANNOT_BIND_TO_SERVICE',
    'ask-user',
    'Ask the user to update the Google Play Store app.',
  ],
  '-12': ['GOOGLE_SERVER_UNAVAILABLE', 'retry', 'Google had a server error.'],
  '-14': [
    'PLAY_STORE_VERSION_OUTDATED',
    'ask-user',
    'Ask the user to update the Google Play Store app.',
  ],
  '-15': [
    'PLAY_SERVICES_VERSION_OUTDATED',
    'ask-user',
    'Ask the user to update Google Play services.',
  ],
  '-16': INVALID_PROJECT_NUMBER,
  '-100': ['INTERNAL_ERROR', 'retry', 'Google Play had an internal error.'],
};

const STANDARD_FAILURES: Readonly<Record<string, Failure>> = {
  ...PLAY_FAILURES,
  '-17': [
    'REQUEST_HASH_TOO_LONG',
    'fix-integration',
    'Pass a requestHash shorter than 500 bytes, such as a base64 SHA-256 digest.',
  ],
  '-18': CLIENT_TRANSIENT_ERROR,
  '-19': [
    'INTEGRITY_TOKEN_PROVIDER_INVALID',
    'prepare-provider',
    'The provider expired, and one automatic refresh did not help.',
  ],
};

const CLASSIC_FAILURES: Readonly<Record<string, Failure>> = {
  ...PLAY_FAILURES,
  '-4': [
    'PLAY_STORE_ACCOUNT_NOT_FOUND',
    'ask-user',
    'Ask the user to update the Google Play Store app and sign in.',
  ],
  '-10': [
    'NONCE_TOO_SHORT',
    'fix-integration',
    'Use a nonce of at least 16 bytes before base64 encoding.',
  ],
  '-11': [
    'NONCE_TOO_LONG',
    'fix-integration',
    'Use a nonce shorter than 500 bytes before base64 encoding.',
  ],
  '-13': [
    'NONCE_IS_NOT_BASE64',
    'fix-integration',
    'Encode the nonce as URL-safe base64 without line breaks.',
  ],
  '-17': CLIENT_TRANSIENT_ERROR,
};

/** Our own codes and Apple codes that mean the same in every method. */
const COMMON_FAILURES: Readonly<Record<string, Failure>> = {
  UNSUPPORTED_PLATFORM: [
    'UNSUPPORTED_PLATFORM',
    'stop',
    'This method does not work on this device. Check providerType before you call it.',
  ],
  FEATURE_UNSUPPORTED: [
    'FEATURE_UNSUPPORTED',
    'stop',
    'This device does not support App Attest or DeviceCheck.',
  ],
  CLOUD_PROJECT_NUMBER_IS_INVALID: INVALID_PROJECT_NUMBER,
  PROVIDER_NOT_PREPARED: [
    'PROVIDER_NOT_PREPARED',
    'prepare-provider',
    'Call prepareStandardProvider() before requestIntegrityToken().',
  ],
  INVALID_BASE64: [
    'INVALID_BASE64',
    'fix-integration',
    'Pass clientDataHash as standard base64.',
  ],
};

const WRONG_HASH: Failure = [
  'INVALID_INPUT',
  'fix-integration',
  'Pass the base64 of a 32-byte SHA-256 digest as clientDataHash.',
];

function appleFailure(method: keyof DeviceIntegrity, reason: string): Failure {
  if (method === 'attestKey') {
    return reason === 'SERVER_UNAVAILABLE'
      ? [
          reason,
          'retry',
          'The device cannot reach Apple. Retry with the same key and clientDataHash, and keep the key if retries fail.',
        ]
      : [
          reason,
          'new-key',
          'Apple did not attest this key. Discard it. If a new key also fails, check the App Attest capability and the bundle ID.',
        ];
  }
  if (method === 'generateAssertion' && reason === 'INVALID_KEY') {
    return [
      reason,
      'new-key',
      'The key is missing, was never attested, or was rejected. Keys do not survive a reinstall or a move to another device.',
    ];
  }
  if (method === 'generateAssertion' && reason === 'INVALID_INPUT') {
    return [
      reason,
      'fix-integration',
      'Apple rejected the format of keyId or clientDataHash.',
    ];
  }
  if (method === 'getDeviceCheckToken') {
    return [
      reason,
      'unknown',
      'Apple did not tell what went wrong. Check that the app ID belongs to your Apple Developer account.',
    ];
  }
  return [reason, 'unknown', UNKNOWN[2]];
}

function findFailure(
  method: keyof DeviceIntegrity,
  code: string | undefined,
  nativeMessage: string
): Failure {
  const [, api, sdkCode] =
    /^(STANDARD|CLASSIC)_INTEGRITY_ERROR_(-?\d+)$/.exec(code ?? '') ?? [];
  if (sdkCode !== undefined) {
    const failures = api === 'STANDARD' ? STANDARD_FAILURES : CLASSIC_FAILURES;
    return failures[sdkCode] ?? UNKNOWN;
  }
  if (code !== undefined && code in COMMON_FAILURES) {
    return COMMON_FAILURES[code] ?? UNKNOWN;
  }
  // 1003 is the length check in DeviceIntegrity.swift. It runs before the key is
  // used. Apple reports INVALID_INPUT with its own number.
  if (code === 'INVALID_INPUT' && nativeMessage.includes(' Code=1003 ')) {
    return WRONG_HASH;
  }
  if (code !== undefined || nativeMessage.includes('Error Domain=')) {
    return appleFailure(method, code ?? 'UNKNOWN');
  }
  return UNKNOWN;
}

/** Adds the action for this failure to the error itself. */
export function withAction(
  error: Error & { code?: string },
  method: keyof DeviceIntegrity,
  nativeMessage: string
): Error {
  const [reason, action, hint] = findFailure(method, error.code, nativeMessage);
  return Object.assign(
    error,
    { reason, action, hint },
    action === 'retry' && { retryDelaysMs: RETRY_DELAYS_MS }
  );
}
