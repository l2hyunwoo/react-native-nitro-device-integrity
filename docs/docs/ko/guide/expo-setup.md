---
description: "@nitro-device-integrity/react-native의 config plugin으로 Expo 앱에 App Attest entitlement를 추가합니다."
translationOf: guide/expo-setup.md
---

# Expo 설정

2.x는 아직 Expo 앱에서 확인하지 않았습니다.

> [!WARNING]
> **Expo SDK 58의 iOS는 기본으로 CocoaPods를 씁니다**
>
> 2.x는 CocoaPods를 지원하지 않고 Swift Package Manager(SPM)가 필요합니다. Expo SDK 58에서 SPM은 [미리보기](https://expo.dev/changelog/sdk-58)로만 쓸 수 있습니다. iOS 앱이 CocoaPods를 쓴다면 [0.x](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/guide/expo-setup)를 쓰세요.

[Expo 개발 빌드(development build)](https://docs.expo.dev/develop/development-builds/introduction/)나 EAS Build를 쓰세요. Expo Go에는 이 네이티브 모듈이 없습니다.

```bash
npx expo install @nitro-device-integrity/react-native@next react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 nitro-core@1.0.0-nightly.145.g8bde43445887
```

App Attest를 쓴다면 앱 설정에 config plugin을 추가하세요. App Attest를 쓸 수 있게 하는 권한인 entitlement를 iOS 앱에 넣어 줍니다.

```json
{
  "expo": {
    "plugins": [
      [
        "@nitro-device-integrity/react-native",
        {
          "appAttest": true
        }
      ]
    ]
  }
}
```

패키지를 설치하거나 plugin 옵션을 바꾼 뒤에는 개발 빌드를 새로 만드세요.

| 옵션 | 기본값 | 효과 |
| --- | --- | --- |
| `appAttest` | `false` | iOS 앱에 `com.apple.developer.devicecheck.appattest-environment` entitlement를 `development` 값으로 추가합니다. |

배포용 빌드에서도 `development` 값을 그대로 두면 됩니다. TestFlight나 App Store에서 받은 앱은 이 값을 무시하고 항상 프로덕션 환경을 씁니다.

> [!WARNING]
> **Apple Developer 포털에서도 App Attest를 켜야 합니다**
>
> plugin은 App ID의 App Attest capability(기능)를 켤 수 없습니다. Apple Developer 포털에서 App ID의 **App Attest**를 직접 켜거나, EAS나 Xcode의 자동 서명에 맡기세요. 켜지 않으면 앱에 서명하거나 기기에 설치할 수 없습니다. 설치할 때 나는 오류의 코드는 `0xE8008016`입니다.

Play Integrity(Android)와 DeviceCheck(iOS)는 entitlement나 권한이 필요하지 않아 config plugin 없이 쓸 수 있습니다. Play Integrity는 코드에서 `cloudProjectNumber`만 넘기면 됩니다.

이어서 [Google과 Apple 설정](/ko/guide/platform-setup)을 마치세요.
