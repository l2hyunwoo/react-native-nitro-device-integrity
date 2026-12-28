---
description: "DeviceIntegrity 객체를 만들고, Android와 iOS에서 쓸 수 있는 증명 메서드를 확인합니다."
translationOf: api/index.md
---

# API 레퍼런스

```typescript
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();
```

`createDeviceIntegrity()`는 호출할 때마다 새 객체를 만듭니다. `DeviceIntegrityModule`은 패키지를 import할 때 만들어지는 인스턴스입니다.

| API | 멤버 |
| --- | --- |
| [Play Integrity](/ko/api/play-integrity) | `prepareStandardProvider()`, `requestIntegrityToken()`, `requestClassicIntegrityToken()` |
| [App Attest](/ko/api/app-attest) | `generateKey()`, `attestKey()`, `generateAssertion()` |
| [DeviceCheck](/ko/api/device-check) | `getDeviceCheckToken()` |
| [오류](/ko/api/errors) | `isIntegrityError()`, `error.action`, `error.code` |

## 사용 가능 여부 {#availability}

### `isSupported` {#issupported}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
readonly isSupported: boolean
```

확인할 수 있는 범위에서 지원 여부를 반환합니다. Android에서는 Google Play Services를 사용할 수 있으면 `true`를 반환합니다. 이 값이 앱의 Play Integrity API 설정 완료를 **보장하지는 않습니다**. iOS에서는 `DCAppAttestService.shared.isSupported`를 사용합니다. 시뮬레이터에서는 항상 `false`입니다.

### `providerType` {#providertype}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
readonly providerType: 'playIntegrity' | 'appAttest' | 'unsupported'
```

기기에서 사용하는 provider를 나타냅니다. 플랫폼 전용 메서드를 호출하기 전에 이 값을 확인해 클라이언트 코드를 분기하세요.

## 버전 표시 {#version-notes}

API 레퍼런스의 "v0.1.0부터" 같은 버전 표시는 integrity 패키지를 기준으로 합니다. npm의 [v0.1.0](https://www.npmjs.com/package/react-native-nitro-device-integrity/v/0.1.0)은 [이 소스](https://github.com/l2hyunwoo/react-native-nitro-device-info/tree/react-native-nitro-device-integrity%400.1.0/packages/react-native-nitro-device-integrity)에 해당합니다.
