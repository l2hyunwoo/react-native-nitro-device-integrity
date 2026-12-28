---
description: "Get an Apple DeviceCheck token with getDeviceCheckToken, and use it on your server to read or set two bits per device."
---

# DeviceCheck

iOS only. On Android, this method rejects with `UNSUPPORTED_PLATFORM`.

## `getDeviceCheckToken()`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--warning">Android: rejects</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
getDeviceCheckToken(): Promise<string>
```

Generates an Apple DeviceCheck token (device-level, lighter than App Attest).
Your server queries/updates the device's 2 bits of state via Apple's DeviceCheck
API.
