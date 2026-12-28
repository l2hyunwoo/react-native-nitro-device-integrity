---
description: "기기 증명으로 요청을 보호할 때 앱, 서버, Google, Apple이 각각 하는 일을 설명합니다."
translationOf: guide/how-it-works.md
---

# Attestation 동작 방식

앱은 기기에서 Google이나 Apple에 토큰을 요청합니다. 서버는 그 토큰을 검증한 뒤 요청을 받을지 결정합니다. 이 라이브러리는 첫 단계를 맡습니다.

- **Android** → [Play Integrity API](https://developer.android.com/google/play/integrity)
- **iOS** → [App Attest(`DCAppAttestService`)](https://developer.apple.com/documentation/devicecheck/dcappattestservice) + [DeviceCheck(`DCDevice`)](https://developer.apple.com/documentation/devicecheck/dcdevice)

## 토큰 발급과 검증은 누가 담당하나요? {#the-responsibility-boundary}

> [!WARNING]
> **라이브러리는 토큰만 발급합니다. 검증은 서버에서 해야 합니다**
>
> 토큰·attestation·assertion 발급 메서드는 **불투명한 값**을 반환합니다. 이 값만으로 기기가 안전한지 판단할 수는 없습니다. 결과를 백엔드로 보내 검증하고 보호할 작업을 허용할지 결정하세요.

| 작업 | 담당 |
| --- | --- |
| 기기에서 토큰 / attestation / assertion 발급 | **라이브러리** |
| `clientDataHash`(SHA-256) 계산과 클라이언트 데이터 구성 | 앱 |
| 토큰을 백엔드로 전송 | 앱 |
| 복호화 / 서명 검증 / 판정 해석 | **서버** |
| App Attest `keyId` 저장 | 앱(라이브러리는 `keyId`를 저장하지 않음) |
| Google Cloud / Apple 콘솔 설정 | 개발자 |

## 요청을 보호하는 순서 {#the-flow-of-a-protected-request}

1. API에 따라 앱이 서버에서 일회용 challenge를 받거나 요청을 해시합니다.
2. 앱이 이 라이브러리를 호출해 불투명한 토큰을 받습니다.
3. 앱이 토큰과 요청을 서버로 보냅니다.
4. 서버가 토큰을 검증하고 접근 정책을 적용합니다.

코드는 [Android](/ko/guide/play-integrity), [iOS](/ko/guide/app-attest), [서버 검증](/ko/guide/server-verification) 문서에 있습니다.

## Attestation과 로컬 탐지 {#attestation-or-local-detection}

> [!TIP]
> **Device attestation과 로컬 탐지**
>
> 이 API는 핵심 [기기 무결성 API](https://l2hyunwoo.github.io/react-native-nitro-device-info/ko/api/device-integrity)를 **보완**합니다.
>
> - **로컬 탐지**([`isDeviceCompromised()`](https://l2hyunwoo.github.io/react-native-nitro-device-info/ko/api/device-integrity)): 빠르고 오프라인에서 동작하지만 쉽게 우회할 수 있습니다. 첫 단계 사전 필터로 사용합니다.
> - **device attestation**(이 라이브러리): 플랫폼이 발급한 결과를 **서버에서 검증**합니다.
>
> 서버에서 검증한 attestation과 서비스의 다른 위험 신호를 함께 사용해 접근 정책을 적용하세요.

## 제한 사항 {#limitations}

> [!WARNING]
> **Device attestation의 범위와 한계**
>
>
> - **App Attest는 탈옥 탐지기가 아닙니다.** 실제 Apple 하드웨어에서 변조하지 않은 정식 앱이 실행 중임을 증명합니다. 긍정적인 신호로 사용하세요.
> - **지원 여부와 판정은 다릅니다.** iOS 시뮬레이터에서 `isSupported`는 `false`입니다. Android의 Google Play Services 사용 가능 여부는 토큰 발급 성공이나 특정 무결성 판정을 보장하지 않습니다. 서버에서 [Play Integrity 판정](https://developer.android.com/google/play/integrity/verdicts)을 확인하세요.
> - **우회 방법이 존재합니다**(PlayIntegrityFix 등). device attestation은 더 넓은 부정 사용 방지 전략의 한 신호이며 절대적인 보장이 아닙니다.
> - **네트워크와 콘솔 설정이 필요합니다.** 없으면 토큰 발급 요청이 reject됩니다. reject를 처리하고 기기가 안전하다고 간주하지 마세요.
> - **App Attest 호출 제한**: Apple은 `attestKey` 호출 빈도를 제한합니다. 앱에서 빈도를 제어하세요. App Attest 호출에는 라이브러리가 자동 재시도나 타이머를 추가하지 않습니다.
