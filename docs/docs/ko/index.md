---
translationOf: index.md
layout: home
title: React Native device attestation 라이브러리
home:
  title: "믿지 말고\n증명하세요. 🛡️"
  lead: React Native에서 Play Integrity, App Attest, DeviceCheck 토큰을 받습니다. 라이브러리는 기기에서 토큰을 발급하고, 검증은 서버가 합니다.
  install: |-
    npm install @nitro-device-integrity/react-native@next \
      react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 \
      nitro-core@1.0.0-nightly.145.g8bde43445887
  mascot: { width: 334, height: 900 }
  actions:
    - { text: 설치하기, link: /ko/guide/installation }
    - { text: 동작 방식 보기, link: /ko/guide/how-it-works }
  tasksTitle: 무엇을 하려고 하나요?
  tasks:
    - text: Android에서 요청 보호하기
      link: /ko/guide/play-integrity
      details: Play Integrity 토큰을 요청 해시에 묶습니다.
    - text: iOS에서 요청 보호하기
      link: /ko/guide/app-attest
      details: App Attest 키를 한 번 등록하고 요청마다 서명합니다.
    - text: 서버에서 토큰 검증하기
      link: /ko/guide/server-verification
      details: 요청 정보를 먼저 확인한 뒤 판정에 정책을 적용합니다.
    - text: Google과 Apple 계정 설정하기
      link: /ko/guide/platform-setup
      details: Google Cloud 프로젝트를 연결하고 App Attest 기능을 켭니다.
    - text: Expo 앱에 설치하기
      link: /ko/guide/expo-setup
      details: Config plugin이 App Attest entitlement를 추가합니다.
    - text: 호출 실패 처리하기
      link: /ko/api/errors
      details: error.code로 원인을 확인합니다.
---

<LibraryHome>

<div>

## 플랫폼마다 호출이 다릅니다

먼저 provider를 확인합니다. 토큰은 불투명한 값이므로 앱에서 판정을 읽을 수 없습니다.

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider(projectNumber);
  const token = await integrity.requestIntegrityToken(requestHash);
}
```

</div>

| 흐름 | 플랫폼 | 서버가 확인할 것 |
| --- | --- | --- |
| Play Integrity Standard | Android | 요청 해시와 판정 |
| Play Integrity Classic | Android | 발급한 nonce와 판정 |
| App Attest | iOS | 서명, challenge, 카운터 |
| DeviceCheck | iOS | Apple이 보관하는 기기별 2비트 상태 |

</LibraryHome>
