---
description: "Error codes of @nitro-device-integrity/react-native, and what to do after each failure: retry, ask the user, fix the setup, or stop."
---

# Errors

When a call fails, do not trust the device. Read `error.action` to see what to do next, and `error.code` to see why it failed.

## What to do after a failure {#what-to-do}

Every error from a failed method has these properties _(since v2.0.0-next.4)_. Call `isIntegrityError(error)` first, so that TypeScript knows them.

| Property | Value |
|---|---|
| `action` | What to do next. See the table below. |
| `reason` | The name of the cause, such as `NETWORK_ERROR`. It is `UNKNOWN` when the platform gives none. |
| `hint` | An explanation for developers. Do not show it to users. |
| `retryDelaysMs` | Only with `retry`: how many milliseconds to wait before each retry. |

| `error.action` | What your app does |
|---|---|
| `retry` | Wait, then make the same call with the same arguments. Stop when `retryDelaysMs` has no more values. |
| `prepare-provider` | Call `prepareStandardProvider()` on the same object, then request a new token. Do this once. |
| `new-key` | Delete the stored `keyId`, then generate and attest a new key. Do this once. If the new key also fails, stop. |
| `ask-user` | Tell the user what to fix, and try again when they ask to. |
| `fix-integration` | Change your code or setup. This build keeps failing until you do. |
| `stop` | Do not retry. Send the request without a token, and let your server decide. |
| `unknown` | The platform gave no cause and no fix. Log `code` and `message`, and continue as with `stop`. |

```typescript
import { isIntegrityError } from '@nitro-device-integrity/react-native';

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

`integrity` is the object from `createDeviceIntegrity()`. `sendToServer` and `showHelp` are functions that you write. A request without a token has failed the check, and your server decides whether to refuse it.

The library does not retry for you. The only exception is an expired Standard provider, which it prepares again once. A call can take a minute to fail, so set your own time limit if users wait for it.

## Actions for each failure {#actions}

### Play Integrity {#google-codes}

The number is the end of `STANDARD_INTEGRITY_ERROR_<number>` or `CLASSIC_INTEGRITY_ERROR_<number>`.

| Number | `reason` | `action` | Cause or fix |
|---|---|---|---|
| `-1` | `API_NOT_AVAILABLE` | `unknown` | The API is not turned on in the Play Console, or the Play Store app is old. Google does not say which. |
| `-2`, `-6` | `PLAY_STORE_NOT_FOUND`, `PLAY_SERVICES_NOT_FOUND` | `ask-user` | The user must install or turn on the Play Store app or Google Play services. For `-6`, an update can also help. |
| `-3` | `NETWORK_ERROR` | `retry` | The device cannot reach Google Play. |
| `-4` (Classic) | `PLAY_STORE_ACCOUNT_NOT_FOUND` | `ask-user` | The user must update the Play Store app and sign in. |
| `-5`, `-7` | `APP_NOT_INSTALLED`, `APP_UID_MISMATCH` | `stop` | This can be an attack. |
| `-8` | `TOO_MANY_REQUESTS` | `retry` | Your app sent too many requests, or it used up the [daily limit](/guide/play-integrity#limits). |
| `-9`, `-14`, `-15` | `CANNOT_BIND_TO_SERVICE`, `PLAY_STORE_VERSION_OUTDATED`, `PLAY_SERVICES_VERSION_OUTDATED` | `ask-user` | The user must update the Play Store app or Google Play services. |
| `-10`, `-11`, `-13` (Classic) | `NONCE_TOO_SHORT`, `NONCE_TOO_LONG`, `NONCE_IS_NOT_BASE64` | `fix-integration` | Make the nonce as described in [`requestClassicIntegrityToken()`](/api/play-integrity#requestclassicintegritytoken). |
| `-12`, `-100` | `GOOGLE_SERVER_UNAVAILABLE`, `INTERNAL_ERROR` | `retry` | Google or Google Play has a problem. |
| `-16` | `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | The Cloud project number is wrong. |
| `-17` (Standard) | `REQUEST_HASH_TOO_LONG` | `fix-integration` | Use a hash shorter than 500 bytes. |
| `-17` (Classic), `-18` (Standard) | `CLIENT_TRANSIENT_ERROR` | `retry` | The device has a temporary problem. |
| `-19` (Standard) | `INTEGRITY_TOKEN_PROVIDER_INVALID` | `prepare-provider` | The provider expired, and the library's own retry did not help. |

