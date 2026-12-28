---
description: "What the app, your server, Google, and Apple each do when you protect a request with device attestation."
---

# How Attestation Works

Your app asks Google or Apple for a token on the device. Your server verifies that token, then decides whether to accept the request. This library does the first step.

- **Android** → [Play Integrity API](https://developer.android.com/google/play/integrity)
- **iOS** → [App Attest (`DCAppAttestService`)](https://developer.apple.com/documentation/devicecheck/dcappattestservice) + [DeviceCheck (`DCDevice`)](https://developer.apple.com/documentation/devicecheck/dcdevice)

## The responsibility boundary

> [!WARNING]
> **This library issues tokens. It does not verify them.**
>
> Token, attestation, and assertion methods return **opaque** values. These values
> alone do not establish device trust. Send them to your backend for verification
> before deciding whether to accept a protected action.

| Responsibility | Owner |
|---|---|
| Issue token / attestation / assertion on the device | **this library** |
| Compute `clientDataHash` (SHA-256), assemble client data | your app |
| Send the token to your backend | your app |
| Decrypt / verify signature / interpret the verdict | **your server** |
| Persist the App Attest `keyId` | your app (the library does not persist `keyId`) |
| Google Cloud / Apple console setup | you (developer) |

## The flow of a protected request

1. The app gets a one-time challenge from your server, or hashes the request, depending on the API.
2. The app calls this library and gets an opaque token.
3. The app sends the token and the request to your server.
4. Your server verifies the token and applies your access policy.

For the code, see [Android](/guide/play-integrity), [iOS](/guide/app-attest), and [server verification](/guide/server-verification).

## Attestation or local detection

> [!TIP]
> **Attestation vs. local detection**
>
> This API **complements** the core [Device Integrity API](https://l2hyunwoo.github.io/react-native-nitro-device-info/api/device-integrity).
>
> - **Local detection** ([`isDeviceCompromised()`](https://l2hyunwoo.github.io/react-native-nitro-device-info/api/device-integrity)) — instant,
>   offline, easily bypassed. A first-line pre-filter.
> - **Attestation** (this library) — platform-issued results that your **server verifies**.
>
> Apply your access policy using verified attestation results together with other
> risk signals for your service.

## Limitations

> [!WARNING]
> **Attestation limits**
>
>
> - **App Attest is not a jailbreak detector.** It proves a genuine, unmodified
>   app on genuine Apple hardware — use it as a *positive* signal.
> - **Availability is separate from the verdict.** `isSupported` is `false` on the
>   iOS Simulator. Google Play Services availability on Android does not guarantee
>   token issuance or any integrity verdict. Check the [Play Integrity verdicts](https://developer.android.com/google/play/integrity/verdicts) on your server.
> - **Bypasses exist** (e.g. PlayIntegrityFix). Attestation is one signal in a
>   broader anti-abuse strategy, not an absolute guarantee.
> - **Network + console configuration required.** Without them, token issuance
>   rejects — handle the rejection; don't treat it as "safe".
> - **App Attest throttling**: Apple rate-limits `attestKey`. Control call
>   frequency in your app; the library adds no automatic retries or timers for App Attest calls.
