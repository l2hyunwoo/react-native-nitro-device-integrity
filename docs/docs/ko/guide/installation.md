---
description: "react-native-nitro-device-integrity를 설치하고, iOS에서 CocoaPods로 연결하고, 네이티브 모듈을 불러오는지 확인합니다."
translationOf: guide/installation.md
---

# 설치

이 패키지는 `react-native-nitro-device-info`와 별개입니다. 앱에 Play Integrity, App Attest, DeviceCheck를 추가하며 Google과 Apple 계정 설정이 필요합니다. 서버에서 토큰을 검증할 때만 설치하세요.

```bash
yarn add react-native-nitro-device-integrity react-native-nitro-modules
cd ios && pod install
```

패키지의 네이티브 최소 버전은 iOS 14.0 이상과 Android API 24 이상입니다. Nitro와 React Native 의존성에 따라 높아질 수 있습니다. Play Integrity에는 Google Play Services가 필요합니다. DeviceCheck는 iOS 11부터 있지만 이 패키지는 iOS 11 설치를 지원하지 않습니다.

설치 후 네이티브 앱을 다시 빌드하세요. 웹용 진입점은 없습니다. Expo 앱은 [Expo 설정](/ko/guide/expo-setup)을 참고하세요.

## iOS에는 CocoaPods가 필요합니다 {#ios-needs-cocoapods}

`react-native-nitro-modules` 0.x에 `Package.swift`가 없어 Swift Package Manager(SPM)는 지원하지 않습니다. React Native 0.89의 새 앱은 기본으로 SPM을 사용합니다. 앱을 만들 때 `--skip-spm`을 붙이거나, 기존 앱을 CocoaPods로 바꾸세요.

```sh
npx react-native spm deinit
cd ios && pod install
```

## 코딩 에이전트 {#coding-agents}

0.2.2 다음 버전부터 `check` 명령과 설치한 버전에 맞는 [스킬](https://agentskills.io)이 들어 있습니다. 라이브러리를 쓸 때와 쓰지 말아야 할 때, 요청을 보호하는 방법, 자주 하는 실수를 담았습니다. 에이전트는 `node_modules` 안을 찾아보지 않으므로 프로젝트에 연결하세요.

```sh
npx skills sync
```

모든 의존 패키지의 스킬을 `.agents/skills`에 연결합니다. 쓰기 전에 내용을 확인하세요. 패키지를 추가하면 다시 실행하세요.

## 설치 확인 {#check-the-installation}

```ts
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

iOS 시뮬레이터에서는 `unsupported`와 `false`가 나옵니다. 이 값은 계정 설정이 끝났는지 알려 주지 않습니다. 이어서 [Google과 Apple 설정](/ko/guide/platform-setup)을 마치세요.
