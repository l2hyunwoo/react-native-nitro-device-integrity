---
description: "Play Integrity에 쓸 Google Cloud 프로젝트를 연결하고, Apple 앱에 App Attest 기능을 추가합니다."
translationOf: guide/platform-setup.md
---

# Google과 Apple 설정

개발자 계정과 앱을 설정해야 토큰을 받을 수 있습니다. 이 설정은 라이브러리가 대신할 수 없으니 직접 해야 합니다.

## Android(Play Integrity) {#android-play-integrity}

1. [Google Play Console](https://play.google.com/console/developers)에서 앱을 고르고 **Protected with Play**로 가세요.
2. **Play Integrity API** 옆의 **Get started**를 누르세요. 이어서 **Link Cloud project**를 누르고 사용할 Google Cloud 프로젝트를 고르세요. 연결하면 그 프로젝트의 Play Integrity API도 함께 켜집니다.
3. 연결한 Google Cloud 프로젝트의 **프로젝트 번호**를 복사하세요. 숫자로만 된 값이며 프로젝트 ID가 아닙니다. 이 번호를 `prepareStandardProvider`나 `requestClassicIntegrityToken`에 문자열로 넘깁니다.
4. 같은 Google Cloud 프로젝트에 서비스 계정을 만드세요. 서버가 Google에 토큰 해독을 요청할 때 씁니다. [만드는 순서](/ko/guide/server-verification#create-a-service-account)를 참고하세요.

Google Play에 올리지 않는 앱이라면 1번과 2번 대신 [Google Cloud 콘솔](https://console.cloud.google.com/marketplace/product/google/playintegrity.googleapis.com)에서 Play Integrity API를 켜고, 3번과 4번에서 그 프로젝트를 쓰세요. 서버에서 [앱 판정을 확인하는 조건](/ko/guide/server-verification#outside-google-play)도 따로 정해야 합니다.

메뉴 이름은 Google의 [설정 안내](https://developer.android.com/google/play/integrity/setup)를 따랐습니다.

## iOS(App Attest / DeviceCheck) {#ios-app-attest--devicecheck}

두 API를 쓰려면 앱의 App ID가 개발팀에 등록되어 있어야 합니다.

1. Xcode에서 앱 타깃을 고르고 **Signing & Capabilities**를 여세요. 개발팀을 고르고 **소유한 번들 식별자**를 적으세요.
2. App Attest를 쓴다면 같은 화면에서 **App Attest** capability(기능)를 추가하세요. Xcode가 `com.apple.developer.devicecheck.appattest-environment` entitlement를 넣어 줍니다. entitlement는 앱이 App Attest를 쓸 수 있게 하는 권한입니다.
3. DeviceCheck를 쓴다면 Apple Developer 포털에서 비공개 키를 만드세요. 서버가 Apple을 호출할 때 씁니다. [만드는 순서](/ko/guide/server-verification#create-a-devicecheck-key)를 참고하세요.

Expo 앱에서는 2번 대신 [config plugin](/ko/guide/expo-setup)을 쓰세요.

개발하는 동안 App Attest는 Apple의 개발 환경에서 쓰는 키를 만듭니다. TestFlight나 App Store에서 받은 앱은 항상 프로덕션 환경을 씁니다. 키는 둘 중 한 환경에서만 쓸 수 있으므로 [서버가 어느 환경의 키를 받을지](/ko/guide/server-verification#app-attest-ios) 정해야 합니다.

## 앱 검사하기 {#check-your-app}

2.0.0-next.3 다음 버전에는 앱에서 흔한 실수를 찾아 주는 명령이 있습니다. `ios`나 `app.json`이 있는 폴더에서 실행하세요. 파일을 읽기만 합니다.

```sh
npx -p @nitro-device-integrity/react-native nitro-device-integrity check
```

| 규칙 | 문제 |
| --- | --- |
| `missing-app-attest-entitlement` | App Attest를 호출하지만 iOS 프로젝트에 entitlement가 없습니다. |
| `provider-not-prepared` | Standard 토큰을 요청하지만 `prepareStandardProvider()`를 호출하지 않습니다. |
| `verified-in-app` | 앱 코드가 Google이나 Apple의 검증 서버를 호출합니다. 이 호출은 서버에서만 해야 합니다. |
| `verifier-location-unknown` | 검증 서버를 호출하는 파일이 앱 코드인지 서버 코드인지 알 수 없습니다(`info`). |
| `app-attest-entitlement-unknown` | App Attest를 호출하지만 이 폴더에 iOS 프로젝트나 Expo 설정이 없습니다(`info`). |
| `nothing-to-verify` | 토큰, attestation, assertion을 한 번도 요청하지 않습니다. |

이 명령은 이 폴더의 파일만 읽고 `build`, `dist`, 심볼릭 링크는 열지 않습니다. 서버, Play Console, Apple Developer 포털은 직접 확인하세요.

다른 도구에서 결과를 읽게 하려면 `--json`을 붙이세요. 종료 코드는 오류가 있으면 1, 검사를 끝내지 못하면 2입니다.
