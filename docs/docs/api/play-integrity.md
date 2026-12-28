---
description: "Prepare the Play Integrity Standard provider, and request Standard or Classic tokens on Android."
---

# Play Integrity

Android only. On iOS, these methods reject with `UNSUPPORTED_PLATFORM`.

## `prepareStandardProvider()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--warning">iOS: rejects</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
prepareStandardProvider(cloudProjectNumber: string): Promise<void>
```

Prepares the Play Integrity **Standard** token provider. Call it once per session, before the first `requestIntegrityToken()`. Only this object keeps the provider, so [share one object](/guide/play-integrity#prepare-the-provider-once) in your app.

`cloudProjectNumber` is the project number of your Google Cloud project. It is a string because a JavaScript number can lose digits.

If the project number is not valid, `error.code` is `CLOUD_PROJECT_NUMBER_IS_INVALID`. If Google's SDK fails, it is `STANDARD_INTEGRITY_ERROR_<numeric code>`. For example, a network failure is `STANDARD_INTEGRITY_ERROR_-3`.

## `requestIntegrityToken()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--warning">iOS: rejects</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
requestIntegrityToken(requestHash: string): Promise<string>
```

Requests a Standard token. Call `prepareStandardProvider()` on the same object first. If the provider has expired (`INTEGRITY_TOKEN_PROVIDER_INVALID`), the library prepares it again and retries the request once.

`requestHash` is a hash that your app computes from the values that must not change, such as a SHA-256 digest as base64. It can have at most 500 bytes. It is **not** a nonce from your server. Google can see this value, so do not pass sensitive data as plain text.

Returns an encrypted token that your app cannot read. Your server [decodes and checks it](/guide/server-verification#play-integrity-android).

## `requestClassicIntegrityToken()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--warning">iOS: rejects</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
requestClassicIntegrityToken(nonce: string, cloudProjectNumber: string): Promise<string>
```

Requests one Play Integrity **Classic** token with a nonce from your server. For frequent checks, use Standard. Classic needs no prepared provider.

`nonce` must be a one-time value that your server generates. Use at least 16 random bytes, and encode them as URL-safe base64 without line breaks. The encoded text can have at most 500 characters.

If Google's SDK fails, `error.code` is `CLASSIC_INTEGRITY_ERROR_<numeric code>`.
