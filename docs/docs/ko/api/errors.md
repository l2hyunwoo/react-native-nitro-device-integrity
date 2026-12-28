---
description: "@nitro-device-integrity/react-native의 오류 코드와, 실패마다 다시 시도할지, 사용자에게 알릴지, 설정을 고칠지, 멈출지 정하는 방법입니다."
translationOf: api/errors.md
---

# 오류

호출이 실패한 기기는 믿지 마세요. 다음에 할 일은 `error.action`에서, 실패한 원인은 `error.code`에서 확인합니다.

## 실패한 뒤 할 일 {#what-to-do}

메서드가 실패하면 모든 오류에 다음 속성이 있습니다 _(v2.0.0-next.4부터)_. TypeScript가 이 속성을 알 수 있게 먼저 `isIntegrityError(error)`로 확인하세요.

| 속성 | 값 |
| --- | --- |
| `action` | 다음에 할 일입니다. 아래 표에서 확인하세요. |
| `reason` | `NETWORK_ERROR` 같은 원인 이름입니다. 플랫폼이 알려 주지 않으면 `UNKNOWN`입니다. |
| `hint` | 개발자가 읽을 설명입니다. 사용자에게 보여 주지 마세요. |
| `retryDelaysMs` | `retry`일 때만 있습니다. 재시도하기 전에 기다릴 시간을 밀리초로 담습니다. |

| `error.action` | 앱이 할 일 |
| --- | --- |
| `retry` | 기다린 뒤 같은 인자로 다시 호출합니다. `retryDelaysMs`의 값을 다 쓰면 멈춥니다. |
| `prepare-provider` | 같은 객체에서 `prepareStandardProvider()`를 호출한 뒤 토큰을 새로 요청합니다. 한 번만 합니다. |
| `new-key` | 저장한 `keyId`를 지우고 새 키를 만들어 증명받습니다. 한 번만 합니다. 새 키도 실패하면 멈춥니다. |
| `ask-user` | 무엇을 고쳐야 하는지 사용자에게 알리고, 사용자가 원할 때 다시 시도합니다. |
| `fix-integration` | 코드나 설정을 고칩니다. 고치기 전까지 지금 빌드는 계속 실패합니다. |
| `stop` | 재시도하지 않습니다. 토큰 없이 요청을 보내고 서버가 판단하게 합니다. |
| `unknown` | 플랫폼이 원인도 해결 방법도 알려 주지 않았습니다. `code`와 `message`를 기록하고 `stop`처럼 처리합니다. |

```typescript
import { isIntegrityError } from '@nitro-device-integrity/react-native';

async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!isIntegrityError(error) || error.action !== 'retry') throw error;
      const delay = error.retryDelaysMs[attempt];
      if (delay === undefined) throw error; // 더 재시도하지 않음
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

try {
  const token = await withRetry(() => integrity.requestIntegrityToken(requestHash));
  await sendToServer({ token });
} catch (error) {
  if (!isIntegrityError(error)) throw error;
  console.warn(error.reason, error.hint); // 개발자용
  if (error.action === 'ask-user') showHelp(error.reason);
  else await sendToServer({ token: null }); // 판단은 서버가 합니다
}
```

`integrity`는 `createDeviceIntegrity()`로 만든 객체이고, `sendToServer`와 `showHelp`는 직접 만드는 함수입니다. 토큰이 없는 요청은 검사에 실패한 요청이며, 거절할지는 서버가 정합니다.

라이브러리는 대신 재시도하지 않습니다. Standard 토큰 provider가 만료됐을 때 한 번 다시 준비하는 것만 예외입니다. 호출이 실패하기까지 1분이 걸릴 수 있으니, 사용자가 기다리는 화면이라면 제한 시간을 따로 두세요.

## 실패별 할 일 {#actions}

### Play Integrity {#google-codes}

번호는 `STANDARD_INTEGRITY_ERROR_<번호>`나 `CLASSIC_INTEGRITY_ERROR_<번호>`의 끝부분입니다.

