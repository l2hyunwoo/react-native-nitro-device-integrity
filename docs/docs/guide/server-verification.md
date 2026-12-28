---
description: "Verify Play Integrity tokens and App Attest assertions on your backend before you accept a request."
---

# Verify on Your Server

This library only gets the tokens. Your server must verify them before it trusts a request. Never do this in the app, because a modified app can fake the result, and never put the keys from this page in the app.

For a small server that you can run, see [`example-server`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main/example-server). It verifies Play Integrity and App Attest results and tells the app what to do after a failure. Its tests use real Apple attestations, but it has not yet run against Google's servers or with a real device.

`example-server` has no login, so it does not tie challenges and keys to a user. It also does not check the validation category or the app version. In your real server, add the checks on this page.

The examples are for Node.js 24 or later. They use Google's [`google-auth-library`](https://github.com/googleapis/google-cloud-node-core/tree/main/packages/google-auth-library-nodejs) and the community library [`node-app-attest`](https://github.com/uebelack/node-app-attest):

```sh
npm install google-auth-library node-app-attest
```

## Play Integrity (Android)

Google encrypts the token. Your server sends it to Google, gets back the content as JSON, and checks that content.

### Create a service account

To ask Google to decode a token, your server needs a service account in the Google Cloud project that your app uses.

