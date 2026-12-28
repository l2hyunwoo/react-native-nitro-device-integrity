---
description: "Android에서 요청을 보호합니다. 토큰 provider를 한 번 준비하고 요청마다 Play Integrity 토큰을 보냅니다."
translationOf: guide/play-integrity.md
---

# Android에서 요청 보호하기

로그인이나 결제처럼 보호할 요청마다 Play Integrity Standard 토큰을 받습니다. 먼저 [Google 설정](/ko/guide/platform-setup#android-play-integrity)을 마치세요.

## 토큰 provider를 한 번 준비하기 {#prepare-the-provider-once}

토큰은 토큰 provider를 거쳐 받습니다. `createDeviceIntegrity()`를 호출할 때마다 새 객체가 생기고 객체마다 토큰 provider를 따로 보관하므로, 객체를 하나만 만들어 앱 전체에서 함께 쓰세요. 세션마다 첫 요청 전에 이 객체를 한 번 준비합니다. Google Cloud 프로젝트 번호는 문자열로 넘기세요.

```typescript
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider('123456789012'); // 한 번만
}
```

준비하는 데 보통 몇 초가 걸리므로, 사용자가 버튼을 누를 때가 아니라 앱을 시작할 때 해 두세요. Google은 제한 시간을 1분으로 두라고 권합니다. 라이브러리에는 제한 시간이 없습니다.

## 해시 함수 추가하기 {#hash-function}

라이브러리는 해시를 계산하지 않습니다. Expo 앱이라면 [`expo-crypto`](https://docs.expo.dev/versions/latest/sdk/crypto/)를 따로 설치해서 `base64Sha256`을 만들 수 있습니다.

```typescript
import {
  CryptoDigestAlgorithm,
  CryptoEncoding,
  digestStringAsync,
} from 'expo-crypto';

const base64Sha256 = (text: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, text, {
    encoding: CryptoEncoding.BASE64,
  });
```

다른 앱에서는 SHA-256 해시를 base64로 돌려주는 함수라면 무엇이든 괜찮습니다. 예제 앱에 [TypeScript로만 만든 함수](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/%40nitro-device-integrity/react-native%402.0.0-next.3/example/src/utils/hash.ts)가 있습니다.

## 토큰 요청하기 {#request-a-token}

바뀌면 안 되는 값을 모두 해시한 다음 그 해시를 넣어 토큰을 요청합니다. 서버도 받은 요청을 똑같이 해시하므로 요청이 중간에 바뀌면 알아챌 수 있습니다.

```typescript
const request = 'checkout:item-42'; // 보호할 값
const token = await integrity.requestIntegrityToken(await base64Sha256(request));
await postToYourServer({ token, request });
```

`postToYourServer`는 직접 만드는 함수입니다. `request`는 해시할 때 쓴 문자열을 그대로 보내세요.

지원하지 않는 기기를 비롯해 여러 이유로 호출이 실패할 수 있습니다. 오류를 처리하고, 토큰을 받지 못한 기기는 믿지 마세요. 다음에 할 일은 [`error.action`](/ko/api/errors#what-to-do)에서 확인하세요.

## 드물고 중요한 작업에는 Classic 쓰기 {#use-classic-for-rare-high-value-actions}

Classic 토큰에는 요청 해시 대신 서버가 발급한 일회용 값(nonce)이 들어갑니다. 토큰 provider를 준비하지 않아도 됩니다. [`requestClassicIntegrityToken()`](/ko/api/play-integrity#requestclassicintegritytoken)을 참고하세요.

## Google의 사용 한도 {#limits}

기본 한도는 모든 기기를 합쳐 앱 하나에 하루 10,000건입니다. Standard의 준비 호출과 Classic 요청이 이 한도에 들어가고, 준비한 뒤에 호출하는 `requestIntegrityToken()`은 들어가지 않습니다. Google 서버에서 토큰을 해독하는 횟수에도 하루 10,000건의 한도가 따로 있습니다. 기기에 설치된 앱 하나는 1분에 Standard 준비를 5번, Classic 요청을 5번까지 할 수 있습니다. 하루 한도를 늘리려면 [Google의 사용 한도](https://developer.android.com/google/play/integrity/setup#increase-daily)를 참고하세요.

이어서 [서버에서 토큰을 검증](/ko/guide/server-verification#play-integrity-android)하세요.
