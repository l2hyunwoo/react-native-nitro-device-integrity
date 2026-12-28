---
description: "Create a DeviceIntegrity object, and check which attestation methods work on Android and iOS."
---

# API Reference

```typescript
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();
```

`createDeviceIntegrity()` creates a new object on each call. The package also exports `DeviceIntegrityModule`, an object that it creates on import. Use one of them in your whole app, because each object [prepares its own Play Integrity provider](/guide/play-integrity#prepare-the-provider-once).

| API | Members |
| --- | --- |
| [Play Integrity](/api/play-integrity) | `prepareStandardProvider()`, `requestIntegrityToken()`, `requestClassicIntegrityToken()` |
| [App Attest](/api/app-attest) | `generateKey()`, `attestKey()`, `generateAssertion()` |
| [DeviceCheck](/api/device-check) | `getDeviceCheckToken()` |
| [Errors](/api/errors) | `isIntegrityError()`, `error.action`, `error.code` |

## Availability

### `isSupported`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
readonly isSupported: boolean
```

Tells you whether the device can probably give you a token.

- **Android:** `true` when Google Play services is available. It does **not** mean that you finished the Play Integrity setup for your app.
- **iOS:** `true` when the device supports App Attest. It is always `false` on the Simulator. It does not cover [DeviceCheck](/api/device-check).

`true` does not mean that the device is safe. Only your server can check that.

### `providerType`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
readonly providerType: 'playIntegrity' | 'appAttest' | 'unsupported'
```

The attestation service on this device. Check it before you call a method that works on one platform only. It is `unsupported` when `isSupported` is `false`.

## Version notes

Version notes in this reference, such as "Since v0.1.0", refer to `react-native-nitro-device-integrity`, the 0.x package. [v0.1.0 on npm](https://www.npmjs.com/package/react-native-nitro-device-integrity/v/0.1.0) corresponds to [this source](https://github.com/l2hyunwoo/react-native-nitro-device-info/tree/react-native-nitro-device-integrity%400.1.0/packages/react-native-nitro-device-integrity).
