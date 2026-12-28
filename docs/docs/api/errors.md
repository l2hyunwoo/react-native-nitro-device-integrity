# Errors

When a call fails, read `error.code` _(since v2.0.0-next.2)_ to see why. `error.message` is `<code>: <description>`, and `error.cause` is the original native error. Do not trust the device when a call fails.

```typescript
try {
  await integrity.prepareStandardProvider(cloudProjectNumber);
} catch (error) {
  const { code } = error as { code?: string };
  if (code === 'CLOUD_PROJECT_NUMBER_IS_INVALID') {
    // Fix the project number.
  } else if (code?.startsWith('STANDARD_INTEGRITY_ERROR_')) {
    const sdkCode = Number(code.slice('STANDARD_INTEGRITY_ERROR_'.length)); // -3
  }
}
```

## Error codes

| `error.code` | Meaning | What to do |
|---|---|---|
| `UNSUPPORTED_PLATFORM` | The method is for the other platform, or this iOS device does not support it. | Check `providerType` before you call the method. The exception is `getDeviceCheckToken()`, which does not depend on `providerType`: on iOS, call it and handle the error. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | The project number is not a positive whole number, or it is too large for 64 bits. | Pass the number of your Google Cloud project, not its ID. |
| `PROVIDER_NOT_PREPARED` | This object has no Standard provider. | Call `prepareStandardProvider()` on the same object first. |
| `STANDARD_INTEGRITY_ERROR_<numeric code>` | Google's Standard SDK failed. If the provider expired (`-19`), the library has already prepared it again and retried once. It does not retry other failures. | See [Google's codes](#google-codes). |
| `CLASSIC_INTEGRITY_ERROR_<numeric code>` | Google's Classic SDK failed. The library does not retry. | See [Google's codes](#google-codes). |
| `INVALID_BASE64` | On iOS, `clientDataHash` is not valid base64. | Encode the SHA-256 digest as standard base64. |
| `INVALID_INPUT` | On iOS, the hash is not 32 bytes, or Apple rejected the input. | Pass the digest itself as base64, not its hex text. |
| `INVALID_KEY` | The App Attest key is missing, not attested, or already attested. | Generate and attest a new key. |
| `SERVER_UNAVAILABLE` | `attestKey` could not reach Apple. | Try again later with the same `keyId` and hash. |
| `FEATURE_UNSUPPORTED` | The device does not support the service. | Do not retry. |
| `UNKNOWN_SYSTEM_FAILURE`, `UNKNOWN` | Apple gave no cause. | If `attestKey` failed, discard the key and generate a new one before you try again. |

Other errors, such as a wrong argument type, arrive unchanged and have no `error.code`.

## Google's codes {#google-codes}

The number at the end is the code from Google's SDK, not a name such as `NETWORK_ERROR`. Google tells you to retry these codes, and to wait longer before each retry:

| Number | Google's name |
|---|---|
| `-3` | `NETWORK_ERROR` |
| `-8` | `TOO_MANY_REQUESTS` |
| `-12` | `GOOGLE_SERVER_UNAVAILABLE` |
| `-17` (Classic), `-18` (Standard) | `CLIENT_TRANSIENT_ERROR` |
| `-100` | `INTERNAL_ERROR` |

If you still get `-19` (`INTEGRITY_TOKEN_PROVIDER_INVALID`) after the library's own retry, call `prepareStandardProvider()` again, then request a new token.

For the other codes, retrying does not help until you or the user fix the cause. See Google's [list of codes and fixes](https://developer.android.com/google/play/integrity/error-codes).

## Earlier versions {#earlier-versions}

Prereleases before 2.0.0-next.2 have no `error.code`, and their messages have platform text before the code. `error.message.includes('<code>')` works in every version.
