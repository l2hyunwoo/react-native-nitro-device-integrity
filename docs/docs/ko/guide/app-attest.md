---
description: "기기의 사용자 계정마다 App Attest 키를 등록하고, iOS의 React Native 앱에서 보호할 요청마다 서명합니다."
translationOf: guide/app-attest.md
---

# iOS에서 요청 보호하기

App Attest를 쓰면 앱이 서버에 키를 한 번 등록하고, 보호할 요청마다 그 키로 서명합니다. 먼저 [Apple 설정](/ko/guide/platform-setup#ios-app-attest--devicecheck)을 마치세요. iOS 시뮬레이터는 App Attest를 지원하지 않으므로 실기기가 필요합니다.

한 기기에서도 사용자 계정마다 키를 따로 만드세요. 앱을 다시 설치하거나 기기를 옮기거나 백업을 복원하면 키가 사라지므로 새 키를 등록해야 합니다.

## 키를 한 번 등록하기 {#register-a-key-once}

```typescript
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'appAttest') {
  const challenge = await fetchChallengeFromYourServer('register');
  const keyId = await integrity.generateKey();
  const attestation = await integrity.attestKey(
    keyId,
    await base64Sha256(challenge)
  ); // 키마다 한 번만
  await postToYourServer({ keyId, attestation, challenge });
  await saveKeyId(keyId); // 서버가 키를 받아들인 뒤에
}
```

다음 함수는 직접 만듭니다.

- `fetchChallengeFromYourServer`는 서버에서 새 임의 값을 가져옵니다. 16바이트 이상으로 만드세요. 서버는 이 값을 같은 사용자에게서, 넘긴 용도로, 한 번만 받아들입니다. 용도는 새 키를 등록할 때는 `register`, 요청에 서명할 때는 `request`입니다.
- `base64Sha256`은 문자열의 SHA-256 해시를 base64로 돌려줍니다. [예제](/ko/guide/play-integrity#hash-function)를 참고하세요.
- `postToYourServer`는 데이터를 서버로 보내고, 서버가 거절하면 오류를 던집니다.
- `saveKeyId`는 현재 사용자의 `keyId`를 Keychain 같은 곳에 저장합니다. 라이브러리는 `keyId`를 저장하지 않으며, 이 값이 없으면 키를 쓸 수 없습니다.

`attestKey`가 실패하면 [`error.action`](/ko/api/errors#what-to-do)을 확인하세요.

- `retry`: Apple에 연결하지 못했습니다. 나중에 같은 `keyId`와 같은 해시로 다시 시도하세요. 재시도하는 동안에는 `keyId`와 challenge를 보관하고, 등록용 challenge의 유효 시간은 앱이 재시도하는 기간보다 길게 두세요.
- `new-key`: 그 `keyId`를 버리고 새 키와 새 challenge로 다시 시작하세요. 한 번만 하고, 새 키도 실패하면 멈추세요.

키는 한 번만 증명받을 수 있습니다. 서버가 답할 때까지 `keyId`, challenge, `attestation`을 보관하고, 서버와 연결이 끊기면 앞 요청이 끝나거나 시간이 초과된 뒤에 같은 값을 다시 보내세요. 서버는 이 사용자가 이미 등록한 키를 다시 받아도 성공으로 답해야 합니다. 서버가 challenge를 이미 썼다고 답하면 새 키와 새 challenge로 다시 시작하세요. 서버가 attestation을 거절하면 그 `keyId`를 버리고 새 키와 새 challenge로 다시 시작하세요.

## 요청마다 서명하기 {#sign-each-request}

```typescript
const keyId = await loadKeyId(); // saveKeyId로 저장한 값
const challenge = await fetchChallengeFromYourServer('request');
const clientData = JSON.stringify({ challenge, payload });
const assertion = await integrity.generateAssertion(
  keyId,
  await base64Sha256(clientData)
);
await postToYourServer({ keyId, assertion, clientData });
```

`payload`는 요청의 내용입니다. `loadKeyId`는 저장한 `keyId`를 읽어 오는 함수로, 직접 만듭니다.

challenge는 요청마다 새로 받으세요. 해시할 때 쓴 `clientData` 문자열을 그대로 보내세요. 한 바이트라도 다르면 서버가 서명을 확인하지 못합니다. 서버는 문자열 안의 challenge가 이 요청에 발급한 값인지도 확인해야 합니다.

지원하지 않는 기기를 비롯해 여러 이유로 호출이 실패할 수 있습니다. 오류를 처리하고, 결과를 받지 못한 기기는 믿지 마세요. 다음에 할 일은 [`error.action`](/ko/api/errors#what-to-do)에서 확인하세요. `new-key`라면 저장한 `keyId`를 지우고 새 키를 한 번 등록하세요.

이어서 [서버에서 결과를 검증](/ko/guide/server-verification#app-attest-ios)하세요. 기기마다 2비트 상태만 남기면 된다면 [DeviceCheck](/ko/api/device-check)를 쓰세요.
