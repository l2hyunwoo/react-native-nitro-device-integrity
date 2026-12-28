---
description: "react-native-nitro-device-integrity의 오류 코드와, 실패마다 다시 시도할지, 사용자에게 알릴지, 설정을 고칠지, 멈출지 정하는 방법입니다."
translationOf: api/errors.md
---

# 오류

## 실패한 뒤 할 일 {#what-to-do}

메서드가 reject하는 모든 오류에는 아래 속성이 있습니다 _(v0.3.0부터)_. `isIntegrityError(error)`로 확인하면 타입이 적용됩니다.

| 속성 | 값 |
| --- | --- |
| `action` | 다음에 할 일. 아래 표를 보세요. |
| `reason` | `NETWORK_ERROR` 같은 원인 이름. 플랫폼이 알려 주지 않으면 `UNKNOWN`. |
| `hint` | 개발자를 위한 설명. 사용자에게 보여 주지 마세요. |
| `retryDelaysMs` | `retry`일 때만 있음. 재시도마다 기다릴 시간(밀리초). |

| `error.action` | 앱이 할 일 |
| --- | --- |
| `retry` | 기다린 뒤 같은 인자로 다시 호출합니다. `retryDelaysMs`의 값을 다 쓰면 멈춥니다. |
| `prepare-provider` | `prepareStandardProvider()`를 호출한 뒤 다시 요청합니다. 한 번만 합니다. |
| `new-key` | 저장한 `keyId`를 지우고 새 키를 만들어 증명합니다. 한 번만 합니다. 새 키도 실패하면 멈춥니다. |
| `ask-user` | 무엇을 고쳐야 하는지 사용자에게 알리고, 사용자가 원할 때 다시 시도합니다. |
| `fix-integration` | 코드나 설정을 고칩니다. 지금 빌드는 계속 실패합니다. |
| `stop` | 재시도하지 않습니다. 토큰 없이 요청을 보내고 서버가 판단하게 합니다. |
| `unknown` | 플랫폼이 원인이나 해결 방법을 알려 주지 않았습니다. `code`와 `message`를 기록하고 `stop`처럼 처리합니다. |

```typescript
import { isIntegrityError } from 'react-native-nitro-device-integrity';

async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!isIntegrityError(error) || error.action !== 'retry') throw error;
      const delay = error.retryDelaysMs[attempt];
      if (delay === undefined) throw error; // no retries left
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

try {
  const token = await withRetry(() => integrity.requestIntegrityToken(requestHash));
  await sendToServer({ token });
} catch (error) {
  if (!isIntegrityError(error)) throw error;
  console.warn(error.reason, error.hint); // for developers
  if (error.action === 'ask-user') showHelp(error.reason);
  else await sendToServer({ token: null }); // the server decides
}
```

`sendToServer`와 `showHelp`는 앱에서 구현하는 함수입니다. 토큰이 없는 요청은 검사에 실패한 요청입니다. 거절할지는 서버가 정합니다.

만료된 Standard provider를 한 번 새로 준비하는 것 말고는 라이브러리가 대신 재시도하지 않습니다. 네이티브 호출은 실패하기까지 1분이 걸릴 수 있으므로, 사용자가 기다리는 화면이라면 제한 시간을 따로 두세요.

## 실패별 할 일 {#actions}

### Play Integrity {#play-integrity}

번호는 `STANDARD_INTEGRITY_ERROR_<번호>`나 `CLASSIC_INTEGRITY_ERROR_<번호>`의 끝부분입니다.

