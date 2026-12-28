---
description: "Get an Apple DeviceCheck token with getDeviceCheckToken, and use it on your server to read or set two bits per device."
---

# DeviceCheck

iOS only. On Android, this method rejects with `UNSUPPORTED_PLATFORM`.

## `getDeviceCheckToken()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
getDeviceCheckToken(): Promise<string>
```

Gets an Apple DeviceCheck token as base64. The token identifies the device. It does not contain your request, so use [App Attest](/api/app-attest) to protect the content of a request.

Send the token to your server, and use each token only once. Call this method again whenever your server needs to call Apple. Your server may send the same token again only to retry a call that failed.

With the token, your server can read and change two bits that Apple keeps for each device, for example to remember that a device already used a free trial. See [how to call Apple](/guide/server-verification#devicecheck-ios).

```typescript
try {
  const token = await integrity.getDeviceCheckToken();
  await postToYourServer({ token });
} catch (error) {
  // This device gave no token. Let your server decide what to allow.
}
```

`integrity` is the object from `createDeviceIntegrity()`, and `postToYourServer` is a function that you write.

`isSupported` and `providerType` describe App Attest, not DeviceCheck. DeviceCheck may work on a device where `providerType` is `unsupported`. Call this method and handle the error. If the device does not support DeviceCheck, `error.code` is `UNSUPPORTED_PLATFORM`.