1. In the Google Cloud console, open [Create service account](https://console.cloud.google.com/iam-admin/serviceaccounts/create), and select the project that you linked in [Google setup](/guide/platform-setup#android-play-integrity). If your app is not on Google Play, select the project where you turned on the Play Integrity API.
2. Enter a name, and select **Done**. For details, see Google's [Create service accounts](https://docs.cloud.google.com/iam/docs/service-accounts-create).
3. Give your server the account:
   - On Google Cloud, [attach the service account](https://docs.cloud.google.com/docs/authentication/set-up-adc-attached-service-account) to the service that runs your server. You need no key file.
   - Elsewhere, [create a JSON key](https://docs.cloud.google.com/iam/docs/keys-create-delete), and set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable to the path of the file. Anyone with this file can act as your service account, so do not put it in your app or your repository.

### Decode the token

Your server gets an access token with the `playintegrity` scope, then sends the integrity token to this address:

```http
POST https://playintegrity.googleapis.com/v1/{packageName}:decodeIntegrityToken

{ "integrity_token": "TOKEN_FROM_THE_APP" }
```

Google's answer has the content in `tokenPayloadExternal`.

### Check the content

Check `requestDetails` before the verdicts. Refuse the request if one of these is wrong:

- `requestPackageName` must be your app.
- `timestampMillis` must be recent.
- For Standard, `requestHash` must match the hash that your server computes from the request.
- For Classic, `nonce` must be a value that your server issued and that nobody has used yet.

Then check the verdicts, and decide what your service accepts:

- `deviceIntegrity.deviceRecognitionVerdict` contains `MEETS_DEVICE_INTEGRITY` on a genuine, certified Android device. If it is empty or missing, the device meets none of the criteria. Possible causes are API hooking, a compromised system, or an emulator that fails Google's checks.
- `appIntegrity.appRecognitionVerdict` is `PLAY_RECOGNIZED` when the app and its certificate match a version from Google Play.

This example does all of it for a Standard token. `token` and `request` are the values from [the app example](/guide/play-integrity#request-a-token).

```js
import { createHash } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';

const packageName = 'com.example.app'; // your app
const maxAgeMs = 5 * 60_000; // choose your own limit

const auth = new GoogleAuth({
  scopes: 'https://www.googleapis.com/auth/playintegrity',
});

async function decodeToken(token) {
  const response = await auth.request({
    url: `https://playintegrity.googleapis.com/v1/${packageName}:decodeIntegrityToken`,
    method: 'POST',
    data: { integrity_token: token },
  });
  return response.data.tokenPayloadExternal;
}

// `request` is the exact text that the app hashed.
export async function isTrustedRequest({ token, request }) {
  const payload = await decodeToken(token);

  const details = payload.requestDetails ?? {};
  const requestHash = createHash('sha256').update(request).digest('base64');
  const age = Date.now() - Number(details.timestampMillis);
  if (details.requestPackageName !== packageName) return false;
  if (details.requestHash !== requestHash) return false;
  if (!(age <= maxAgeMs)) return false;

  const device = payload.deviceIntegrity?.deviceRecognitionVerdict ?? [];
  return (
    device.includes('MEETS_DEVICE_INTEGRITY') &&
    payload.appIntegrity?.appRecognitionVerdict === 'PLAY_RECOGNIZED'
  );
}
```

If `isTrustedRequest` throws an error, your server could not check the token, so do not accept the request as trusted.

Decode each token only once. Google clears the verdicts when you decode the same token repeatedly. If an action must never run twice, also put a one-time value from your server in `request`, and accept that value only once.

For the other fields, see [Play Integrity verdicts](https://developer.android.com/google/play/integrity/verdicts).

### Test with a build from Google Play

A build that does not match Google Play's records gets `UNRECOGNIZED_VERSION` instead of `PLAY_RECOGNIZED`. This can happen with a development build. To check the real verdict, upload the app to a testing track, and install it from Google Play. You can also [choose the verdicts for test accounts](https://developer.android.com/google/play/integrity/additional-tools) in the Play Console.

### If your app is not on Google Play {#outside-google-play}

`PLAY_RECOGNIZED` means that the app matches a version from Google Play, so do not expect it for an app that you distribute only in other ways. Decide on your own condition for the app verdict, and do not just remove the check. Unless the verdict is `UNEVALUATED`, `appIntegrity` also has `packageName`, `certificateSha256Digest`, and `versionCode`. Compare them with the values of your own release. The certificate digests are a list in URL-safe base64, not hexadecimal. If the verdict is `UNEVALUATED`, there is nothing to compare, so refuse the request.

## App Attest (iOS)

Your server checks each key once, then checks the signature of every request. Use a library for this, because the data has certificates and a binary format (CBOR).

1. **When the app registers a key**, verify the attestation:
   - The certificates lead to Apple's App Attest root certificate.
   - The attestation contains the challenge that your server issued to this user for registering a key. Accept each challenge only once.
   - The key is the one that `keyId` names, and it belongs to your App ID.
   - The counter is `0`.
   - The environment (`aaguid`) is the one that your server accepts, development or production.
   - The validation category (`apple_validation_category_01`) is one that you accept. It says how the app was distributed, for example `2` for TestFlight, `3` for development signing, `4` for the App Store, and `5` for enterprise or ad hoc distribution.
   - The app version (`apple_bundle_version_01`) is one that you accept.

   Then store the public key and the counter for this user and device. If this user already registered the key, answer with success and change nothing, because the app sends the key again when it did not get your first answer. Refuse a key that belongs to another user. If you may want to [assess fraud risk](https://developer.apple.com/documentation/devicecheck/assessing-fraud-risk) later, also verify and store the `receipt` from the attestation now.
2. **For each request**, verify the assertion:
   - The signature matches the exact `clientData` that you received and the stored public key.
   - The App ID is yours.
   - The challenge in `clientData` is one that your server issued to this user for a request, and it is unused.
   - The counter is higher than the stored one. Store the new counter.
   - The validation category and the app version are ones that you accept.

`node-app-attest` 2.2.0 does most of these checks, but some are up to you:

- **Category and version at registration.** Set `authenticatorExtensions` in `verifyAttestation`. `allowedValidationCategories` and `allowedBundleVersions` refuse other values, but an attestation without these values still passes. To refuse that too, add `required: true`. First make sure that all devices you support send both values, because the others can no longer register. If you distribute your app with enterprise or ad hoc signing, also allow category `5`. Before you set `allowedBundleVersions`, look at the `bundleVersion` that `verifyAttestation` returns for a real build, and update the list with every release.
- **Category and version for each request.** `verifyAssertion` does not check them. If you need this check, read the values from the authenticator data of the assertion yourself.
- **Receipt.** `verifyAttestation` returns the `receipt` but does not verify it. Follow [Apple's steps](https://developer.apple.com/documentation/devicecheck/assessing-fraud-risk) before you store it.
- **Challenges and stored keys.** The library does not store anything.

Write these functions for your database:

- `takeChallenge` returns `true` only if your server issued this challenge to this user for this purpose, and only once before the challenge expires. It removes the challenge in the same step, so nobody can use it again even if a later check fails. The purpose is `register` or `request`. Make a `register` challenge last longer than your app [keeps retrying](/guide/app-attest#register-a-key-once), for example a day.
- `saveKey` stores a key, and throws an error if the key is already registered.
- `findKey` returns the stored key of this user.
- `saveSignCount` stores the new counter only if it is higher than the stored one, and throws an error if it is not.

```js
import { verifyAssertion, verifyAttestation } from 'node-app-attest';

const app = {
  teamIdentifier: 'ABCDE12345', // your Apple team ID
  bundleIdentifier: 'com.example.app',
};

// Once for each key.
export async function registerKey({ userId, keyId, attestation, challenge }) {
  if (await findKey({ userId, keyId })) return; // the app sent the same key again
  if (!(await takeChallenge({ userId, purpose: 'register', challenge }))) {
    throw new Error('Bad challenge');
  }
  const { publicKey } = verifyAttestation({
    ...app,
    keyId,
    challenge,
    attestation: Buffer.from(attestation, 'base64'),
    allowDevelopmentEnvironment: false, // true only on a test server
    authenticatorExtensions: {
      allowedValidationCategories: [2, 4], // TestFlight and App Store
    },
  });
  await saveKey({ userId, keyId, publicKey, signCount: 0 });
}

// For each protected request.
export async function verifyRequest({ userId, keyId, assertion, clientData }) {
  const key = await findKey({ userId, keyId });
  if (!key) throw new Error('Unknown key');
  const { challenge, payload } = JSON.parse(clientData);
  if (!(await takeChallenge({ userId, purpose: 'request', challenge }))) {
    throw new Error('Bad challenge');
  }
  const { signCount } = verifyAssertion({
    ...app,
    assertion: Buffer.from(assertion, 'base64'),
    payload: clientData,
    publicKey: key.publicKey,
    signCount: key.signCount,
  });
  await saveSignCount({ userId, keyId, signCount });
  return payload;
}
```

Take `userId` from your own login session, not from the request body. If a function throws an error, refuse the request.

Apps that you install from Xcode use the development environment by default, so a server that accepts only production keys refuses them. Use a separate test server with `allowDevelopmentEnvironment: true` that also allows category `3`, and do not mix the keys of the two environments.

For the full list of checks, see [Validating apps that connect to your server](https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server).

## DeviceCheck (iOS) {#devicecheck-ios}

Apple keeps two bits for each device and the month when they last changed. You decide what the bits mean, for example "this device already used the free trial". Your server sends Apple the token from [`getDeviceCheckToken()`](/api/device-check) to read or change them.

A DeviceCheck token does not contain your request. To protect the content of a request, use App Attest.

Use each token only once. Get a new token from the app for each call to Apple, for example one to read the bits and another to change them. You may send the same token again only to retry a call that failed.

### Create a DeviceCheck key

You need the Account Holder or Admin role in your Apple Developer team.

1. In [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/authkeys/list), select **Keys**, then select the add button (**+**).
2. Enter a name, select **DeviceCheck**, and select **Continue**.
3. Finish, and download the `.p8` file. You can download it only once, so keep it in a safe place on your server. Do not put it in your app or your repository.
4. Note the key ID and your team ID.

For details, see Apple's [Create a private key to access a service](https://developer.apple.com/help/account/keys/create-a-private-key/).

### Call Apple

Send a `POST` request to `https://api.devicecheck.apple.com/v1/` with one of these paths:

| Path | What it does |
| --- | --- |
| `query_two_bits` | Reads the bits: `bit0`, `bit1`, and `last_update_time` |
| `update_two_bits` | Changes the bits. Send `bit0`, `bit1`, or both |
| `validate_device_token` | Checks the token only |

During development, use `https://api.development.devicecheck.apple.com/v1/` instead.

Each request needs a JSON Web Token (JWT) that you sign with your key:

```js
import { createPrivateKey, randomUUID, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const teamId = 'ABCDE12345'; // your Apple team ID
const keyId = 'ABC123DEFG'; // the ID of your DeviceCheck key
const privateKey = createPrivateKey(
  readFileSync(process.env.DEVICECHECK_KEY_FILE) // path of the .p8 file
);

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function createJwt() {
  const header = encode({ alg: 'ES256', kid: keyId });
  const claims = encode({ iss: teamId, iat: Math.floor(Date.now() / 1000) });
  const signature = sign('sha256', Buffer.from(`${header}.${claims}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${header}.${claims}.${signature.toString('base64url')}`;
}

export function callDeviceCheck(path, deviceToken, bits = {}) {
  return fetch(`https://api.devicecheck.apple.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${createJwt()}` },
    body: JSON.stringify({
      device_token: deviceToken,
      transaction_id: randomUUID(),
      timestamp: Date.now(),
      ...bits,
    }),
  });
}