These causes are from Google's [list of codes and fixes](https://developer.android.com/google/play/integrity/error-codes). `retryDelaysMs` has the waits that Google recommends: 5, 10, and 20 seconds.

### App Attest and DeviceCheck

| Method | `reason` | `action` | Cause or fix |
|---|---|---|---|
| Any | `FEATURE_UNSUPPORTED` | `stop` | The device does not support the service. |
| `attestKey` | `SERVER_UNAVAILABLE` | `retry` | The device could not reach Apple. Use the same `keyId` and hash. Keep the key even if all retries fail. |
| `attestKey` | Any other | `new-key` | Apple tells you to discard the key. |
| `generateAssertion` | `INVALID_KEY` | `new-key` | The key is missing or was never attested, for example after a reinstall. |
| `generateAssertion` | `INVALID_INPUT` | `fix-integration` | Apple rejected the format of the arguments. |
| Any | Any other | `unknown` | Apple gave no cause. |

These causes are from Apple's [`attestKey`](https://developer.apple.com/documentation/devicecheck/dcappattestservice/attestkey(_:clientdatahash:completionhandler:)) and [`DCError`](https://developer.apple.com/documentation/devicecheck/dcerror-swift.struct). Apple does not say how long to wait before a retry, so the library uses the same waits as for Google.

### Checks in this library

The library makes these checks itself, before it calls Google or Apple.

| `reason` | `action` | Fix |
|---|---|---|
| `UNSUPPORTED_PLATFORM` | `stop` | Check `providerType` before you call the method. The exception is `getDeviceCheckToken()`, which does not depend on `providerType`: on iOS, call it and handle the error. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | Pass the number of your Google Cloud project as a string, not its ID. |
| `PROVIDER_NOT_PREPARED` | `prepare-provider` | Call `prepareStandardProvider()` on the same object first. |
| `INVALID_BASE64`, `INVALID_INPUT` | `fix-integration` | Encode the 32-byte SHA-256 digest itself as standard base64, not its hex text. |

For failures that only your server can see, see [Verify on your server](/guide/server-verification#failures).

## Error codes

`error.code` _(since v2.0.0-next.2)_ is the exact code. `error.message` is `<code>: <description>`, and `error.cause` is the original native error.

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

| `error.code` | Meaning |
|---|---|
| `UNSUPPORTED_PLATFORM` | The method is for the other platform, or this iOS device does not support it. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | The project number is not a positive whole number, or it is too large for 64 bits. |
| `PROVIDER_NOT_PREPARED` | This object has no Standard provider. |
| `STANDARD_INTEGRITY_ERROR_<numeric code>` | Google's Standard SDK failed. |
| `CLASSIC_INTEGRITY_ERROR_<numeric code>` | Google's Classic SDK failed. |
| `INVALID_BASE64` | On iOS, `clientDataHash` is not valid base64. |
| `INVALID_INPUT` | On iOS, the hash is not 32 bytes, or Apple rejected the input. |
| `INVALID_KEY` | The App Attest key is missing, not attested, or already attested. |
| `SERVER_UNAVAILABLE` | `attestKey` could not reach Apple. |
| `FEATURE_UNSUPPORTED` | The device does not support the service. |
| `UNKNOWN_SYSTEM_FAILURE`, `UNKNOWN` | Apple gave no cause. |

`error.code` has the number from Google's SDK. The name, such as `NETWORK_ERROR`, is in `error.reason`.

Other errors, such as a wrong argument type, keep their own message and have no `error.code`.

## Earlier versions {#earlier-versions}

Prereleases before 2.0.0-next.2 have no `error.code`, and their messages have platform text before the code. `error.message.includes('<code>')` works in every version.
