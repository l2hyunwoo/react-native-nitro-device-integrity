---
description: "Play Integrity에 쓸 Google Cloud 프로젝트를 연결하고, Apple 앱에 App Attest 기능을 추가합니다."
translationOf: guide/platform-setup.md
---

# Google과 Apple 설정

개발자 계정과 앱을 설정해야 토큰이 발급됩니다.

## Android(Play Integrity) {#android-play-integrity}

1. **Google Cloud** 프로젝트를 만들거나 선택하고 Play Integrity API를 켜세요.
2. **Play Console** → *Play Integrity API*에서 연결하세요.
3. **Cloud 프로젝트 번호**를 `prepareStandardProvider` / `requestClassicIntegrityToken`에 전달하세요.
4. 서버에서 Google 서비스 계정 또는 응답 암호화 키를 설정하세요.

## iOS(App Attest / DeviceCheck) {#ios-app-attest--devicecheck}

1. 앱 타깃에 **App Attest** 기능을 추가하세요(Xcode → Signing & Capabilities). `com.apple.developer.devicecheck.appattest-environment` entitlement를 추가합니다.
2. **소유한 번들 식별자**를 사용하고 Development Team을 설정하세요.
3. DeviceCheck 서버 조회용 `.p8` 키를 Apple Developer 포털에서 만드세요.

> [!NOTE]
> **개발자 계정과 앱 타깃 설정이 필요합니다**
>
> 위 항목은 개발자 계정과 앱 타깃에서 관리합니다. 라이브러리가 대신 설정할 수는 없습니다. 앱 설정을 마친 뒤 토큰을 발급합니다.

## 앱 검사 {#check-your-app}

`ios`나 `app.json`이 있는 폴더에서 실행하세요. 파일을 읽기만 합니다.

```sh
npx react-native-nitro-device-integrity check
```

| 규칙 | 문제 |
| --- | --- |
| `missing-app-attest-entitlement` | App Attest를 호출하지만 iOS 프로젝트에 entitlement가 없습니다. |
| `provider-not-prepared` | Standard 토큰을 요청하지만 `prepareStandardProvider()`를 호출하지 않습니다. |
| `verified-in-app` | 앱 코드가 Google이나 Apple의 검증 서버를 호출합니다. 이 호출은 서버에서만 해야 합니다. |
| `verifier-location-unknown` | 검증 서버를 호출하는 파일이 앱 코드인지 서버 코드인지 알 수 없습니다(`info`). |
| `app-attest-entitlement-unknown` | App Attest를 호출하지만 이 폴더에 iOS 프로젝트나 Expo 설정이 없습니다(`info`). |
| `nothing-to-verify` | 토큰, attestation, assertion을 한 번도 요청하지 않습니다. |

서버, Play Console, Apple Developer 포털의 상태는 볼 수 없습니다. 도구에서 쓰려면 `--json`을 붙이세요. 종료 코드는 오류가 있으면 1, 검사를 끝내지 못하면 2입니다. `build`, `dist`, 심볼릭 링크는 열지 않습니다.