| 번호 | `reason` | `action` | 원인이나 해결 방법 |
| --- | --- | --- | --- |
| `-1` | `API_NOT_AVAILABLE` | `unknown` | Play Console에서 API를 켜지 않았거나 Play 스토어 앱이 오래됨. Google은 둘 중 무엇인지 알려 주지 않음. |
| `-2`, `-6` | `PLAY_STORE_NOT_FOUND`, `PLAY_SERVICES_NOT_FOUND` | `ask-user` | Play 스토어나 Google Play 서비스를 설치하거나 켬. |
| `-3` | `NETWORK_ERROR` | `retry` | Google Play에 연결하지 못함. |
| `-4` (Classic) | `PLAY_STORE_ACCOUNT_NOT_FOUND` | `ask-user` | Play 스토어를 업데이트하고 로그인함. |
| `-5`, `-7` | `APP_NOT_INSTALLED`, `APP_UID_MISMATCH` | `stop` | 공격일 수 있음. |
| `-8` | `TOO_MANY_REQUESTS` | `retry` | 요청이 너무 많거나 하루 한도를 다 씀. |
| `-9`, `-14`, `-15` | `CANNOT_BIND_TO_SERVICE`, `PLAY_STORE_VERSION_OUTDATED`, `PLAY_SERVICES_VERSION_OUTDATED` | `ask-user` | Play 스토어나 Google Play 서비스를 업데이트함. |
| `-10`, `-11`, `-13` (Classic) | `NONCE_TOO_SHORT`, `NONCE_TOO_LONG`, `NONCE_IS_NOT_BASE64` | `fix-integration` | 16~500바이트의 URL-safe base64 nonce를 사용함. |
| `-12`, `-100` | `GOOGLE_SERVER_UNAVAILABLE`, `INTERNAL_ERROR` | `retry` | Google 서버나 Google Play의 문제. |
| `-16` | `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | Cloud 프로젝트 번호가 틀림. |
| `-17` (Standard) | `REQUEST_HASH_TOO_LONG` | `fix-integration` | 500바이트보다 짧은 해시를 사용함. |
| `-17` (Classic), `-18` (Standard) | `CLIENT_TRANSIENT_ERROR` | `retry` | 기기의 일시적인 문제. |
| `-19` (Standard) | `INTEGRITY_TOKEN_PROVIDER_INVALID` | `prepare-provider` | provider가 만료됐고 자동으로 한 번 새로 준비해도 해결되지 않음. |

출처: Google [오류 코드](https://developer.android.com/google/play/integrity/error-codes). Google은 5초, 10초, 20초를 기다리라고 권합니다.

### App Attest와 DeviceCheck {#app-attest-and-devicecheck}

| 메서드 | `reason` | `action` | 설명 |
| --- | --- | --- | --- |
| 모든 메서드 | `FEATURE_UNSUPPORTED` | `stop` | 기기가 지원하지 않음. |
| `attestKey` | `SERVER_UNAVAILABLE` | `retry` | 같은 키와 해시를 사용함. 재시도가 모두 실패해도 키는 보관함. |
| `attestKey` | 그 밖의 모든 값 | `new-key` | Apple은 키를 버리라고 안내함. |
| `generateAssertion` | `INVALID_KEY` | `new-key` | 키가 없거나 증명된 적이 없음. 예: 앱을 다시 설치함. |
| `generateAssertion` | `INVALID_INPUT` | `fix-integration` | Apple이 인자 형식을 거절함. |
| 모든 메서드 | 그 밖의 모든 값 | `unknown` | Apple이 원인을 알려 주지 않음. |

출처: Apple [`attestKey`](https://developer.apple.com/documentation/devicecheck/dcappattestservice/attestkey(_:clientdatahash:completionhandler:)), [`DCError`](https://developer.apple.com/documentation/devicecheck/dcerror-swift.struct). Apple은 나중에 다시 하라고만 하고 시간은 정하지 않습니다. 이 라이브러리는 Google과 같은 간격을 씁니다.

### 라이브러리가 직접 하는 검사 {#checks-in-this-library}

| `reason` | `action` | 해결 방법 |
| --- | --- | --- |
| `UNSUPPORTED_PLATFORM` | `stop` | 먼저 `providerType`을 확인함. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | 양수를 문자열로 전달함. |
| `PROVIDER_NOT_PREPARED` | `prepare-provider` | provider를 먼저 준비함. |
| `INVALID_BASE64`, `INVALID_INPUT` | `fix-integration` | `clientDataHash`는 32바이트의 base64여야 함. |

서버에서만 알 수 있는 실패는 [서버에서 검증하기](/ko/guide/server-verification#failures)를 참고하세요.

## 오류 코드 {#error-codes}

오류 코드는 `error.code`로 읽습니다 _(v0.2.0부터)_. `error.message`는 `<코드>: <설명>` 형식이고, `error.cause`는 원래 네이티브 오류입니다.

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

인자 타입 오류처럼 위 코드가 없는 오류는 원래 메시지로 전달하며 `error.code`가 없습니다.

`error.code`에는 SDK 숫자 코드가 그대로 있고, `NETWORK_ERROR` 같은 이름은 `error.reason`에 있습니다. [Standard SDK 오류 코드](https://developer.android.com/google/play/integrity/reference/com/google/android/play/core/integrity/model/StandardIntegrityErrorCode)를 참고하세요. reject를 처리하고 이를 신뢰할 수 있는 판정으로 간주하지 마세요.
