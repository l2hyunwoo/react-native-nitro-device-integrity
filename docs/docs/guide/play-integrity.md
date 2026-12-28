---
description: "Protect a request on Android: prepare the provider once, then send a Play Integrity token with each request."
---

# Protect a Request on Android

Use a Play Integrity Standard token for each request that you protect. First finish the [Google setup](/guide/platform-setup#android-play-integrity).

## Prepare the provider once

Each `createDeviceIntegrity()` call returns a new object that keeps its own provider, so create one object and share it in your app. Prepare it once per session, before the first request. Pass your Cloud project number as a string.

```typescript
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider('123456789012'); // once
}
```

## Request a token

Hash the parameters that must not change, then bind the token to that hash. Your server computes the same hash from the request it receives.

```typescript
const request = 'checkout:item-42'; // the parameters to protect
const token = await integrity.requestIntegrityToken(base64Sha256(request));
await postToYourServer({ token, request });
```

`base64Sha256` and `postToYourServer` are helpers that your app supplies.

Every call can reject, for example on an unsupported device. Handle the rejection, and do not treat it as a trusted device. [`error.action`](/api/errors#what-to-do) tells what to do next.

## Use Classic for rare, high-value actions

Classic uses a one-time nonce from your server instead of a request hash, and it needs no prepared provider. See [`requestClassicIntegrityToken()`](/api/play-integrity#requestclassicintegritytoken).

Next, [verify the token on your server](/guide/server-verification#play-integrity-android).
