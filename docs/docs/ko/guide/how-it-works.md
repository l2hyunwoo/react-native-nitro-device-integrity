---
description: "기기 증명으로 요청을 보호할 때 앱, 서버, Google, Apple이 각각 하는 일을 설명합니다."
translationOf: guide/how-it-works.md
---

# Attestation 동작 방식

기기 증명(attestation)을 쓰면 서버로 온 요청이 진짜 기기에서 실행한 진짜 앱에서 왔는지 확인할 수 있습니다. 앱이 Google이나 Apple에 토큰을 요청하고, 서버는 그 토큰을 검증한 뒤에 요청을 받습니다. 이 라이브러리는 기기에서 토큰을 받는 첫 단계를 맡습니다.

- **Android**에서는 [Play Integrity API](https://developer.android.com/google/play/integrity)를 씁니다.
- **iOS**에서는 [App Attest(`DCAppAttestService`)](https://developer.apple.com/documentation/devicecheck/dcappattestservice)와 [DeviceCheck(`DCDevice`)](https://developer.apple.com/documentation/devicecheck/dcdevice)를 씁니다.

## 라이브러리가 하는 일과 직접 할 일 {#the-responsibility-boundary}

> [!WARNING]
> **이 라이브러리는 토큰을 받기만 하고 검증하지 않습니다**
>
> 앱은 토큰의 내용을 읽을 수 없고, 토큰을 받았다고 해서 기기가 안전한 것도 아닙니다. 받은 값을 서버로 보내 검증한 뒤에 보호할 작업을 허용하세요.

| 작업 | 담당 |
| --- | --- |
| 기기에서 토큰, attestation, assertion 받기 | **라이브러리** |
| 요청 데이터를 만들고 SHA-256으로 해시하기 | 앱 |
| 받은 값을 서버로 보내기 | 앱 |
| 토큰 해독, 서명 검증, 판정 확인 | **서버** |
| App Attest `keyId` 저장 | 앱(라이브러리는 저장하지 않음) |
| Google과 Apple 계정 설정 | 개발자 |

attestation은 키가 진짜 앱의 것이라고 Apple이 증명한 값이고, assertion은 앱이 그 키로 요청 하나에 서명한 값입니다. 판정(verdict)은 앱과 기기를 확인한 Google의 답입니다.

## 요청을 보호하는 순서 {#the-flow-of-a-protected-request}

1. 앱이 서버에서 일회용 값(challenge)을 받거나 요청을 해시합니다. Play Integrity와 App Attest는 하나만 하거나 둘 다 하고, DeviceCheck에는 둘 다 필요 없습니다.
2. 앱이 이 라이브러리를 호출해서 서버만 확인할 수 있는 값을 받습니다.
3. 앱이 그 값과 요청을 서버로 보냅니다.
4. 서버가 값을 검증하고 요청을 받을지 정합니다.

코드는 [Android](/ko/guide/play-integrity), [iOS](/ko/guide/app-attest), [서버 검증](/ko/guide/server-verification) 문서에 있습니다.

## Attestation과 로컬 탐지 {#attestation-or-local-detection}

로컬 탐지는 앱 안에서 기기를 검사하는 방법입니다. 별도 라이브러리인 Nitro Device Info의 [`isDeviceCompromised()`](https://l2hyunwoo.github.io/react-native-nitro-device-info/ko/api/device-integrity)가 이 일을 합니다. 두 방법은 함께 쓸 수 있습니다.

- **로컬 탐지**는 결과가 바로 나오고 오프라인에서도 동작하지만 쉽게 우회할 수 있습니다. 첫 단계에서 거르는 용도로만 쓰세요.
- **Attestation**(이 라이브러리)은 Google이나 Apple이 준 결과를 **서버에서 검증**합니다.

요청을 받을지는 서버에서 정하세요. 검증한 결과를 서비스의 다른 위험 신호와 함께 보고 판단하면 됩니다.

## 제한 사항 {#limitations}

> [!WARNING]
> **Attestation으로 할 수 없는 것**
>
> - **App Attest는 탈옥을 탐지하지 않습니다.** 변조하지 않은 정식 앱이 실제 Apple 하드웨어에서 실행 중이라는 것을 증명합니다. *긍정적인* 신호로 쓰세요.
> - **지원하는 기기가 곧 믿을 수 있는 기기는 아닙니다.** Android의 `isSupported`는 Google Play 서비스를 쓸 수 있다는 것만 알려 줍니다. `true`여도 토큰을 받지 못하거나 나쁜 판정이 나올 수 있으니 서버에서 [Play Integrity 판정](https://developer.android.com/google/play/integrity/verdicts)을 확인하세요. iOS 시뮬레이터에서는 항상 `false`입니다.
> - **우회 방법이 있습니다.** PlayIntegrityFix가 그 예입니다. Attestation은 부정 사용을 막는 여러 신호 가운데 하나이며 절대적인 보장이 아닙니다.
> - **네트워크에 연결되어 있고 계정 설정이 끝나 있어야 합니다.** 둘 중 하나라도 없으면 토큰을 받지 못하고 오류가 납니다. 이때 기기가 안전하다고 보고 넘어가지 말고 오류를 처리하세요.
> - **Apple은 앱이 `attestKey`를 호출하는 빈도를 제한합니다.** 호출 횟수는 앱에서 조절하세요. App Attest 호출에서는 라이브러리가 대신 재시도하거나 기다리지 않습니다.
