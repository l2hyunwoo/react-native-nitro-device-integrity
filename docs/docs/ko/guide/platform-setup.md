---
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
