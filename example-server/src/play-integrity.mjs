import { createHash } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';
import { Rejection } from './reply.mjs';

/** Decodes a token on Google's servers with the credentials of a service account. */
export function createDecoder(packageName) {
  const auth = new GoogleAuth({
    scopes: 'https://www.googleapis.com/auth/playintegrity',
  });
  return async (token) => {
    const response = await auth.request({
      url: `https://playintegrity.googleapis.com/v1/${packageName}:decodeIntegrityToken`,
      method: 'POST',
      data: { integrity_token: token },
    });
    return response.data.tokenPayloadExternal;
  };
}

/**
 * Checks a Standard or Classic token for one request.
 *
 * @param {object} params
 * @param {'play-standard' | 'play-classic'} params.type
 * @param {string} params.token
 * @param {string} params.clientData The exact text that the app hashed.
 * @param {object} config
 * @param {string} config.packageName
 * @param {(token: string) => Promise<any>} config.decode
 * @param {boolean} [config.requireLicense]
 * @param {number} [config.maxAgeMs]
 * @param {() => number} [config.now]
 */
export async function verifyPlayToken(
  { type, token, clientData },
  {
    packageName,
    decode,
    requireLicense = false,
    maxAgeMs = 5 * 60_000,
    now = Date.now,
  }
) {
  const payload = await decode(token).catch((error) => {
    const status = error.status ?? error.response?.status;
    if (status === 429 || status >= 500) {
      throw new Rejection('new-request', `Google returned ${status}`);
    }
    if (status === 401 || status === 403) {
      throw new Rejection(
        'fix-integration',
        `Google returned ${status}. Check the service account and that the Play Integrity API is enabled`
      );
    }
    throw new Rejection('unknown', `Cannot decode the token: ${error.message}`);
  });

  // Check the request before the verdicts, as Google tells you to.
  const request = payload?.requestDetails ?? {};
  if (request.requestPackageName !== packageName) {
    throw new Rejection('stop', 'The token is for another package');
  }
  const bound = type === 'play-standard' ? request.requestHash : request.nonce;
  const digest = createHash('sha256').update(clientData).digest();
  if (
    typeof bound !== 'string' ||
    !digest.equals(Buffer.from(bound, 'base64'))
  ) {
    throw new Rejection('stop', 'The token is for another request');
  }
  const age = now() - Number(request.timestampMillis);
  if (!(age <= maxAgeMs)) {
    throw new Rejection('new-request', `The token is ${age} ms old`);
  }

  const device = payload.deviceIntegrity?.deviceRecognitionVerdict ?? [];
  if (!device.includes('MEETS_DEVICE_INTEGRITY')) {
    throw new Rejection(
      'ask-user',
      `Device verdict: ${JSON.stringify(device)}`,
      'NO_DEVICE_INTEGRITY'
    );
  }

  const app = payload.appIntegrity ?? {};
  if (app.appRecognitionVerdict === 'UNRECOGNIZED_VERSION') {
    throw new Rejection(
      'ask-user',
      'Google Play does not know this build',
      'UNRECOGNIZED_VERSION'
    );
  }
  if (app.appRecognitionVerdict !== 'PLAY_RECOGNIZED') {
    throw new Rejection('unknown', `App verdict: ${app.appRecognitionVerdict}`);
  }
  if (app.packageName !== packageName) {
    throw new Rejection('stop', `The app is ${app.packageName}`);
  }

  if (requireLicense) {
    const license = payload.accountDetails?.appLicensingVerdict;
    if (license === 'UNLICENSED') {
      throw new Rejection(
        'ask-user',
        'The account did not get the app from Google Play',
        'UNLICENSED'
      );
    }
    if (license !== 'LICENSED') {
      throw new Rejection('unknown', `License verdict: ${license}`);
    }
  }
}
