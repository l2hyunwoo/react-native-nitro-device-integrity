---
translationOf: guide/installation.md
---

# 설치

이 패키지는 서버에서 토큰을 검증할 때만 설치하세요. Google과 Apple 계정도 설정해야 합니다. `react-native-nitro-device-info`는 없어도 됩니다.

## 요구 사항 {#requirements}

- iOS 14.0 이상, CocoaPods
- Android API 24 이상. 기기에 Google Play 스토어와 Google Play 서비스가 있어야 합니다.
- `react-native-nitro-modules` 0.35.0 이상, 1.0 미만

함께 쓰는 React Native나 Nitro가 더 높은 iOS·Android 버전을 요구하면 그 버전을 따라야 합니다. 이 패키지는 React Native 0.89에서 확인했습니다. 웹은 지원하지 않습니다.

## iOS에는 CocoaPods가 필요합니다 {#ios-needs-cocoapods}

`react-native-nitro-modules` 0.x에 `Package.swift`가 없어 이 패키지는 Swift Package Manager(SPM)를 지원하지 않습니다. 그런데 React Native CLI 21.1.2는 React Native 0.87 이상으로 만드는 새 앱에 SPM을 설정합니다. 앱을 새로 만든다면 `--skip-spm`을 붙이세요. 이미 SPM을 쓰는 앱이라면 다음 단계로 가기 전에 CocoaPods로 바꾸세요.

```sh
npx react-native spm deinit
```

## 패키지 설치 {#install-the-package}

```bash
yarn add react-native-nitro-device-integrity react-native-nitro-modules
cd ios && pod install
```

Android에는 더 할 일이 없습니다. Expo 앱이라면 이 명령 대신 [Expo 설정](/ko/guide/expo-setup)을 따르세요.

설치한 뒤에는 네이티브 앱을 다시 빌드하세요. 네이티브 코드가 들어 있는 패키지라서 JavaScript만 새로 고쳐서는 적용되지 않습니다.

## 설치 확인 {#check-the-installation}

```ts
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', 'unsupported' 중 하나
console.log(integrity.isSupported);
```

iOS 시뮬레이터에서는 `unsupported`와 `false`가 나옵니다. 이 값으로는 계정 설정이 끝났는지 알 수 없습니다. 이어서 [Google과 Apple 설정](/ko/guide/platform-setup)을 마치세요.
