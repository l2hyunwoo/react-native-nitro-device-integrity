---
translationOf: api/errors.md
---

# 오류

오류 코드는 `error.code`로 읽습니다 _(v2.0.0-next.2부터)_. `error.message`는 `<코드>: <설명>` 형식이고, `error.cause`는 원래 네이티브 오류입니다.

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

이전 버전에는 `error.code`가 없고, 메시지의 코드 앞에 플랫폼별 문자열이 붙습니다. `error.message.includes('<코드>')`는 모든 버전에서 동작합니다.

| `error.code` | 의미 |
| --- | --- |
| `UNSUPPORTED_PLATFORM` | 다른 플랫폼 전용 메서드를 호출했거나 iOS 하드웨어가 지원하지 않음. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | 프로젝트 번호가 양의 부호 있는 64비트 정수 문자열이 아님. |
| `PROVIDER_NOT_PREPARED` | Standard 토큰 요청 전에 `prepareStandardProvider`를 호출해야 함. |
| `STANDARD_INTEGRITY_ERROR_<숫자 코드>` | Standard SDK 오류. Provider 무효화(`-19`)는 한 번 새로 준비하고 재시도하며, 다른 오류는 그대로 반환함. |
| `CLASSIC_INTEGRITY_ERROR_<숫자 코드>` | Classic SDK 오류. 자동 재시도하지 않음. |
| `INVALID_BASE64` | iOS `clientDataHash`가 올바른 base64가 아님. |
| `INVALID_INPUT` | 해독한 iOS 해시가 32바이트가 아니거나 Apple이 잘못된 입력으로 처리함. |
| `INVALID_KEY`, `SERVER_UNAVAILABLE`, `FEATURE_UNSUPPORTED`, `UNKNOWN_SYSTEM_FAILURE`, `UNKNOWN` | Apple DeviceCheck / App Attest 오류를 변환한 코드. |

인자 타입 오류처럼 위 코드가 없는 오류는 원본 그대로 전달하며 `error.code`가 없습니다.

SDK 숫자 코드를 `NETWORK_ERROR` 같은 이름으로 변환하지 않고 유지합니다. [Standard SDK 오류 코드](https://developer.android.com/google/play/integrity/reference/com/google/android/play/core/integrity/model/StandardIntegrityErrorCode)를 참고하세요. reject를 처리하고 이를 신뢰할 수 있는 판정으로 간주하지 마세요.
