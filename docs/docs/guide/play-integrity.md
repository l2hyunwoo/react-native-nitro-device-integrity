---
description: "Protect a request on Android: prepare the provider once, then send a Play Integrity token with each request."
---

# Protect a Request on Android

Get a Play Integrity Standard token for each request that you want to protect, such as a login or a payment. First finish the [Google setup](/guide/platform-setup#android-play-integrity).

## Prepare the provider once

The token provider gets the tokens. Each `createDeviceIntegrity()` call returns a new object that keeps its own provider, so create one object and share it in your app. Prepare it once per session, before the first request. Pass your Google Cloud project number as a string.

```typescript
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider('123456789012'); // once
}
```

Preparing usually takes a few seconds, so do it when the app starts and not when the user taps a button. Google recommends a time limit of one minute. The library sets no time limit.

## Add a hash function {#hash-function}

The library does not hash for you. In an Expo app, you can write `base64Sha256` with [`expo-crypto`](https://docs.expo.dev/versions/latest/sdk/crypto/), which you install separately:

```typescript
import {
  CryptoDigestAlgorithm,
  CryptoEncoding,
  digestStringAsync,
} from 'expo-crypto';

const base64Sha256 = (text: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, text, {
    encoding: CryptoEncoding.BASE64,
  });
```

In other apps, use any function that returns the SHA-256 digest as base64. The example app has [one in plain TypeScript](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/%40nitro-device-integrity/react-native%402.0.0-next.3/example/src/utils/hash.ts).

## Request a token

Hash every value that must not change, then request a token with that hash. Your server computes the same hash from the request that it receives, so it notices a changed request.

```typescript
const request = 'checkout:item-42'; // the values to protect
const token = await integrity.requestIntegrityToken(await base64Sha256(request));
await postToYourServer({ token, request });
```

`postToYourServer` is a function that you write. Send `request` exactly as you hashed it.

Any call can fail, for example on an unsupported device. Catch the error, and do not trust the device when you have no token. [`error.action`](/api/errors#what-to-do) tells you what to do next.

## Use Classic for rare, high-value actions

A Classic token contains a one-time value (nonce) from your server instead of a request hash, and it needs no prepared provider. See [`requestClassicIntegrityToken()`](/api/play-integrity#requestclassicintegritytoken).

## Know Google's limits {#limits}

By default, Google allows 10,000 calls a day for your whole app, on all devices together. Standard preparations and Classic requests count toward this limit. After you prepare the provider, `requestIntegrityToken()` does not count. Decoding tokens on Google's servers has its own limit of 10,000 a day. One installed app can prepare the Standard provider 5 times a minute and make 5 Classic requests a minute. To raise the daily limit, see [Google's usage limits](https://developer.android.com/google/play/integrity/setup#increase-daily).

Next, [verify the token on your server](/guide/server-verification#play-integrity-android).