| 번호 | `reason` | `action` | 원인이나 해결 방법 |
| --- | --- | --- | --- |
| `-1` | `API_NOT_AVAILABLE` | `unknown` | Play Console에서 API를 켜지 않았거나 Play 스토어 앱이 오래됐습니다. Google은 둘 중 무엇인지 알려 주지 않습니다. |
| `-2`, `-6` | `PLAY_STORE_NOT_FOUND`, `PLAY_SERVICES_NOT_FOUND` | `ask-user` | 사용자가 Play 스토어 앱이나 Google Play 서비스를 설치하거나 켜야 합니다. `-6`은 업데이트로 해결되기도 합니다. |
| `-3` | `NETWORK_ERROR` | `retry` | 기기가 Google Play에 연결하지 못했습니다. |
| `-4`(Classic) | `PLAY_STORE_ACCOUNT_NOT_FOUND` | `ask-user` | 사용자가 Play 스토어 앱을 업데이트하고 로그인해야 합니다. |
| `-5`, `-7` | `APP_NOT_INSTALLED`, `APP_UID_MISMATCH` | `stop` | 공격일 수 있습니다. |
| `-8` | `TOO_MANY_REQUESTS` | `retry` | 요청을 너무 많이 보냈거나 [하루 한도](/ko/guide/play-integrity#limits)를 다 썼습니다. |
| `-9`, `-14`, `-15` | `CANNOT_BIND_TO_SERVICE`, `PLAY_STORE_VERSION_OUTDATED`, `PLAY_SERVICES_VERSION_OUTDATED` | `ask-user` | 사용자가 Play 스토어 앱이나 Google Play 서비스를 업데이트해야 합니다. |
| `-10`, `-11`, `-13`(Classic) | `NONCE_TOO_SHORT`, `NONCE_TOO_LONG`, `NONCE_IS_NOT_BASE64` | `fix-integration` | [`requestClassicIntegrityToken()`](/ko/api/play-integrity#requestclassicintegritytoken)의 설명대로 nonce를 만드세요. |
| `-12`, `-100` | `GOOGLE_SERVER_UNAVAILABLE`, `INTERNAL_ERROR` | `retry` | Google 서버나 Google Play에 문제가 있습니다. |
| `-16` | `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | Cloud 프로젝트 번호가 틀렸습니다. |
| `-17`(Standard) | `REQUEST_HASH_TOO_LONG` | `fix-integration` | 500바이트보다 짧은 해시를 쓰세요. |
| `-17`(Classic), `-18`(Standard) | `CLIENT_TRANSIENT_ERROR` | `retry` | 기기에 일시적인 문제가 있습니다. |
| `-19`(Standard) | `INTEGRITY_TOKEN_PROVIDER_INVALID` | `prepare-provider` | 토큰 provider가 만료됐고, 라이브러리가 한 번 재시도해도 해결되지 않았습니다. |

원인은 Google의 [코드와 해결 방법 목록](https://developer.android.com/google/play/integrity/error-codes)을 따랐습니다. `retryDelaysMs`에는 Google이 권하는 간격인 5초, 10초, 20초가 들어 있습니다.

### App Attest와 DeviceCheck {#app-attest-and-devicecheck}

| 메서드 | `reason` | `action` | 원인이나 해결 방법 |
| --- | --- | --- | --- |
| 모든 메서드 | `FEATURE_UNSUPPORTED` | `stop` | 기기가 이 서비스를 지원하지 않습니다. |
| `attestKey` | `SERVER_UNAVAILABLE` | `retry` | 기기가 Apple에 연결하지 못했습니다. 같은 `keyId`와 해시를 쓰세요. 재시도가 모두 실패해도 키는 보관하세요. |
| `attestKey` | 그 밖의 모든 값 | `new-key` | Apple은 키를 버리라고 안내합니다. |
| `generateAssertion` | `INVALID_KEY` | `new-key` | 앱을 다시 설치한 경우처럼 키가 없거나, 증명받은 적이 없는 키입니다. |
| `generateAssertion` | `INVALID_INPUT` | `fix-integration` | Apple이 인자의 형식을 거절했습니다. |
| 모든 메서드 | 그 밖의 모든 값 | `unknown` | Apple이 원인을 알려 주지 않았습니다. |

원인은 Apple의 [`attestKey`](https://developer.apple.com/documentation/devicecheck/dcappattestservice/attestkey(_:clientdatahash:completionhandler:))와 [`DCError`](https://developer.apple.com/documentation/devicecheck/dcerror-swift.struct) 문서를 따랐습니다. Apple은 재시도하기 전에 얼마나 기다릴지 정해 두지 않아서, 라이브러리는 Google과 같은 간격을 씁니다.

### 라이브러리가 직접 하는 검사 {#checks-in-this-library}

Google이나 Apple을 호출하기 전에 라이브러리가 직접 확인합니다.

| `reason` | `action` | 해결 방법 |
| --- | --- | --- |
| `UNSUPPORTED_PLATFORM` | `stop` | 메서드를 호출하기 전에 `providerType`을 확인하세요. `getDeviceCheckToken()`은 `providerType`과 관계없으므로 iOS에서 바로 호출하고 오류를 처리하세요. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | `fix-integration` | Google Cloud 프로젝트의 ID가 아니라 번호를 문자열로 넘기세요. |
| `PROVIDER_NOT_PREPARED` | `prepare-provider` | 같은 객체에서 `prepareStandardProvider()`를 먼저 호출하세요. |
| `INVALID_BASE64`, `INVALID_INPUT` | `fix-integration` | 16진수 문자열이 아니라 32바이트 SHA-256 해시 값 자체를 표준 base64로 바꿔 넘기세요. |

서버에서만 알 수 있는 실패는 [서버에서 검증하기](/ko/guide/server-verification#failures)에 있습니다.

## 오류 코드 {#error-codes}

`error.code` _(v2.0.0-next.2부터)_에는 정확한 코드가 들어 있습니다. `error.message`는 `<코드>: <설명>` 형식이고, `error.cause`는 원래 네이티브 오류입니다.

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

| `error.code` | 의미 |
| --- | --- |
| `UNSUPPORTED_PLATFORM` | 다른 플랫폼 전용 메서드이거나, 이 iOS 기기가 지원하지 않습니다. |
| `CLOUD_PROJECT_NUMBER_IS_INVALID` | 프로젝트 번호가 양의 정수가 아니거나 64비트에 담기에 너무 큽니다. |
| `PROVIDER_NOT_PREPARED` | 이 객체에 준비된 Standard 토큰 provider가 없습니다. |
| `STANDARD_INTEGRITY_ERROR_<숫자 코드>` | Google의 Standard SDK에서 실패했습니다. |
| `CLASSIC_INTEGRITY_ERROR_<숫자 코드>` | Google의 Classic SDK에서 실패했습니다. |
| `INVALID_BASE64` | iOS에서 `clientDataHash`가 올바른 base64가 아닙니다. |
| `INVALID_INPUT` | iOS에서 해시가 32바이트가 아니거나 Apple이 입력을 거절했습니다. |
| `INVALID_KEY` | App Attest 키가 없거나, 증명받지 않았거나, 이미 증명받은 키입니다. |
| `SERVER_UNAVAILABLE` | `attestKey`가 Apple에 연결하지 못했습니다. |
| `FEATURE_UNSUPPORTED` | 기기가 이 서비스를 지원하지 않습니다. |
| `UNKNOWN_SYSTEM_FAILURE`, `UNKNOWN` | Apple이 원인을 알려 주지 않았습니다. |

`error.code`에는 Google SDK가 준 숫자가 그대로 들어 있고, `NETWORK_ERROR` 같은 이름은 `error.reason`에 있습니다.

인자 타입이 틀렸을 때처럼 그 밖의 오류는 원래 메시지를 그대로 담고 `error.code`가 없습니다.

## 이전 버전 {#earlier-versions}

2.0.0-next.2 이전의 사전 배포 버전에는 `error.code`가 없고, 메시지의 코드 앞에 플랫폼별 문자열이 붙습니다. `error.message.includes('<코드>')`는 모든 버전에서 동작합니다.
