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

Warms up the Play Integrity **Standard** token provider. Call once per session;
the provider is cached natively for this object only, so
[share one object](/guide/play-integrity#prepare-the-provider-once).
`cloudProjectNumber` is passed as a string to avoid JS number-precision loss.

`error.code` is `CLOUD_PROJECT_NUMBER_IS_INVALID` for invalid project
numbers or `STANDARD_INTEGRITY_ERROR_<numeric code>` for SDK failures. For
example, a network failure is `STANDARD_INTEGRITY_ERROR_-3`. On iOS:
`UNSUPPORTED_PLATFORM`.

## `requestIntegrityToken()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--warning">iOS: rejects</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
requestIntegrityToken(requestHash: string): Promise<string>
```

Requests a Standard token. Requires a prior `prepareStandardProvider`. If the
cached provider has expired (`INTEGRITY_TOKEN_PROVIDER_INVALID`), it is
re-prepared once automatically and the request retried.

`requestHash` is a base64 SHA-256 of your request's critical parameters
(max 500 bytes) — **not** a server nonce; the caller computes it. Returns an
opaque, encrypted token string.

## `requestClassicIntegrityToken()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--warning">iOS: rejects</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
requestClassicIntegrityToken(nonce: string, cloudProjectNumber: string): Promise<string>
```

Play Integrity **Classic** flow (one-off, server-nonce based). Prefer Standard
for frequent checks. `nonce` must be a server-generated, single-use, URL-safe
base64 value of 16–500 bytes.