export async function readBits(deviceToken) {
  const response = await callDeviceCheck('query_two_bits', deviceToken);
  const text = await response.text();
  if (response.status !== 200) {
    throw new Error(`DeviceCheck returned ${response.status}: ${text}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    return null; // Apple has no saved bits for this device
  }
}
```

`await callDeviceCheck('update_two_bits', token, { bit0: true })` sets the first bit. A status other than `200` means that the call failed.

`readBits` returns `null` when Apple has no saved bits for the device. Apple answers `200` in that case too, but without the JSON. Treat an answer that is not JSON this way only when the status is `200`, and do not compare its text.

For all fields and status codes, see Apple's [Accessing and modifying per-device data](https://developer.apple.com/documentation/devicecheck/accessing-and-modifying-per-device-data).

## Tell the app what to do {#failures}

When your server refuses a request, tell the app what to do next. The table shows the answers of `example-server`. They mean the same as [`error.action`](/api/errors#what-to-do) in the app, with one addition: `new-request` tells the app to wait, get a new challenge and a new token, and send the request again. A server never answers `retry`, because the app cannot use a refused token or challenge again.

Write the exact cause only to your server log. In a response, it would help attackers more than users.

| Failure on the server | Action | Note |
|---|---|---|
| The request has no token | `stop` | Treat it as a failed check. Decide whether to accept devices that do not support attestation. |
| The challenge of a request is unknown, used, or old, or the token is old | `new-request` |  |
| Google or Apple returns 429 or 5xx | `new-request` | If the token allows it, retry on the server first. |
| Google returns 401 or 403 | `fix-integration` | Check the service account, and check that the API is on. |
| The package name, `requestHash`, or `nonce` is different | `stop` | Someone may have swapped the token. |
| `MEETS_DEVICE_INTEGRITY` is missing | `ask-user` | Tell the user [how to check the device](https://support.google.com/googleplay/answer/7165974). Refuse the request until the device passes. |
| `UNRECOGNIZED_VERSION` or `UNLICENSED` | `ask-user` | Ask the user to install the app from Google Play. |
| Another `UNEVALUATED` verdict | `unknown` | Google does not give the cause. |
| The challenge of a new key is unknown, used, or old | `new-key` |  |
| The attestation is not valid, or the key ID is not registered | `new-key` |  |
| The key is for the other App Attest environment | `fix-integration` | Development builds and store builds use different keys. |
| The counter did not go up | `new-request` | Someone sent the request again, or requests arrived in a different order. |
| The signature or the App ID of an assertion is wrong | `unknown` | Refuse the request and log it. |
| DeviceCheck returns 400 `Bad Device Token` | `new-request` |  |
| DeviceCheck returns 401, 403, 405, or another 400 | `fix-integration` | Check your key and the format of your request. |

`example-server` does not call DeviceCheck, so use the last two rows as a guide for your own code.
