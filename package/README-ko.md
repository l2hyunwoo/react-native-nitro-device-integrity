# react-native-nitro-device-integrity

[English](README.md) | **한국어**

Firebase 없이 React Native에서 Play Integrity, App Attest, DeviceCheck 토큰을 받습니다. [Nitro Modules](https://nitro.margelo.com/)로 만들었습니다.

| 플랫폼  | API                               |
| ------- | --------------------------------- |
| Android | Play Integrity Standard와 Classic |
| iOS     | App Attest와 DeviceCheck          |

이 패키지는 서버에서 토큰을 검증할 때만 설치하세요. Google과 Apple 계정도 설정해야 합니다. [`react-native-nitro-device-info`](https://github.com/l2hyunwoo/react-native-nitro-device-info)가 없어도 쓸 수 있지만, 그 라이브러리는 앱 안에서 기기를 검사하므로 함께 쓰기 좋습니다.

> **보호할 작업을 허용하기 전에 토큰, attestation, assertion을 모두 서버에서 검증해야 합니다.** 이 라이브러리는 기기에서 값을 받기만 합니다. 요청을 믿을지는 서버가 정합니다.

## 문서

- [Attestation 동작 방식](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/how-it-works)
- [Android에서 요청 보호하기](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/play-integrity), [iOS에서 요청 보호하기](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/app-attest)
- [서버에서 검증하기](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/server-verification)
- [API 레퍼런스](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/api/)
- [코딩 에이전트용 스킬](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/installation#coding-agents)(0.2.2 다음 버전부터): `npx skills sync`

## 설치

iOS 14.0 이상과 CocoaPods, 또는 Android API 24 이상이 필요합니다. 함께 쓰는 React Native나 Nitro가 더 높은 버전을 요구하면 그 버전을 따라야 합니다. 웹은 지원하지 않습니다.

**iOS에는 CocoaPods가 필요합니다.** `react-native-nitro-modules` 0.x에 `Package.swift`가 없어 이 패키지는 Swift Package Manager(SPM)를 지원하지 않습니다. 그런데 React Native CLI 21.1.2는 React Native 0.87 이상으로 만드는 새 앱에 SPM을 설정합니다. 앱을 새로 만든다면 `--skip-spm`을 붙이세요. 이미 SPM을 쓰는 앱이라면 먼저 CocoaPods로 바꾸세요.

```sh
npx react-native spm deinit
```

이어서 패키지를 설치하고 네이티브 앱을 다시 빌드하세요.

```sh
yarn add react-native-nitro-device-integrity react-native-nitro-modules
cd ios && pod install
```

토큰을 받으려면 플랫폼별 설정을 마쳐야 합니다.

- **Android:** Play Console에서 Google Cloud 프로젝트를 연결하고 그 프로젝트 번호를 쓰세요. 기기에 Google Play 스토어와 Google Play 서비스가 있어야 합니다.
- **iOS:** 앱 서명을 설정하고 App Attest capability(기능)를 추가하세요. DeviceCheck를 쓴다면 Apple Developer 계정에서 만든 DeviceCheck 키도 서버에 필요합니다.
- **Expo:** [Expo 설정](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/expo-setup)을 따르세요. config plugin은 App Attest를 쓸 때만 필요합니다.

자세한 순서는 [Google과 Apple 설정](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/platform-setup)에 있습니다.

## 사용법

```ts
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

`isSupported`는 이 기기에서 토큰을 받을 수 있을지 대략 알려 줍니다. 계정 설정이 끝났는지, 서버 검증을 통과할지는 알 수 없습니다.

| 방법                    | 앱이 호출하는 것                                                                 | 서버가 하는 일                                      |
| ----------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------- |
| Play Integrity Standard | `prepareStandardProvider(projectNumber)` 후 `requestIntegrityToken(requestHash)` | 토큰을 해독하고 요청과 판정을 확인합니다            |
| Play Integrity Classic  | `requestClassicIntegrityToken(nonce, projectNumber)`                             | 토큰을 해독하고, 발급한 nonce와 판정을 확인합니다   |
| App Attest 등록         | `generateKey()` 후 `attestKey(keyId, clientDataHash)`                            | attestation을 검증하고 공개 키를 저장합니다         |
| App Attest 요청         | `generateAssertion(keyId, clientDataHash)`                                       | 서명, 새 challenge, 계속 커지는 카운터를 확인합니다 |
| DeviceCheck             | `getDeviceCheckToken()`                                                          | Apple의 DeviceCheck API를 호출합니다                |

해시는 앱에서 계산하고, 받은 결과는 서버로 보내세요. App Attest의 `clientDataHash`에는 32바이트 SHA-256 해시를 base64로 바꿔 넘깁니다. 요청마다 서버에서 새로 받은 challenge와 요청 내용을 함께 해시하세요. `keyId`는 라이브러리가 저장하지 않으므로 앱에서 저장해야 합니다.

호출이 실패하면 Promise가 거부됩니다. 원인은 `error.code`에서 확인하세요. `error.message`도 같은 코드로 시작합니다. 0.2.2 다음 버전부터는 `error.action`이 다음에 할 일도 알려 줍니다. 자세한 내용은 [오류](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/api/errors)에 있습니다.

## 제한 사항

- iOS 시뮬레이터는 App Attest를 지원하지 않습니다. 지원하는 실기기를 쓰세요.
- 토큰을 받았다고 해서 기기가 안전한 것은 아닙니다. 서버에서 토큰을 확인하고 요청을 받을지 정해야 합니다.
- 지원하지 않는 기기, 네트워크 오류, Google과 Apple의 호출 제한을 처리하세요. App Attest는 탈옥을 탐지하지 않습니다. attestation은 부정 사용을 막는 여러 신호 가운데 하나로 쓰세요.

## 예제와 기여

[Integrity Demo](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/example/README-ko.md)에서 각 메서드를 호출하는 방법을 볼 수 있습니다. 이 저장소를 빌드하고 테스트하는 방법은 [기여 안내](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/CONTRIBUTING-ko.md)에 있습니다.

## 라이선스

MIT
