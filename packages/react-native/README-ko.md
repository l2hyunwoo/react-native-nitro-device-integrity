# @nitro-device-integrity

[English](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README.md) | [한국어](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README-ko.md)

[Nitro](https://nitro.margelo.com/) v1로 React Native와 [NitroUI](https://github.com/margelo/nitro-ui)에서 device attestation을 사용합니다.

> **2.x는 프리릴리스(`next` 태그)입니다.** 안정 버전은 Nitro 0.x 기반 1.x [`react-native-nitro-device-integrity`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main)입니다.

| 패키지                                                                                                       | 호스트          |
| ------------------------------------------------------------------------------------------------------------ | --------------- |
| [`@nitro-device-integrity/react-native`](https://www.npmjs.com/package/@nitro-device-integrity/react-native) | React Native 앱 |
| [`@nitro-device-integrity/nitro-ui`](https://www.npmjs.com/package/@nitro-device-integrity/nitro-ui)         | NitroUI 앱      |

두 패키지는 같은 소스에서 빌드하며 TypeScript API는 1.x와 같습니다. import 경로만 바뀝니다.

| 플랫폼  | API                               |
| ------- | --------------------------------- |
| Android | Play Integrity Standard와 Classic |
| iOS     | App Attest와 DeviceCheck          |

> **보호할 작업을 허용하기 전에 백엔드에서 발급된 토큰·attestation·assertion을 검증해야 합니다.** 라이브러리는 네이티브 API를 제공하며 요청을 신뢰할지는 서버에서 판단합니다.

## 버전

| 패키지(2.x)    | Nitro(정확한 버전)                      | 호스트                   | iOS       | Android     |
| -------------- | --------------------------------------- | ------------------------ | --------- | ----------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0 이상 | API 24 이상 |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0 이상 | API 24 이상 |

NitroUI 릴리스마다 Nitro 버전을 하나로 고정하므로 두 패키지의 Nitro 버전이 다릅니다.

Nitro v1은 알파 버전입니다. 표의 Nitro 버전을 그대로 사용하세요.

### 확인한 버전

| 패키지         | 호스트              | iOS                                 | Android                                     |
| -------------- | ------------------- | ----------------------------------- | ------------------------------------------- |
| `react-native` | React Native 0.89.1 | SPM: 동작. CocoaPods: 지원하지 않음 | [추가 설정](#react-native-089-android) 필요 |
| `react-native` | React Native 0.88.2 | SPM: 동작. CocoaPods: 지원하지 않음 | 동작                                        |
| `nitro-ui`     | NitroUI 0.8.0       | 동작                                | 동작                                        |

## 설치: React Native

```sh
yarn add @nitro-device-integrity/react-native@next \
  react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 \
  nitro-core@1.0.0-nightly.145.g8bde43445887
```

- **iOS:** Nitro v1은 CocoaPods가 아니라 Swift Package Manager로 빌드합니다. 먼저 앱의 iOS 배포 대상을 16.0 이상으로 설정하세요. 앱이 CocoaPods를 쓰면 `npx react-native spm add --deintegrate`를 한 번 실행하고, 이미 SPM을 쓰면 `npx react-native spm update`를 실행하세요. React Native CLI 20은 `ios/Podfile`로 iOS 프로젝트를 찾으므로 비어 있더라도 파일을 남겨 두세요. CLI 21에는 필요 없습니다. 앱의 모든 네이티브 의존성에 `Package.swift`가 있어야 합니다.
- **Android:** Google Play Services와 Play Integrity를 설정한 Google Cloud 프로젝트가 필요합니다. Play Console에서 프로젝트를 연결하고 프로젝트 번호를 사용하세요.
- **iOS 계정:** 앱 서명과 App Attest 기능을 설정하세요. DeviceCheck 서버 조회에는 Apple Developer 계정의 DeviceCheck 키가 필요합니다.
- **Expo:** React Native 패키지에는 1.x의 config plugin(`app.plugin.js`)이 들어 있습니다. [Expo 설정 안내](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/docs/device-attestation-ko.md)를 참고하세요. 2.x에서는 아직 검증하지 않았습니다.

### React Native 0.89 Android

2.x 프리릴리스를 React Native 0.89의 Android에서 쓸 때만 필요한 임시 설정입니다. 현재 Nitro v1 nightly는 React Native 0.89에 필요한 C++ 플래그를 설정하지 않아 `react-native-nitro-modules` 빌드가 `'folly/folly-config.h' file not found`로 실패합니다. 앱의 `android/build.gradle` 끝에 다음 코드를 추가하세요.

```groovy
// Remove this block when a react-native-nitro-modules release sets these flags itself.
subprojects { subproject ->
    if (subproject.name == "react-native-nitro-modules") {
        subproject.plugins.withId("com.android.library") {
            subproject.android.defaultConfig.externalNativeBuild.cmake.cppFlags(
                "-DRN_SERIALIZABLE_STATE",
                "-DFOLLY_NO_CONFIG=1",
                "-DFOLLY_HAVE_CLOCK_GETTIME=1",
                "-DFOLLY_USE_LIBCPP=1",
                "-DFOLLY_CFG_NO_COROUTINES=1",
                "-DFOLLY_MOBILE=1",
                "-DFOLLY_HAVE_RECVMMSG=1",
                "-DFOLLY_HAVE_PTHREAD=1",
                "-DFOLLY_HAVE_XSI_STRERROR_R=1"
            )
        }
    }
}
```

이 설정 없이 쓰려면 React Native 0.88을 사용하세요(0.88.2에서 확인). iOS와 1.x에는 필요 없습니다. Expo 앱은 `android/build.gradle`을 자동으로 생성하며, Expo에서는 이 설정을 확인하지 않았습니다.

## 설치: NitroUI

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

패키지에 Android Context 초기화 클래스(`nitroUI.android.activityInitializer`)가 선언되어 있으며 `nitro-ui prepare`가 이를 등록합니다. Android 호스트가 `NitroActivity` 밖에서 JavaScript를 시작하면 JavaScript를 시작하기 전에 `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)`를 호출하세요. Context가 없으면 Context가 필요한 메서드는 해결 방법을 알려 주는 오류로 reject되고 `isSupported`는 `false`를 반환합니다.

NitroUI 패키지는 React Native를 import하지 않습니다. 동기 멤버 두 개(`isSupported`, `providerType`)는 iOS 시뮬레이터와 Android 에뮬레이터에서 각각 16ms 미만이 걸렸습니다.

## 사용법

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // 또는 '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

`isSupported`는 기기에서 API를 사용할 수 있는지 확인합니다. 개발자 계정 설정이나 서버 검증 성공을 보장하지는 않습니다.

| 흐름                    | 앱 호출                                                                          | 백엔드 역할                                |
| ----------------------- | -------------------------------------------------------------------------------- | ------------------------------------------ |
| Play Integrity Standard | `prepareStandardProvider(projectNumber)` 후 `requestIntegrityToken(requestHash)` | 토큰을 복호화하고 요청과 판정 검증         |
| Play Integrity Classic  | `requestClassicIntegrityToken(nonce, projectNumber)`                             | 토큰을 복호화하고 발급한 nonce와 판정 검증 |
| App Attest 등록         | `generateKey()` 후 `attestKey(keyId, clientDataHash)`                            | attestation 검증 후 공개 키 저장           |
| App Attest 요청         | `generateAssertion(keyId, clientDataHash)`                                       | 서명·새 challenge·증가하는 카운터 검증     |
| DeviceCheck             | `getDeviceCheckToken()`                                                          | Apple DeviceCheck 서버 API 사용            |

앱에서 요청 해시를 계산하고 결과를 백엔드로 보내세요. App Attest의 `clientDataHash`는 32바이트 SHA-256 해시를 base64로 인코딩한 값이어야 합니다. assertion의 client data에는 서버가 새로 발급한 challenge와 요청 payload를 포함하세요. `keyId`는 앱에서 저장해야 하며 라이브러리가 대신 보관하지 않습니다.

네이티브 호출에 실패하면 반환한 promise가 reject됩니다. 오류 식별자는 `error.code`로 읽습니다. `error.message`도 같은 코드로 시작합니다. 전체 예제, 입력 조건, 오류 코드, 서버 검증 안내는 [API 레퍼런스](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/docs/device-attestation-ko.md)(1.x 기준, API는 같음)를 참고하세요.

## 제한 사항

- iOS 시뮬레이터는 App Attest를 지원하지 않습니다. attestation에는 지원하는 실기기를 사용하세요.
- 토큰만으로 기기를 신뢰할 수는 없습니다. 백엔드에서 provider 응답을 확인하고 서비스의 접근 정책을 적용해야 합니다.
- 미지원 기기, 네트워크 오류, 플랫폼 호출 제한을 처리하세요. App Attest는 탈옥 탐지기가 아니며 attestation은 부정 사용 방지 정책의 판단 근거 중 하나입니다.

## 예제와 기여

- [`example`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example): React Native 앱
- [`example-nitro-ui`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example-nitro-ui): NitroUI 앱

소스 설치와 테스트는 [기여 안내](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/CONTRIBUTING-ko.md)를 참고하세요.

## 라이선스

MIT
