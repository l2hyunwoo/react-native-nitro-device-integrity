---
description: "Android에서 요청을 보호합니다. 공급자를 한 번 준비하고 요청마다 Play Integrity 토큰을 보냅니다."
translationOf: guide/play-integrity.md
---

# Android에서 요청 보호하기

보호할 요청마다 Play Integrity Standard 토큰을 사용합니다. 먼저 [Google 설정](/ko/guide/platform-setup#android-play-integrity)을 마치세요.

## Provider를 한 번 준비하기 {#prepare-the-provider-once}

`createDeviceIntegrity()`가 반환하는 객체는 provider를 각자 보관하므로 객체를 하나만 만들어 앱에서 함께 쓰세요. 세션마다 첫 요청 전에 이 객체를 한 번 준비합니다. Cloud 프로젝트 번호는 문자열로 전달합니다.

```typescript
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider('123456789012'); // once
}
```

## 토큰 요청하기 {#request-a-token}

바뀌면 안 되는 매개변수를 해시하고 토큰을 그 해시에 묶습니다. 서버는 받은 요청으로 같은 해시를 계산합니다.

```typescript
const request = 'checkout:item-42'; // the parameters to protect
const token = await integrity.requestIntegrityToken(base64Sha256(request));
await postToYourServer({ token, request });
```

`base64Sha256`과 `postToYourServer`는 앱에서 구현하는 함수입니다.

지원하지 않는 기기에서처럼 모든 호출은 reject될 수 있습니다. reject를 처리하고, 신뢰할 수 있는 기기로 간주하지 마세요. 다음에 할 일은 [`error.action`](/ko/api/errors#what-to-do)이 알려 줍니다.

## 드물고 중요한 작업에는 Classic 사용하기 {#use-classic-for-rare-high-value-actions}

Classic은 요청 해시 대신 서버가 발급한 일회용 nonce를 사용하며 provider를 준비할 필요가 없습니다. [`requestClassicIntegrityToken()`](/ko/api/play-integrity#requestclassicintegritytoken)을 참고하세요.

이어서 [서버에서 토큰을 검증](/ko/guide/server-verification#play-integrity-android)하세요.
