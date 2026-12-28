---
description: "What the app, your server, Google, and Apple each do when you protect a request with device attestation."
---

# How Attestation Works

Attestation lets your server check that a request came from your real app on a real device. Your app asks Google or Apple for a token, and your server verifies that token before it accepts the request. This library does the first step: it gets the token on the device.

- **Android** uses the [Play Integrity API](https://developer.android.com/google/play/integrity).
- **iOS** uses [App Attest (`DCAppAttestService`)](https://developer.apple.com/documentation/devicecheck/dcappattestservice) and [DeviceCheck (`DCDevice`)](https://developer.apple.com/documentation/devicecheck/dcdevice).

## What the library does and what you do {#the-responsibility-boundary}

> [!WARNING]
> **This library gets tokens. It does not verify them.**
>
> Your app cannot read the tokens, and having a token does not mean that the
> device is safe. Send each result to your server, and verify it there before you
> allow a protected action.

| Task | Who does it |
|---|---|
| Get a token, an attestation, or an assertion on the device | **this library** |
| Build the request data and hash it with SHA-256 | your app |
| Send the result to your server | your app |
| Decrypt the token, verify the signature, and read the verdict | **your server** |
| Store the App Attest `keyId` | your app (the library does not store it) |
| Set up the Google and Apple accounts | you |

An attestation is Apple's proof that a key belongs to your real app. An assertion is a signature that the app makes with that key for one request. A verdict is Google's answer about the app and the device.

## The flow of a protected request

1. The app gets a one-time value (challenge) from your server, or hashes the request. Play Integrity and App Attest need one or both. DeviceCheck needs neither.
2. The app calls this library and gets a result that only your server can check.
3. The app sends the result and the request to your server.
4. Your server verifies the result and decides whether to accept the request.

For the code, see [Android](/guide/play-integrity), [iOS](/guide/app-attest), and [server verification](/guide/server-verification).

## Attestation or local detection

Local detection checks the device inside your app. A separate library, Nitro Device Info, does this with [`isDeviceCompromised()`](https://l2hyunwoo.github.io/react-native-nitro-device-info/api/device-integrity). You can use both:

- **Local detection** gives an instant answer and works offline, but it is easy to bypass. Use it only as a first filter.
- **Attestation** (this library) gives your **server** a result from Google or Apple to verify.

Decide on your server. Use the verified result together with the other risk signals of your service.

## Limitations

> [!WARNING]
> **What attestation cannot do**
>
> - **App Attest does not detect jailbreaks.** It proves that a genuine, unmodified
>   copy of your app runs on genuine Apple hardware. Use it as a *positive* signal.
> - **A supported device is not a trusted device.** On Android, `isSupported` says
>   only that Google Play services is available. You may still get no token or a bad
>   verdict, so check the [Play Integrity verdicts](https://developer.android.com/google/play/integrity/verdicts) on your server. On the iOS
>   Simulator, `isSupported` is always `false`.
> - **Bypasses exist**, for example PlayIntegrityFix. Attestation is one signal
>   among several against abuse, not an absolute guarantee.
> - **You need a network connection and finished account setup.** Without them you
>   get an error instead of a token. Handle the error, and do not treat the device
>   as safe.
> - **Apple limits how often apps call `attestKey`.** Control the number of calls
>   in your app. The library does not retry or wait for you in App Attest calls.
