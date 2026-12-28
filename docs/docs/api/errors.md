---
description: "Error codes of react-native-nitro-device-integrity, and what to do after each failure: retry, ask the user, fix the setup, or stop."
---

# Errors

## What to do after a failure {#what-to-do}

Every error that a method rejects with has these properties _(since v0.3.0)_.
`isIntegrityError(error)` gives them their types.

| Property | Value |
|---|---|
| `action` | What to do next. See the table below. |
| `reason` | Name of the cause, such as `NETWORK_ERROR`. `UNKNOWN` when the platform gives none. |
| `hint` | Explanation for developers. Do not show it to users. |
| `retryDelaysMs` | Only with `retry`: how long to wait before each retry. |

| `error.action` | What your app does |
|---|---|
| `retry` | Wait, then make the same call with the same arguments. Stop when `retryDelaysMs` has no more values. |
| `prepare-provider` | Call `prepareStandardProvider()`, then request again. Do it once. |
| `new-key` | Delete the stored `keyId`, then generate and attest a new key. Do it once. If the new key also fails, stop. |
| `ask-user` | Tell the user what to fix, and try again when they ask to. |
| `fix-integration` | Change your code or setup. This build keeps failing. |
| `stop` | Do not retry. Send the request without a token and let your server decide. |
| `unknown` | The platform did not tell the cause or the fix. Log `code` and `message`, and continue as with `stop`. |

```typescript
import { isIntegrityError } from 'react-native-nitro-device-integrity';

async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!isIntegrityError(error) || error.action !== 'retry') throw error;
      const delay = error.retryDelaysMs[attempt];
      if (delay === undefined) throw error; // no retries left
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

try {
  const token = await withRetry(() => integrity.requestIntegrityToken(requestHash));
  await sendToServer({ token });
} catch (error) {
  if (!isIntegrityError(error)) throw error;
  console.warn(error.reason, error.hint); // for developers
  if (error.action === 'ask-user') showHelp(error.reason);
  else await sendToServer({ token: null }); // the server decides
}
```

`sendToServer` and `showHelp` are functions that your app supplies. A request
without a token is a failed check: your server decides whether to refuse it.

The library does not retry for you, except for one refresh of an expired
Standard provider. A native call can take a minute to fail, so set your own time
limit if users wait for it.

## Actions for each failure {#actions}

### Play Integrity

The number is the end of `STANDARD_INTEGRITY_ERROR_<number>` or
`CLASSIC_INTEGRITY_ERROR_<number>`.

| Number | `reason` | `action` | Cause or fix |
|---|---|---|---|
| `-1` | `API_NOT_AVAILABLE` | `unknown` | The API is not enabled in Play Console, or the Play Store app is old. Google does not tell which. |
| `-2`, `-6` | `PLAY_STORE_NOT_FOUND`, `PLAY_SERVICES_NOT_FOUND` | `ask-user` | Install or enable the Play Store app or Google Play services. |
| `-3` | `NETWORK_ERROR` | `retry` | No connection to Google Play. |
| `-4` (Classic) | `PLAY_STORE_ACCOUNT_NOT_FOUND` | `ask-user` | Update the Play Store app and sign in. |
| `-5`, `-7` | `APP_NOT_INSTALLED`, `APP_UID_MISMATCH` | `stop` | Possible attack. |
| `-8` | `TOO_MANY_REQUESTS` | `retry` | Throttled, or the daily quota is used up. |
| `-9`, `-14`, `-15` | `CANNOT_BIND_TO_SERVICE`, `PLAY_STORE_VERSION_OUTDATED`, `PLAY_SERVICES_VERSION_OUTDATED` | `ask-user` | Update the Play Store app or Google Play services. |
| `-10`, `-11`, `-13` (Classic) | `NONCE_TOO_SHORT`, `NONCE_TOO_LONG`, `NONCE_IS_NOT_BASE64` | `fix-integration` | Use a URL-safe base64 nonce of 16 to 500 bytes. |
| `-12`, `-100` | `GOOGLE_SERVER_UNAVAILABLE`, `INTERNAL_ERROR` | `retry` | Problem at Google or in Google Play. |
| `-16` | `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | Wrong Cloud project number. |
| `-17` (Standard) | `REQUEST_HASH_TOO_LONG` | `fix-integration` | Use a hash shorter than 500 bytes. |
| `-17` (Classic), `-18` (Standard) | `CLIENT_TRANSIENT_ERROR` | `retry` | Temporary problem on the device. |
| `-19` (Standard) | `INTEGRITY_TOKEN_PROVIDER_INVALID` | `prepare-provider` | The provider expired, and one automatic refresh did not help. |

Source: Google's [error codes](https://developer.android.com/google/play/integrity/error-codes).
Google recommends waits of 5, 10, and 20 seconds.

### App Attest and DeviceCheck

| Method | `reason` | `action` | Note |
|---|---|---|---|
| Any | `FEATURE_UNSUPPORTED` | `stop` | The device does not support the service. |
| `attestKey` | `SERVER_UNAVAILABLE` | `retry` | Use the same key and hash. Keep the key if retries fail. |
| `attestKey` | Any other | `new-key` | Apple tells you to discard the key. |
| `generateAssertion` | `INVALID_KEY` | `new-key` | The key is missing or was never attested, for example after a reinstall. |
| `generateAssertion` | `INVALID_INPUT` | `fix-integration` | Apple rejected the format of the arguments. |
| Any | Any other | `unknown` | Apple does not tell the cause. |

Source: Apple's [`attestKey`](https://developer.apple.com/documentation/devicecheck/dcappattestservice/attestkey(_:clientdatahash:completionhandler:))
and [`DCError`](https://developer.apple.com/documentation/devicecheck/dcerror-swift.struct).
Apple tells you to retry later but gives no waiting time. This library uses the
same delays as for Google.

### Checks in this library

| `reason` | `action` | Fix |
|---|---|---|
| `UNSUPPORTED_PLATFORM` | `stop` | Check `providerType` first. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | Pass a positive number as a string. |
| `PROVIDER_NOT_PREPARED` | `prepare-provider` | Prepare the provider first. |
| `INVALID_BASE64`, `INVALID_INPUT` | `fix-integration` | `clientDataHash` must be the base64 of 32 bytes. |

For failures that only your server can see, see
[Verify on your server](/guide/server-verification#failures).

## Error codes {#error-codes}

Read the code from `error.code` _(since v0.2.0)_. `error.message` is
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
through with their own message and have no `error.code`.

`error.code` keeps the numeric SDK code. `error.reason` has its name, such as
`NETWORK_ERROR`. See the [Standard SDK error codes](https://developer.android.com/google/play/integrity/reference/com/google/android/play/core/integrity/model/StandardIntegrityErrorCode).
Handle the rejection without treating it as a trusted verdict.
