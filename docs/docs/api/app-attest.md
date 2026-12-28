---
description: "Generate an App Attest key, attest it, and sign requests with generateKey, attestKey, and generateAssertion on iOS."
---

# App Attest

iOS only. On Android, these methods reject with `UNSUPPORTED_PLATFORM`.

## `generateKey()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
generateKey(): Promise<string>
```

Generates an App Attest key pair in the Secure Enclave and returns its `keyId`.

> [!WARNING]
> **Persist the keyId yourself**
>
> The `keyId` is the only handle to this key — store it (e.g. Keychain). The
> library does not persist `keyId`. App Attest keys **do not survive app reinstall**;
> regenerate on `DCError.invalidKey`.

## `attestKey()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
attestKey(keyId: string, clientDataHash: string): Promise<string>
```

Attests a key (**once** per key, per install). Makes a network call to Apple.
`clientDataHash` is base64 of `SHA-256(server challenge)` and must decode to
exactly **32 bytes**. The library does **not** hash for you. Malformed base64
rejects with `INVALID_BASE64`; any other decoded length rejects with
`INVALID_INPUT`, before checking iOS device support. Returns base64 of the
opaque CBOR attestation object.

## `generateAssertion()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
generateAssertion(keyId: string, clientDataHash: string): Promise<string>
```

Generates an assertion for a subsequent request (offline). Hash client data that
contains a fresh one-time server challenge and the request payload. Pass its
32-byte SHA-256 digest as base64; the same validation as `attestKey` applies. Returns base64
of the opaque CBOR assertion object. Your server checks the issued challenge and
monotonic counter to detect replays.
