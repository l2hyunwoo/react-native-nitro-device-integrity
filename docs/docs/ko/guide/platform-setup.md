---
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
