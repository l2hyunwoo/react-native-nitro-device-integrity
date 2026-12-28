---
description: "Register an App Attest key for each user account on a device, then sign each protected request in a React Native app on iOS."
---

# Protect a Request on iOS

App Attest registers a key, then signs each request with it. Use a separate key for each user account on a device, and register a new key after the user reinstalls the app, moves to another device, or restores a backup. Use a physical device, and first finish the [Apple setup](/guide/platform-setup#ios-app-attest--devicecheck).

## Register a key once

`serverChallenge` is a one-time value from your server. Store the `keyId`, for example in the Keychain, because the library does not store it.

```typescript
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'appAttest') {
  const keyId = await integrity.generateKey();              // persist this
  const clientDataHash = base64Sha256(serverChallenge);
  const attestation = await integrity.attestKey(keyId, clientDataHash); // once
  await postToYourServer({ keyId, attestation });           // one-time validation
}
```

A key can be attested only once. Keep `attestation` until your server confirms it, and send the same value again if the connection fails. Your server answers a key that it already has with success.

Keys do not survive an app reinstall. When a call rejects with the action `new-key`, generate and attest a new key once.

## Sign each request

```typescript
const challenge = await fetchChallengeFromYourServer(); // fresh, one-time
const clientData = JSON.stringify({ challenge, payload });
const assertion = await integrity.generateAssertion(keyId, base64Sha256(clientData));
await postToYourServer({ keyId, assertion, clientData });
```

`base64Sha256`, `fetchChallengeFromYourServer`, and `postToYourServer` are helpers that your app supplies.

Send the exact `clientData` string you hashed so the server can verify the same bytes and compare its embedded challenge with the one it issued for that request.

Every call can reject, for example on an unsupported device. Handle the rejection, and do not treat it as a trusted device. [`error.action`](/api/errors#what-to-do) tells what to do next.

Next, [verify the results on your server](/guide/server-verification#app-attest-ios). For a lighter, device-level signal, see [DeviceCheck](/api/device-check).
