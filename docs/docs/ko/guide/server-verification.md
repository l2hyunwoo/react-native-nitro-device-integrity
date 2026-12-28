---
description: "요청을 받아들이기 전에 백엔드에서 Play Integrity 토큰과 App Attest 서명을 검증합니다."
translationOf: guide/server-verification.md
---

# 서버에서 검증하기

이 라이브러리는 토큰 발급까지만 담당합니다. 백엔드에서 검증하세요.

[`example-server`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main/example-server)는 이 페이지의 Play Integrity와 App Attest 검증을 모두 구현한 예제입니다. 테스트에 실제 Apple attestation을 쓰지만, Google 서버나 실제 기기로는 아직 확인하지 않았습니다.

## Play Integrity(Android) {#play-integrity-android}

서버로 토큰을 보낸 뒤 Google의 decode 엔드포인트를 호출하세요(권장).

```http
POST https://playintegrity.googleapis.com/v1/{packageName}:decodeIntegrityToken
```

판정을 확인하기 전에 `requestDetails`를 검증하세요. `requestPackageName`이 예상한 앱과 일치하고 `timestampMillis`가 허용한 유효 기간 안에 있어야 합니다. Standard는 보호할 요청으로 계산한 `requestHash`와, Classic은 서버가 발급한 미사용 `nonce`와 일치하는지 확인하세요. 불일치하거나 만료된 요청은 백엔드에서 거부합니다.

그다음 응답의 판정 값에 서비스 정책을 적용하세요.

- `deviceIntegrity.deviceRecognitionVerdict`에 `MEETS_DEVICE_INTEGRITY` 포함 여부
- `appIntegrity.appRecognitionVerdict === 'PLAY_RECOGNIZED'`
- `deviceRecognitionVerdict`가 비어 있거나 없으면 판정 기준을 충족하지 못한 것입니다. API hooking, 시스템 침해, Google의 검사를 통과하지 못한 에뮬레이터 등이 원인일 수 있습니다.

[Play Integrity 판정](https://developer.android.com/google/play/integrity/verdicts)을 참고하세요.

## App Attest(iOS) {#app-attest-ios}

1. 키마다 한 번 Apple App Attest Root CA를 기준으로 **attestation**을 검증하세요(인증서 체인, nonce, app-ID 해시, counter = 0). 공개 키와 카운터를 저장하세요.
2. 각 **assertion**을 받으면 client data를 그대로 해시해 저장한 공개 키로 서명을 검증하세요. client data의 challenge가 서버에서 발급한 미사용 값과 일치하는지, 카운터가 이전 값보다 커졌는지 확인하세요.

[서버에 연결하는 앱 검증](https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server)을 참고하세요.

## 앱에 할 일 알려 주기 {#failures}

거절한 토큰과 challenge는 다시 쓸 수 없으므로 서버는 `retry`로 답하지 않습니다. 예제 서버는 `new-request`로 답합니다. 잠시 기다린 뒤 새 challenge와 새 토큰으로 요청을 다시 보내라는 뜻입니다. 나머지 값은 앱의 [`error.action`](/ko/api/errors#what-to-do)과 같습니다.

정확한 원인은 서버 로그에만 남기세요. 사용자보다 공격자에게 더 도움이 되는 정보입니다.

| 서버에서 난 실패 | 할 일 | 설명 |
| --- | --- | --- |
| 요청에 토큰이 없음 | `stop` | 검사 실패로 처리합니다. 지원하지 않는 기기를 받을지는 서비스가 정합니다. |
| 요청의 challenge를 모르거나, 이미 썼거나, 오래됨. 또는 토큰이 오래됨 | `new-request` |  |
| Google이나 Apple이 429 또는 5xx로 응답함 | `new-request` | 같은 토큰을 다시 쓸 수 있으면 서버에서 먼저 재시도합니다. |
| Google이 401이나 403으로 응답함 | `fix-integration` | 서비스 계정과 API 설정을 확인합니다. |
| 패키지 이름, `requestHash`, `nonce`가 다름 | `stop` | 토큰을 바꿔치기했을 수 있습니다. |
| `MEETS_DEVICE_INTEGRITY`가 없음 | `ask-user` | [기기 확인 방법](https://support.google.com/googleplay/answer/7165974)을 안내하고, 통과할 때까지 요청을 거절합니다. |
| `UNRECOGNIZED_VERSION` 또는 `UNLICENSED` | `ask-user` | Google Play에서 앱을 설치하도록 안내합니다. |
| 그 밖의 `UNEVALUATED` 판정 | `unknown` | Google이 원인을 알려 주지 않습니다. |
| 새 키의 challenge를 모르거나, 이미 썼거나, 오래됨 | `new-key` | 이 challenge는 하루처럼 길게 보관하세요. Apple에 연결하지 못한 앱은 같은 challenge로 다시 시도합니다. |
| attestation이 올바르지 않거나 등록되지 않은 키 ID | `new-key` |  |
| 다른 App Attest 환경의 키 | `fix-integration` | 개발 빌드와 스토어 빌드는 서로 다른 키를 씁니다. |
| 카운터가 커지지 않음 | `new-request` | 재전송이거나 요청 순서가 바뀐 경우입니다. |
| assertion의 서명이나 앱 ID가 다름 | `unknown` | 거절하고 기록합니다. |
| DeviceCheck가 400 `Bad Device Token`으로 응답함 | `new-request` |  |
| DeviceCheck가 401, 403, 405나 다른 400으로 응답함 | `fix-integration` | 서버의 키와 요청 형식을 확인합니다. |
