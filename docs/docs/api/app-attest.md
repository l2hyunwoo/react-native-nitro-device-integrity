---
description: "Generate an App Attest key, attest it, and sign requests with generateKey, attestKey, and generateAssertion on iOS."
---

# App Attest

iOS only. On Android, these methods reject with `UNSUPPORTED_PLATFORM`.

## `generateKey()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
generateKey(): Promise<string>
```

Creates an App Attest key pair in the Secure Enclave and returns its `keyId`.

> [!WARNING]
> **Store the keyId yourself**
>
> The library does not store the `keyId`, and you cannot use the key without it.
> Store it, for example in the Keychain. App Attest keys **do not survive an app
> reinstall**, a move to another device, or a restore from a backup. Generate a new
> key when `error.action` is `new-key`.

## `attestKey()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
attestKey(keyId: string, clientDataHash: string): Promise<string>
```

Asks Apple to confirm that the key belongs to your real app. You can do this only **once** for each key. The call needs a network connection.

`clientDataHash` is the SHA-256 digest of your server's challenge, as base64. The library does **not** hash for you. The digest must be exactly **32 bytes** before you encode it. A value that is not base64 rejects with `INVALID_BASE64`, and a digest of another length rejects with `INVALID_INPUT`. The library checks this before it checks whether the device supports App Attest.

Returns the attestation as base64. Send it to your server, because only your server can [verify it](/guide/server-verification#app-attest-ios).

If the call rejects with `SERVER_UNAVAILABLE`, try again later with the same `keyId` and the same `clientDataHash`. After any other error from Apple, discard the key and generate a new one. [`error.action`](/api/errors#what-to-do) tells you which one to do.

## `generateAssertion()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
generateAssertion(keyId: string, clientDataHash: string): Promise<string>
```

Signs one request with an attested key. It works offline.

Build the request data from a new one-time challenge from your server and the content of the request. Pass the SHA-256 digest of that data as base64. The same input checks as in `attestKey` apply.

Returns the assertion as base64. Your server [verifies the signature](/guide/server-verification#app-attest-ios), and it checks the challenge and a counter that only goes up, so that nobody can send the same request again.
