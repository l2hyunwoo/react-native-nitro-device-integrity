---
description: "Create a DeviceIntegrity object, and check which attestation methods work on Android and iOS."
---

# API Reference

```typescript
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();
```

`createDeviceIntegrity()` creates a new object on each call. `DeviceIntegrityModule` is an instance that the package creates on import.

| API | Members |
| --- | --- |
| [Play Integrity](/api/play-integrity) | `prepareStandardProvider()`, `requestIntegrityToken()`, `requestClassicIntegrityToken()` |
| [App Attest](/api/app-attest) | `generateKey()`, `attestKey()`, `generateAssertion()` |
| [DeviceCheck](/api/device-check) | `getDeviceCheckToken()` |
| [Errors](/api/errors) | `isIntegrityError()`, `error.action`, `error.code` |

## Availability

### `isSupported`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
readonly isSupported: boolean
```

Best-effort check. On Android, `true` when Google Play Services is available
(does **not** guarantee the Play Integrity API is onboarded for your app). On
iOS, `DCAppAttestService.shared.isSupported` — always `false` on the Simulator.

### `providerType`

<span class="rp-badge rp-badge--tip">Since v0.1.0</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">Web: unavailable</span>

```typescript
readonly providerType: 'playIntegrity' | 'appAttest' | 'unsupported'
```

Which provider backs this device. Branch your client logic on this before
calling platform-specific methods.

## Version notes

Version notes in this reference, such as "Since v0.1.0", refer to the integrity package. [v0.1.0 on npm](https://www.npmjs.com/package/react-native-nitro-device-integrity/v/0.1.0) corresponds to [this source](https://github.com/l2hyunwoo/react-native-nitro-device-info/tree/react-native-nitro-device-integrity%400.1.0/packages/react-native-nitro-device-integrity).
