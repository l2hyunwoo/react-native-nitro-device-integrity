# Verify on Your Server

This library stops at issuing the token. Your backend verifies it.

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
