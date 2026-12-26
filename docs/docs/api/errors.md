# Errors

Read the code from `error.code` _(since v2.0.0-next.2)_. `error.message` is
`<code>: <description>`, and `error.cause` is the original native error.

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

Earlier versions have no `error.code`, and their messages have platform text
before the code. `error.message.includes('<code>')` works in every version.

| `error.code` | Meaning |
|---|---|
| `UNSUPPORTED_PLATFORM` | Platform-specific method called on the wrong platform, or unavailable iOS hardware. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | Project number is not a positive signed 64-bit integer string. |
| `PROVIDER_NOT_PREPARED` | Call `prepareStandardProvider` before requesting a Standard token. |
| `STANDARD_INTEGRITY_ERROR_<numeric code>` | Standard SDK failure. Provider invalidation (`-19`) is refreshed and retried once; other failures are returned directly. |
| `CLASSIC_INTEGRITY_ERROR_<numeric code>` | Classic SDK failure; no automatic retry. |
| `INVALID_BASE64` | iOS `clientDataHash` is not valid base64. |
| `INVALID_INPUT` | iOS hash does not decode to 32 bytes, or Apple reports invalid input. |
| `INVALID_KEY`, `SERVER_UNAVAILABLE`, `FEATURE_UNSUPPORTED`, `UNKNOWN_SYSTEM_FAILURE`, `UNKNOWN` | Mapped Apple DeviceCheck / App Attest failures. |

Errors without one of these codes, such as a wrong argument type, are passed
through unchanged and have no `error.code`.

Numeric SDK codes are preserved, rather than translated to symbolic names such
as `NETWORK_ERROR`. See the [Standard SDK error codes](https://developer.android.com/google/play/integrity/reference/com/google/android/play/core/integrity/model/StandardIntegrityErrorCode).
Handle the rejection without treating it as a trusted verdict.
