---
description: "기기의 사용자 계정마다 App Attest 키를 등록하고, iOS의 React Native 앱에서 보호할 요청마다 서명합니다."
translationOf: guide/app-attest.md
---

# iOS에서 요청 보호하기

App Attest는 키를 등록하고 그 키로 요청에 서명합니다. 한 기기에서도 사용자 계정마다 키를 따로 만들고, 앱을 다시 설치하거나 기기를 옮기거나 백업을 복원한 뒤에는 새 키를 등록하세요. 실기기를 사용하고, 먼저 [Apple 설정](/ko/guide/platform-setup#ios-app-attest--devicecheck)을 마치세요.

## 키를 한 번 등록하기 {#register-a-key-once}

`serverChallenge`는 서버가 발급한 일회용 값입니다. 라이브러리는 `keyId`를 저장하지 않으므로 Keychain 등에 저장하세요.

```typescript
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'appAttest') {
  const keyId = await integrity.generateKey();              // persist this
  const clientDataHash = base64Sha256(serverChallenge);
  const attestation = await integrity.attestKey(keyId, clientDataHash); // once
  await postToYourServer({ keyId, attestation });           // one-time validation
}
```

키는 한 번만 증명할 수 있습니다. 서버가 확인할 때까지 `attestation`을 보관하고, 연결이 끊기면 같은 값을 다시 보내세요. 서버는 이미 등록한 키에 성공으로 답합니다.

앱을 다시 설치하면 키가 사라집니다. 호출이 `new-key` action으로 reject되면 새 키를 한 번 만들어 다시 등록하세요.

## 요청마다 서명하기 {#sign-each-request}

```typescript
const challenge = await fetchChallengeFromYourServer(); // fresh, one-time
const clientData = JSON.stringify({ challenge, payload });
const assertion = await integrity.generateAssertion(keyId, base64Sha256(clientData));
await postToYourServer({ keyId, assertion, clientData });
```

`base64Sha256`, `fetchChallengeFromYourServer`, `postToYourServer`는 앱에서 구현하는 함수입니다.

해시한 `clientData` 문자열을 그대로 보내세요. 서버는 같은 바이트로 서명을 검증하고 문자열에 포함된 challenge가 해당 요청에 발급한 값과 일치하는지 확인해야 합니다.

지원하지 않는 기기에서처럼 모든 호출은 reject될 수 있습니다. reject를 처리하고, 신뢰할 수 있는 기기로 간주하지 마세요. 다음에 할 일은 [`error.action`](/ko/api/errors#what-to-do)이 알려 줍니다.

이어서 [서버에서 결과를 검증](/ko/guide/server-verification#app-attest-ios)하세요. 더 가벼운 기기 수준 신호는 [DeviceCheck](/ko/api/device-check)를 참고하세요.
