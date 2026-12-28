---
description: "DeviceIntegrity 객체를 만들고, Android와 iOS에서 쓸 수 있는 증명 메서드를 확인합니다."
translationOf: api/index.md
---

# API 레퍼런스

```typescript
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();
```

`createDeviceIntegrity()`는 호출할 때마다 새 객체를 만듭니다. 패키지를 import할 때 만들어지는 객체인 `DeviceIntegrityModule`도 있습니다. [Play Integrity의 토큰 provider는 객체마다 따로 준비](/ko/guide/play-integrity#prepare-the-provider-once)해야 하므로 앱 전체에서 둘 중 하나만 쓰세요.

| API | 멤버 |
| --- | --- |
| [Play Integrity](/ko/api/play-integrity) | `prepareStandardProvider()`, `requestIntegrityToken()`, `requestClassicIntegrityToken()` |
| [App Attest](/ko/api/app-attest) | `generateKey()`, `attestKey()`, `generateAssertion()` |
| [DeviceCheck](/ko/api/device-check) | `getDeviceCheckToken()` |
| [오류](/ko/api/errors) | `isIntegrityError()`, `error.action`, `error.code` |

## 사용 가능 여부 {#availability}

### `isSupported` {#issupported}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
readonly isSupported: boolean
```

이 기기에서 토큰을 받을 수 있을지 대략 알려 줍니다.

- **Android:** Google Play 서비스를 쓸 수 있으면 `true`입니다. 앱의 Play Integrity 설정이 끝났다는 뜻은 **아닙니다**.
- **iOS:** 기기가 App Attest를 지원하면 `true`입니다. 시뮬레이터에서는 항상 `false`입니다. [DeviceCheck](/ko/api/device-check)를 지원하는지는 알려 주지 않습니다.

`true`여도 기기가 안전하다는 뜻은 아닙니다. 안전한지는 서버에서만 확인할 수 있습니다.

### `providerType` {#providertype}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
readonly providerType: 'playIntegrity' | 'appAttest' | 'unsupported'
```

이 기기에서 쓸 수 있는 증명 서비스입니다. 한 플랫폼에서만 동작하는 메서드를 호출하기 전에 확인하세요. `isSupported`가 `false`이면 `unsupported`입니다.

## 버전 표시 {#version-notes}

API 레퍼런스의 "v0.1.0부터" 같은 버전 표시는 0.x 패키지 `react-native-nitro-device-integrity`를 기준으로 합니다. npm의 [v0.1.0](https://www.npmjs.com/package/react-native-nitro-device-integrity/v/0.1.0)은 [이 소스](https://github.com/l2hyunwoo/react-native-nitro-device-info/tree/react-native-nitro-device-integrity%400.1.0/packages/react-native-nitro-device-integrity)에 해당합니다.
