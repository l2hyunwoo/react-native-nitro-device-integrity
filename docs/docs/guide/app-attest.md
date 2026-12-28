---
description: "Register an App Attest key for each user account on a device, then sign each protected request in a React Native app on iOS."
---

# Protect a Request on iOS

With App Attest, your app registers a key with your server once, then signs each protected request with it. First finish the [Apple setup](/guide/platform-setup#ios-app-attest--devicecheck). You need a physical device, because the iOS Simulator does not support App Attest.

Use a separate key for each user account on a device. Register a new key after the user reinstalls the app, moves to another device, or restores a backup, because the old key is gone.

## Register a key once

```typescript
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'appAttest') {
  const challenge = await fetchChallengeFromYourServer('register');
  const keyId = await integrity.generateKey();
  const attestation = await integrity.attestKey(
    keyId,
    await base64Sha256(challenge)
  ); // once for each key
  await postToYourServer({ keyId, attestation, challenge });
  await saveKeyId(keyId); // after your server accepts the key
}
```

You write these functions:

- `fetchChallengeFromYourServer` returns a new random value of at least 16 bytes. Your server accepts it only once, only from this user, and only for the purpose that you pass: `register` for a new key, or `request` for a signed request.
- `base64Sha256` returns the SHA-256 digest of a text as base64. See [an example](/guide/play-integrity#hash-function).
- `postToYourServer` sends the data to your server, and throws an error if your server refuses it.
- `saveKeyId` stores the `keyId` for the current user, for example in the Keychain. The library does not store it, and you cannot use the key without it.

If `attestKey` fails, read [`error.action`](/api/errors#what-to-do):

- `retry`: Apple could not be reached. Try again later with the same `keyId` and the same hash. Keep the `keyId` and the challenge while you retry, and make the `register` challenge valid for longer than your app keeps retrying.
- `new-key`: discard the `keyId`, and start with a new key and a new challenge. Do this once. If the new key also fails, stop.

You can attest a key only once. Keep the `keyId`, the challenge, and the `attestation` until your server answers. If the connection to your server fails, wait until the first request ends or times out, then send the same values again. Your server must return success for a key that it already registered for this user. If your server answers that the challenge is already used, start with a new key and a new challenge. If your server refuses the attestation, discard the `keyId` and start with a new key and a new challenge.

## Sign each request

```typescript
const keyId = await loadKeyId(); // the value from saveKeyId
const challenge = await fetchChallengeFromYourServer('request');
const clientData = JSON.stringify({ challenge, payload });
const assertion = await integrity.generateAssertion(
  keyId,
  await base64Sha256(clientData)
);
await postToYourServer({ keyId, assertion, clientData });
```

`payload` is the content of your request. `loadKeyId` is your function that reads the stored `keyId`.

Get a new challenge for each request. Send the same `clientData` string that you hashed. The server needs the same bytes to check the signature. It also compares the challenge inside with the one it issued for this request.

Any call can fail, for example on an unsupported device. Catch the error, and do not trust the device when you have no result. [`error.action`](/api/errors#what-to-do) tells you what to do next. For `new-key`, delete the stored `keyId` and register a new key once.

Next, [verify the results on your server](/guide/server-verification#app-attest-ios). If you only need to keep two bits of state for each device, use [DeviceCheck](/api/device-check).
