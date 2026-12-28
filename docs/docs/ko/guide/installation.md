---
description: "@nitro-device-integrity/react-native를 설치하고, iOS에서 Swift Package Manager로 연결하고, 네이티브 모듈을 불러오는지 확인합니다."
translationOf: guide/installation.md
---

# 설치

이 패키지는 서버에서 토큰을 검증할 때만 설치하세요. Google과 Apple 계정도 설정해야 합니다.

2.x는 npm `next` dist-tag로 배포하는 사전 배포 버전입니다. React Native 앱용과 NitroUI 앱용 패키지가 따로 있고, TypeScript API는 같습니다.

## 요구 사항 {#versions}

| 패키지(2.x)    | Nitro(정확한 버전)                      | 호스트                   | iOS       | Android     |
| -------------- | --------------------------------------- | ------------------------ | --------- | ----------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0 이상 | API 24 이상 |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0 이상 | API 24 이상 |

Nitro v1은 알파 버전이므로 표에 적힌 Nitro 버전을 그대로 쓰세요. NitroUI는 릴리스마다 정해진 Nitro 버전 하나에서만 동작하기 때문에 두 패키지에 필요한 버전이 다릅니다.

Android 기기에는 Google Play 스토어와 Google Play 서비스가 있어야 합니다. 웹은 지원하지 않습니다.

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

Expo 앱이라면 [Expo 설정](/ko/guide/expo-setup)을 먼저 읽으세요.

### iOS {#ios}

Nitro v1은 iOS를 CocoaPods가 아니라 Swift Package Manager(SPM)로 빌드합니다. 앱의 모든 네이티브 의존성에 `Package.swift`가 있어야 합니다. `node_modules`에서 의존성의 폴더를 열어 이 파일이 있는지 확인하세요.

1. 앱의 iOS 배포 대상을 16.0 이상으로 설정하세요. SPM 설정이 이 값을 복사하므로 먼저 바꿔야 합니다.
2. 앱 디렉터리에서 Swift 패키지를 설정하세요.

```sh
# CocoaPods를 쓰는 앱:
npx react-native spm add --deintegrate
# 이미 SPM을 쓰는 앱:
npx react-native spm update
```

React Native CLI 20은 `ios/Podfile`로 iOS 프로젝트를 찾으므로 비어 있더라도 파일을 남겨 두세요. CLI 21에는 필요 없습니다.

### Android의 React Native 0.89 {#react-native-089-on-android}

React Native 0.89를 쓴다면 Android에 임시 설정이 하나 필요합니다. 현재 Nitro v1 nightly는 React Native 0.89에 필요한 C++ 플래그를 설정하지 않아 `react-native-nitro-modules` 빌드가 `'folly/folly-config.h' file not found`로 실패합니다. 앱의 `android/build.gradle` 끝에 다음 코드를 추가하세요.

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

### 앱 다시 빌드하기 {#rebuild-the-app}

설치한 뒤에는 네이티브 앱을 다시 빌드하세요. 네이티브 코드가 들어 있는 패키지라서 JavaScript만 새로 고쳐서는 적용되지 않습니다.

## NitroUI 앱에 설치 {#install-in-a-nitroui-app}

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

이어서 앱을 다시 빌드하세요. 이 패키지에는 React Native가 필요 없습니다.

Android에서는 패키지에 앱의 `Context`가 필요합니다. `NitroActivity`를 쓰는 앱이라면 `nitro-ui prepare`가 알아서 설정합니다. `NitroActivity`를 쓰지 않고 직접 JavaScript를 시작하는 앱이라면 그 전에 `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)`를 호출하세요. 호출하지 않으면 `isSupported`가 `false`를 돌려주고, `Context`가 필요한 메서드는 해결 방법을 알려 주는 오류로 거부됩니다.

## 0.x에서 업그레이드 {#upgrade-from-0x}

1. `react-native-nitro-device-integrity`를 `@nitro-device-integrity/react-native`로 바꾸고 위의 Nitro 버전을 설치하세요.
2. import 경로를 바꾸세요. TypeScript API는 같습니다.
3. iOS와 Android의 설정이 달라졌으니 위 순서대로 다시 설정하고 앱을 다시 빌드하세요.

앱이 `react-native-nitro-modules` 0.x나 CocoaPods를 쓴다면 0.x를 계속 쓰세요.

## 설치 확인 {#check-the-installation}

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // 또는 '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', 'unsupported' 중 하나
console.log(integrity.isSupported);
```

iOS 시뮬레이터에서는 `unsupported`와 `false`가 나옵니다. 이 값으로는 계정 설정이 끝났는지 알 수 없습니다. 이어서 [Google과 Apple 설정](/ko/guide/platform-setup)을 마치세요.

## 코딩 에이전트 {#coding-agents}

`@nitro-device-integrity/react-native`에는 2.0.0-next.3 다음 버전부터 코딩 에이전트용 [스킬](https://agentskills.io)과 [`check` 명령](/ko/guide/platform-setup#check-your-app)이 들어 있습니다. 스킬은 설치한 버전에 맞춰져 있고, 라이브러리를 언제 쓰는지, 요청을 어떻게 보호하는지, 어떤 실수를 피해야 하는지, 0.x에서 어떻게 업그레이드하는지 에이전트에게 알려 줍니다.

에이전트는 `node_modules` 안을 찾아보지 않으므로 다음 명령으로 스킬을 프로젝트에 연결하세요.

```sh
npx skills sync
```

이 명령은 설치한 모든 패키지의 스킬을 `.agents/skills`에 연결합니다. 에이전트에게 쓰게 하기 전에 내용을 확인하고, 패키지를 추가하면 다시 실행하세요.
