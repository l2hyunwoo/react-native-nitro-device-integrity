# @nitro-device-integrity

[English](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README.md) | [한국어](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README-ko.md)

Firebase 없이 React Native와 [NitroUI](https://github.com/margelo/nitro-ui)에서 Play Integrity, App Attest, DeviceCheck 토큰을 받습니다. [Nitro](https://nitro.margelo.com/) v1로 만들었습니다.

> **2.x는 사전 배포 버전(`next` 태그)입니다.** 안정 버전은 Nitro 0.x로 만든 0.x [`react-native-nitro-device-integrity`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main)입니다.

| 패키지                                                                                                       | 호스트          |
| ------------------------------------------------------------------------------------------------------------ | --------------- |
| [`@nitro-device-integrity/react-native`](https://www.npmjs.com/package/@nitro-device-integrity/react-native) | React Native 앱 |
| [`@nitro-device-integrity/nitro-ui`](https://www.npmjs.com/package/@nitro-device-integrity/nitro-ui)         | NitroUI 앱      |

두 패키지의 TypeScript API는 0.x와 같습니다. 코드에서는 import 경로만 바꾸면 되지만 iOS와 Android의 빌드 설정은 아래대로 다시 해야 합니다.

| 플랫폼  | API                               |
| ------- | --------------------------------- |
| Android | Play Integrity Standard와 Classic |
| iOS     | App Attest와 DeviceCheck          |

이 패키지는 서버에서 토큰을 검증할 때만 설치하세요. Google과 Apple 계정도 설정해야 합니다.

> **보호할 작업을 허용하기 전에 토큰, attestation, assertion을 모두 서버에서 검증해야 합니다.** 이 라이브러리는 기기에서 값을 받기만 합니다. 요청을 믿을지는 서버가 정합니다.

## 문서

- [Attestation 동작 방식](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/how-it-works)
- [Android에서 요청 보호하기](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/play-integrity), [iOS에서 요청 보호하기](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/app-attest)
- [서버에서 검증하기](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/server-verification)
- [API 레퍼런스](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/api/)
- [코딩 에이전트용 스킬](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/installation#coding-agents)(2.0.0-next.3 다음 버전부터): `npx skills sync`

## 버전

| 패키지(2.x)    | Nitro(정확한 버전)                      | 호스트                   | iOS       | Android     |
| -------------- | --------------------------------------- | ------------------------ | --------- | ----------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0 이상 | API 24 이상 |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0 이상 | API 24 이상 |

Nitro v1은 알파 버전이므로 표에 적힌 Nitro 버전을 그대로 쓰세요. NitroUI는 릴리스마다 정해진 Nitro 버전 하나에서만 동작하기 때문에 두 패키지에 필요한 버전이 다릅니다. 웹은 지원하지 않습니다.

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

**iOS**는 CocoaPods가 아니라 Swift Package Manager(SPM)로 빌드합니다. 앱의 모든 네이티브 의존성에 `Package.swift`가 있어야 합니다.

1. 앱의 iOS 배포 대상을 16.0 이상으로 설정하세요. SPM 설정이 이 값을 복사하므로 먼저 바꿔야 합니다.
2. 앱 디렉터리에서 `npx react-native spm update`를 실행하세요. 앱이 CocoaPods를 쓴다면 대신 `npx react-native spm add --deintegrate`를 한 번 실행하세요.

React Native CLI 20은 `ios/Podfile`로 iOS 프로젝트를 찾으므로 비어 있더라도 파일을 남겨 두세요. CLI 21에는 필요 없습니다.

**Android**에서 React Native 0.89를 쓴다면 [추가 설정](#react-native-089-android)이 필요합니다.

**Expo** 앱에서는 2.x를 아직 확인하지 않았고, Expo SDK 58의 iOS는 기본으로 CocoaPods를 씁니다. [Expo 설정](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/expo-setup)을 먼저 읽으세요.

설치한 뒤에는 네이티브 앱을 다시 빌드하세요. 토큰을 받으려면 플랫폼별 설정도 마쳐야 합니다.

- **Android:** Play Console에서 Google Cloud 프로젝트를 연결하고 그 프로젝트 번호를 쓰세요. 기기에 Google Play 스토어와 Google Play 서비스가 있어야 합니다.
- **iOS:** 앱 서명을 설정하고 App Attest capability(기능)를 추가하세요. DeviceCheck를 쓴다면 Apple Developer 계정에서 만든 DeviceCheck 키도 서버에 필요합니다.

자세한 순서는 [Google과 Apple 설정](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/platform-setup)에 있습니다.

### React Native 0.89 Android

현재 Nitro v1 nightly는 React Native 0.89에 필요한 C++ 플래그를 설정하지 않아 `react-native-nitro-modules` 빌드가 `'folly/folly-config.h' file not found`로 실패합니다. Nitro에서 고칠 때까지 앱의 `android/build.gradle` 끝에 다음 코드를 추가하세요.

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

React Native 0.88에는 이 설정이 필요 없습니다(0.88.2에서 확인). iOS와 0.x에도 필요 없습니다. Expo는 `android/build.gradle`을 자동으로 만들며, Expo에서는 이 설정을 확인하지 않았습니다.

## 설치: NitroUI

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

이어서 앱을 다시 빌드하세요. 이 패키지에는 React Native가 필요 없습니다.

Android에서는 패키지에 앱의 `Context`가 필요합니다. `NitroActivity`를 쓰는 앱이라면 `nitro-ui prepare`가 알아서 설정합니다. `NitroActivity`를 쓰지 않고 직접 JavaScript를 시작하는 앱이라면 그 전에 `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)`를 호출하세요. 호출하지 않으면 `isSupported`가 `false`를 돌려주고, `Context`가 필요한 메서드는 해결 방법을 알려 주는 오류로 거부됩니다.

## 사용법

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // 또는 '@nitro-device-integrity/nitro-ui'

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

호출이 실패하면 Promise가 거부됩니다. 원인은 `error.code`에서 확인하세요. `error.message`도 같은 코드로 시작합니다. 2.0.0-next.3 다음 버전부터는 `error.action`이 다음에 할 일도 알려 줍니다. 자세한 내용은 [오류](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/api/errors)에 있습니다.

## 제한 사항

- iOS 시뮬레이터는 App Attest를 지원하지 않습니다. 지원하는 실기기를 쓰세요.
- 토큰을 받았다고 해서 기기가 안전한 것은 아닙니다. 서버에서 토큰을 확인하고 요청을 받을지 정해야 합니다.
- 지원하지 않는 기기, 네트워크 오류, Google과 Apple의 호출 제한을 처리하세요. App Attest는 탈옥을 탐지하지 않습니다. attestation은 부정 사용을 막는 여러 신호 가운데 하나로 쓰세요.

## 예제와 기여

- [`example`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example): React Native 앱
- [`example-nitro-ui`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example-nitro-ui): NitroUI 앱

이 저장소를 빌드하고 테스트하는 방법은 [기여 안내](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/CONTRIBUTING-ko.md)에 있습니다.

## 라이선스

MIT
