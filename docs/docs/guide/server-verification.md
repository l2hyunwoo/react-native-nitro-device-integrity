---
description: "Verify Play Integrity tokens and App Attest assertions on your backend before you accept a request."
---

# Verify on Your Server

This library stops at issuing the token. Your backend verifies it.

[`example-server`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main/example-server) does everything on this page for Play Integrity and App
Attest. Its tests use real Apple attestations, but it has not yet run against
Google's servers or with a real device.

## Play Integrity (Android)

Send the token to your server, then call Google's decode endpoint (recommended):

```http
POST https://playintegrity.googleapis.com/v1/{packageName}:decodeIntegrityToken
```

Before checking verdicts, validate `requestDetails`: the expected
`requestPackageName`, a recent `timestampMillis`, and the `requestHash` computed
from the protected request (Standard) or the unused server-issued `nonce`
(Classic). Reject mismatches and expired requests on your backend.

Then apply your policy to the decoded verdict:

- `deviceIntegrity.deviceRecognitionVerdict` containing `MEETS_DEVICE_INTEGRITY`
- `appIntegrity.appRecognitionVerdict === 'PLAY_RECOGNIZED'`
- An empty or absent `deviceRecognitionVerdict` means the device meets none of the verdict criteria. Possible causes include API hooking, system compromise, or an emulator that fails Google's integrity checks.

See [Play Integrity verdicts](https://developer.android.com/google/play/integrity/verdicts).

## App Attest (iOS)

1. Validate the **attestation** once per key against Apple's App Attest Root CA
   (cert chain, nonce, app-ID hash, counter = 0). Store the public key + counter.
2. For each **assertion**, hash the exact client data received and verify the
   signature with the stored public key. Check that its challenge matches an
   unused server-issued value and that the counter strictly increased.

See [Validating apps that connect to your server](https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server).

## Tell the app what to do {#failures}

A rejected token or challenge cannot be used again, so a server never answers
`retry`. The example server answers `new-request`: get a new challenge, make a
new token, and send the request again after a wait. The other values are the same
as [`error.action`](/api/errors#what-to-do) in the app.

Keep the exact cause in your server log. It helps attackers more than users.

| Failure on the server | Action | Note |
|---|---|---|
| No token in the request | `stop` | Treat it as a failed check. Decide whether to accept devices without support. |
| The challenge of a request is unknown, used, or old; the token is old | `new-request` |  |
| Google or Apple returns 429 or 5xx | `new-request` | Try again on the server first where the token allows it. |
| Google returns 401 or 403 | `fix-integration` | Check the service account and the API. |
| Package name, `requestHash`, or `nonce` differs | `stop` | Someone may have swapped the token. |
| No `MEETS_DEVICE_INTEGRITY` | `ask-user` | Tell the user [how to check the device](https://support.google.com/googleplay/answer/7165974). Refuse the request until it passes. |
| `UNRECOGNIZED_VERSION` or `UNLICENSED` | `ask-user` | Ask the user to install the app from Google Play. |
| Other `UNEVALUATED` verdicts | `unknown` | Google does not tell the cause. |
| The challenge of a new key is unknown, used, or old | `new-key` | Keep these challenges for a long time, such as a day. An app that cannot reach Apple retries with the same challenge. |
| The attestation is not valid, or the key ID is not registered | `new-key` |  |
| The key is for the other App Attest environment | `fix-integration` | Development builds and store builds use different keys. |
| The counter did not go up | `new-request` | A replay, or requests that arrived out of order. |
| The assertion signature or app ID is wrong | `unknown` | Refuse and log it. |
| DeviceCheck returns 400 `Bad Device Token` | `new-request` |  |
| DeviceCheck returns 401, 403, 405, or another 400 | `fix-integration` | Check your key and the request format. |
