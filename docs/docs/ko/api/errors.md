---
translationOf: api/errors.md
---

# 오류

호출이 실패하면 `error.code`에서 원인을 확인하세요 _(v2.0.0-next.2부터)_. `error.message`는 `<코드>: <설명>` 형식이고, `error.cause`는 원래 네이티브 오류입니다. 호출이 실패한 기기는 믿지 마세요.

```typescript
try {
  await integrity.prepareStandardProvider(cloudProjectNumber);
} catch (error) {
  const { code } = error as { code?: string };
  if (code === 'CLOUD_PROJECT_NUMBER_IS_INVALID') {
    // 프로젝트 번호를 고칩니다.
  } else if (code?.startsWith('STANDARD_INTEGRITY_ERROR_')) {
    const sdkCode = Number(code.slice('STANDARD_INTEGRITY_ERROR_'.length)); // -3
  }
}
```

## 오류 코드 {#error-codes}

| `error.code` | 의미 | 할 일 |
| --- | --- | --- |
| `UNSUPPORTED_PLATFORM` | 다른 플랫폼 전용 메서드이거나, 이 iOS 기기가 지원하지 않습니다. | 메서드를 호출하기 전에 `providerType`을 확인하세요. `getDeviceCheckToken()`은 `providerType`과 관계없으므로 iOS에서 바로 호출하고 오류를 처리하세요. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | 프로젝트 번호가 양의 정수가 아니거나 64비트에 담기에 너무 큽니다. | Google Cloud 프로젝트의 ID가 아니라 번호를 넘기세요. |
| `PROVIDER_NOT_PREPARED` | 이 객체에 준비된 Standard 토큰 provider가 없습니다. | 같은 객체에서 `prepareStandardProvider()`를 먼저 호출하세요. |
| `STANDARD_INTEGRITY_ERROR_<숫자 코드>` | Google의 Standard SDK에서 실패했습니다. 토큰 provider가 만료된 경우(`-19`)라면 라이브러리가 이미 다시 준비하고 한 번 재시도한 뒤입니다. 다른 오류는 재시도하지 않습니다. | [Google의 코드](#google-codes)를 확인하세요. |
| `CLASSIC_INTEGRITY_ERROR_<숫자 코드>` | Google의 Classic SDK에서 실패했습니다. 라이브러리는 재시도하지 않습니다. | [Google의 코드](#google-codes)를 확인하세요. |
| `INVALID_BASE64` | iOS에서 `clientDataHash`가 올바른 base64가 아닙니다. | SHA-256 해시를 표준 base64로 바꿔 넘기세요. |
| `INVALID_INPUT` | iOS에서 해시가 32바이트가 아니거나 Apple이 입력을 거절했습니다. | 16진수 문자열이 아니라 해시 값 자체를 base64로 바꿔 넘기세요. |
| `INVALID_KEY` | App Attest 키가 없거나, 증명받지 않았거나, 이미 증명받은 키입니다. | 새 키를 만들어 증명받으세요. |
| `SERVER_UNAVAILABLE` | `attestKey`가 Apple에 연결하지 못했습니다. | 나중에 같은 `keyId`와 해시로 다시 시도하세요. |
| `FEATURE_UNSUPPORTED` | 기기가 이 서비스를 지원하지 않습니다. | 다시 시도하지 마세요. |
| `UNKNOWN_SYSTEM_FAILURE`, `UNKNOWN` | Apple이 원인을 알려 주지 않았습니다. | `attestKey`가 실패했다면 그 키를 버리고 새 키를 만들어 다시 시도하세요. |

인자 타입이 틀렸을 때처럼 그 밖의 오류는 원본 그대로 전달하며 `error.code`가 없습니다.

## Google의 코드 {#google-codes}

끝의 숫자는 `NETWORK_ERROR` 같은 이름이 아니라 Google SDK가 준 코드 그대로입니다. Google은 다음 코드가 나오면 간격을 점점 늘려 가며 다시 시도하라고 안내합니다.

| 숫자 | Google에서 쓰는 이름 |
| --- | --- |
| `-3` | `NETWORK_ERROR` |
| `-8` | `TOO_MANY_REQUESTS` |
| `-12` | `GOOGLE_SERVER_UNAVAILABLE` |
| `-17`(Classic), `-18`(Standard) | `CLIENT_TRANSIENT_ERROR` |
| `-100` | `INTERNAL_ERROR` |

라이브러리가 재시도한 뒤에도 `-19`(`INTEGRITY_TOKEN_PROVIDER_INVALID`)가 나오면 `prepareStandardProvider()`를 다시 호출하고 토큰을 새로 요청하세요.

다른 코드는 개발자나 사용자가 원인을 고치기 전에는 다시 시도해도 소용없습니다. Google의 [코드와 해결 방법 목록](https://developer.android.com/google/play/integrity/error-codes)을 참고하세요.

## 이전 버전 {#earlier-versions}

2.0.0-next.2 이전의 사전 배포 버전에는 `error.code`가 없고, 메시지의 코드 앞에 플랫폼별 문자열이 붙습니다. `error.message.includes('<코드>')`는 모든 버전에서 동작합니다.
