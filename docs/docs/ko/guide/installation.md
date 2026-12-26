---
translationOf: guide/installation.md
---

# 설치

이 패키지는 앱에 Play Integrity, App Attest, DeviceCheck를 추가하며 Google과 Apple 계정 설정이 필요합니다. 서버에서 토큰을 검증할 때만 설치하세요.

2.x는 npm `next` dist-tag로 배포하는 사전 배포 버전입니다. React Native 앱용 패키지와 NitroUI 앱용 패키지가 따로 있으며 TypeScript API는 같습니다.

## 버전 {#versions}

| 패키지(2.x)    | Nitro(정확한 버전)                      | 호스트                   | iOS       | Android     |
| -------------- | --------------------------------------- | ------------------------ | --------- | ----------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0 이상 | API 24 이상 |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0 이상 | API 24 이상 |

NitroUI 릴리스마다 Nitro 버전을 하나로 고정하므로 두 패키지의 Nitro 버전이 다릅니다.

Nitro v1은 알파 버전입니다. 표의 Nitro 버전을 그대로 사용하세요.

### 확인한 버전 {#tested-versions}

| 패키지         | 호스트              | iOS                                 | Android                                     |
| -------------- | ------------------- | ----------------------------------- | ------------------------------------------- |
| `react-native` | React Native 0.89.1 | SPM: 동작. CocoaPods: 지원하지 않음 | [추가 설정](#react-native-089-on-android) 필요 |
| `react-native` | React Native 0.88.2 | SPM: 동작. CocoaPods: 지원하지 않음 | 동작                                        |
| `nitro-ui`     | NitroUI 0.8.0       | 동작                                | 동작                                        |

## React Native 앱에 설치 {#install-in-a-react-native-app}

```sh
yarn add @nitro-device-integrity/react-native@next \
  react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 \
  nitro-core@1.0.0-nightly.145.g8bde43445887
```

Nitro v1은 iOS를 CocoaPods가 아니라 Swift Package Manager(SPM)로 빌드합니다. 앱의 모든 네이티브 의존성에 `Package.swift`가 있어야 합니다.

1. 앱의 iOS 배포 대상을 16.0 이상으로 설정하세요. SPM 설정이 이 값을 복사하므로 먼저 바꿔야 합니다.
2. 앱 디렉터리에서 Swift 패키지를 설정하세요.

```sh
# CocoaPods를 쓰는 앱:
npx react-native spm add --deintegrate
# 이미 SPM을 쓰는 앱:
npx react-native spm update
```

React Native CLI 20은 `ios/Podfile`로 iOS 프로젝트를 찾으므로 비어 있더라도 파일을 남겨 두세요. CLI 21에는 필요 없습니다.

Android에는 Google Play Services가 필요합니다. 설치 후 네이티브 앱을 다시 빌드하세요. 웹용 진입점은 없습니다. Expo 앱은 [Expo 설정](/ko/guide/expo-setup)을 참고하세요.

### Android의 React Native 0.89 {#react-native-089-on-android}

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

이 설정 없이 쓰려면 React Native 0.88을 사용하세요(0.88.2에서 확인). iOS와 0.x에는 필요 없습니다. Expo 앱은 `android/build.gradle`을 자동으로 생성하며, Expo에서는 이 설정을 확인하지 않았습니다.

## NitroUI 앱에 설치 {#install-in-a-nitroui-app}

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

패키지에 Android Context 초기화 클래스(`nitroUI.android.activityInitializer`)가 선언되어 있으며 `nitro-ui prepare`가 이를 등록합니다. Android 호스트가 `NitroActivity` 밖에서 JavaScript를 시작하면 JavaScript를 시작하기 전에 `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)`를 호출하세요. Context가 없으면 Context가 필요한 메서드는 해결 방법을 알려 주는 오류로 reject되고 `isSupported`는 `false`를 반환합니다.

NitroUI 패키지는 React Native를 import하지 않습니다. 동기 멤버 두 개(`isSupported`, `providerType`)는 iOS 시뮬레이터와 Android 에뮬레이터에서 각각 16ms 미만이 걸렸습니다.

## 0.x에서 업그레이드 {#upgrade-from-0x}

1. `react-native-nitro-device-integrity`를 `@nitro-device-integrity/react-native`로 바꾸고 위의 Nitro 버전을 설치하세요.
2. import 경로를 바꾸세요. TypeScript API는 같습니다.
3. 위의 iOS·Android 설정을 마친 뒤 앱을 다시 빌드하세요.

앱이 `react-native-nitro-modules` 0.x나 CocoaPods를 사용한다면 0.x를 계속 사용하세요.

## 코딩 에이전트 {#coding-agents}

2.0.0-next.3 다음 버전부터 `check` 명령과 설치한 버전에 맞는 [스킬](https://agentskills.io)이 들어 있습니다. 라이브러리를 쓸 때와 쓰지 말아야 할 때, 자주 하는 실수, 옮기는 방법을 담았습니다. 에이전트는 `node_modules` 안을 찾아보지 않으므로 프로젝트에 연결하세요.

```sh
npx skills sync
```

모든 의존 패키지의 스킬을 `.agents/skills`에 연결합니다. 쓰기 전에 내용을 확인하세요. 패키지를 추가하면 다시 실행하세요.

## 설치 확인 {#check-the-installation}

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // 또는 '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

iOS 시뮬레이터에서는 `unsupported`와 `false`가 나옵니다. 이 값은 계정 설정이 끝났는지 알려 주지 않습니다. 이어서 [Google과 Apple 설정](/ko/guide/platform-setup)을 마치세요.
