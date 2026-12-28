---
description: "요청을 받아들이기 전에 백엔드에서 Play Integrity 토큰과 App Attest 서명을 검증합니다."
translationOf: guide/server-verification.md
---

# 서버에서 검증하기

이 라이브러리는 토큰을 받는 데까지만 돕습니다. 요청을 믿기 전에 서버에서 토큰을 검증해야 합니다. 변조된 앱은 결과를 속일 수 있으니 앱 안에서 검증하지 말고, 이 페이지에서 만드는 키도 앱에 넣지 마세요.

바로 실행해 볼 수 있는 작은 서버가 필요하면 [`example-server`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main/example-server)를 보세요. Play Integrity와 App Attest 결과를 검증하고, 실패했을 때 앱이 할 일을 알려 줍니다. 테스트에는 실제 Apple attestation을 쓰지만, Google 서버나 실제 기기로는 아직 확인하지 않았습니다.

`example-server`에는 로그인이 없어 challenge와 키를 사용자에게 묶지 않고, validation category와 앱 버전도 확인하지 않습니다. 실제 서버에는 이 페이지의 확인을 더하세요.

예제는 Node.js 24 이상에서 실행합니다. Google의 [`google-auth-library`](https://github.com/googleapis/google-cloud-node-core/tree/main/packages/google-auth-library-nodejs)와 커뮤니티 라이브러리인 [`node-app-attest`](https://github.com/uebelack/node-app-attest)를 씁니다.

```sh
npm install google-auth-library node-app-attest
```

## Play Integrity(Android) {#play-integrity-android}

토큰은 Google이 암호화한 값입니다. 서버가 토큰을 Google에 보내면 내용이 JSON으로 돌아오고, 서버는 그 내용을 확인합니다.

### 서비스 계정 만들기 {#create-a-service-account}

Google에 토큰 해독을 요청하려면 앱에서 쓰는 Google Cloud 프로젝트의 서비스 계정이 있어야 합니다.

1. Google Cloud 콘솔에서 [서비스 계정 만들기](https://console.cloud.google.com/iam-admin/serviceaccounts/create)를 열고, [Google 설정](/ko/guide/platform-setup#android-play-integrity)에서 연결한 프로젝트를 고르세요. Google Play에 올리지 않는 앱이라면 Play Integrity API를 켠 프로젝트를 고르세요.
2. 이름을 적고 **완료**를 누르세요. 자세한 순서는 Google의 [서비스 계정 만들기](https://docs.cloud.google.com/iam/docs/service-accounts-create)에 있습니다.
3. 서버가 이 계정을 쓰게 하세요.
   - 서버를 Google Cloud에서 실행한다면 그 서비스에 [서비스 계정을 연결](https://docs.cloud.google.com/docs/authentication/set-up-adc-attached-service-account)하세요. 키 파일은 필요 없습니다.
   - 다른 곳에서 실행한다면 [JSON 키를 만들고](https://docs.cloud.google.com/iam/docs/keys-create-delete) `GOOGLE_APPLICATION_CREDENTIALS` 환경 변수에 파일 경로를 넣으세요. 이 파일이 있으면 누구나 서비스 계정의 권한을 쓸 수 있으니 앱이나 저장소에 넣지 마세요.

### 토큰 해독하기 {#decode-the-token}

서버는 `playintegrity` scope로 액세스 토큰을 받은 다음, 앱이 보낸 토큰을 다음 주소로 보냅니다.

```http
POST https://playintegrity.googleapis.com/v1/{packageName}:decodeIntegrityToken

{ "integrity_token": "TOKEN_FROM_THE_APP" }
```

해독한 내용은 Google이 보낸 응답의 `tokenPayloadExternal`에 있습니다.

### 내용 확인하기 {#check-the-content}

판정보다 `requestDetails`를 먼저 확인하세요. 다음 가운데 하나라도 틀리면 요청을 거절하세요.

- `requestPackageName`은 내 앱이어야 합니다.
- `timestampMillis`는 최근 시각이어야 합니다.
- Standard라면 `requestHash`가 서버에서 받은 요청을 직접 해시한 값과 같아야 합니다.
- Classic이라면 `nonce`가 서버에서 발급했고 아직 쓰지 않은 값이어야 합니다.

그다음 판정을 보고 서비스에서 무엇을 받아들일지 정하세요.

- `deviceIntegrity.deviceRecognitionVerdict`: 인증받은 진짜 Android 기기라면 `MEETS_DEVICE_INTEGRITY`가 들어 있습니다. 비어 있거나 없으면 어떤 기준도 충족하지 못한 기기입니다. API hooking, 시스템 침해, Google의 검사를 통과하지 못한 에뮬레이터 등이 원인일 수 있습니다.
- `appIntegrity.appRecognitionVerdict`: 앱과 인증서가 Google Play에서 배포한 버전과 맞으면 `PLAY_RECOGNIZED`입니다.

다음은 Standard 토큰을 이 순서대로 확인하는 예제입니다. `token`과 `request`는 [앱 예제](/ko/guide/play-integrity#request-a-token)에서 보낸 값입니다.

```js
import { createHash } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';

const packageName = 'com.example.app'; // 내 앱
const maxAgeMs = 5 * 60_000; // 서비스에 맞게 정하세요

const auth = new GoogleAuth({
  scopes: 'https://www.googleapis.com/auth/playintegrity',
});

async function decodeToken(token) {
  const response = await auth.request({
    url: `https://playintegrity.googleapis.com/v1/${packageName}:decodeIntegrityToken`,
    method: 'POST',
    data: { integrity_token: token },
  });
  return response.data.tokenPayloadExternal;
}

// `request`는 앱이 해시한 문자열 그대로입니다.
export async function isTrustedRequest({ token, request }) {
  const payload = await decodeToken(token);

  const details = payload.requestDetails ?? {};
  const requestHash = createHash('sha256').update(request).digest('base64');
  const age = Date.now() - Number(details.timestampMillis);
  if (details.requestPackageName !== packageName) return false;
  if (details.requestHash !== requestHash) return false;
  if (!(age <= maxAgeMs)) return false;

  const device = payload.deviceIntegrity?.deviceRecognitionVerdict ?? [];
  return (
    device.includes('MEETS_DEVICE_INTEGRITY') &&
    payload.appIntegrity?.appRecognitionVerdict === 'PLAY_RECOGNIZED'
  );
}
```

`isTrustedRequest`가 오류를 던지면 토큰을 확인하지 못한 것이므로 믿을 수 있는 요청으로 받아들이지 마세요.

토큰은 한 번만 해독하세요. 같은 토큰을 되풀이해서 해독하면 Google이 판정을 비웁니다. 두 번 실행되면 절대 안 되는 작업이라면 서버가 발급한 일회용 값도 `request`에 넣고, 서버에서 그 값을 한 번만 받아들이세요.

다른 필드는 [Play Integrity 판정](https://developer.android.com/google/play/integrity/verdicts)에 있습니다.

### Google Play에서 받은 앱으로 시험하기 {#test-with-a-build-from-google-play}

Google Play의 기록과 맞지 않는 빌드에는 `PLAY_RECOGNIZED` 대신 `UNRECOGNIZED_VERSION`이 나옵니다. 개발 빌드에서도 이렇게 나올 수 있습니다. 실제 판정을 확인하려면 앱을 테스트 트랙에 올리고 Google Play에서 설치하세요. Play Console에서 [테스트 계정이 받을 판정을 직접 고를](https://developer.android.com/google/play/integrity/additional-tools) 수도 있습니다.

### Google Play에 올리지 않는 앱이라면 {#outside-google-play}

`PLAY_RECOGNIZED`는 Google Play에서 배포한 버전과 맞는다는 뜻이므로, 다른 방법으로만 배포하는 앱에서는 기대하지 마세요. 앱 판정을 확인하는 조건을 빼 버리지 말고 따로 정해야 합니다. 판정이 `UNEVALUATED`가 아니면 `appIntegrity`에 `packageName`, `certificateSha256Digest`, `versionCode`도 들어 있습니다. 이 값을 직접 배포한 앱의 값과 비교하세요. 인증서 값은 16진수가 아니라 URL-safe base64로 된 목록입니다. 판정이 `UNEVALUATED`이면 비교할 값이 없으니 요청을 거절하세요.

## App Attest(iOS) {#app-attest-ios}

서버는 키를 등록할 때 한 번 확인하고, 그 뒤로는 요청마다 서명을 확인합니다. 인증서와 바이너리 형식(CBOR)을 다뤄야 하므로 직접 구현하지 말고 라이브러리를 쓰세요.

1. **앱이 키를 등록할 때** attestation을 검증합니다.
   - 인증서가 Apple의 App Attest 루트 인증서로 이어져야 합니다.
   - 서버가 이 사용자에게 키 등록용으로 발급한 challenge가 들어 있어야 합니다. challenge는 한 번만 받아들이세요.
   - `keyId`가 가리키는 키이고 내 App ID의 키여야 합니다.
   - 카운터가 `0`이어야 합니다.
   - 환경(`aaguid`)이 개발과 프로덕션 가운데 서버가 받기로 한 쪽이어야 합니다.
   - validation category(`apple_validation_category_01`)가 허용하기로 한 값이어야 합니다. 앱을 어떻게 배포했는지 나타내는 값으로, `2`는 TestFlight, `3`은 개발용 서명, `4`는 App Store, `5`는 Enterprise나 ad hoc 배포입니다.
   - 앱 버전(`apple_bundle_version_01`)이 허용하기로 한 값이어야 합니다.

   모두 맞으면 공개 키와 카운터를 사용자와 기기별로 저장하세요. 이 사용자가 이미 등록한 키라면 아무것도 바꾸지 말고 성공으로 답하세요. 앱은 첫 응답을 받지 못하면 같은 키를 다시 보냅니다. 다른 사용자의 키는 거절하세요. 나중에 [부정 사용 위험을 평가](https://developer.apple.com/documentation/devicecheck/assessing-fraud-risk)하려면 attestation에 든 영수증(`receipt`)도 이때 검증하고 저장하세요.
2. **요청을 받을 때마다** assertion을 검증합니다.
   - 받은 `clientData`를 그대로 써서, 저장한 공개 키로 서명을 확인해야 합니다.
   - App ID가 내 앱의 것이어야 합니다.
   - `clientData` 안의 challenge가 서버에서 이 사용자에게 요청용으로 발급했고 아직 쓰지 않은 값이어야 합니다.
   - 카운터가 저장한 값보다 커야 합니다. 새 카운터를 저장하세요.
   - validation category와 앱 버전이 허용하기로 한 값이어야 합니다.

`node-app-attest` 2.2.0이 대부분을 확인하지만 다음은 직접 챙겨야 합니다.

- **등록할 때의 category와 앱 버전:** `verifyAttestation`에 `authenticatorExtensions`를 넘기세요. `allowedValidationCategories`와 `allowedBundleVersions`에 없는 값은 거절하지만, 이 값이 아예 없는 attestation은 통과합니다. 이것까지 거절하려면 `required: true`를 더하세요. 두 값을 보내지 않는 기기는 등록할 수 없게 되니, 지원하는 기기가 모두 값을 보내는지 먼저 확인하세요. Enterprise나 ad hoc으로 배포하는 앱이라면 category `5`도 허용하세요. `allowedBundleVersions`를 넣기 전에는 실제 빌드로 등록해 `verifyAttestation`이 돌려주는 `bundleVersion`을 확인하고, 새 버전을 낼 때마다 목록을 갱신하세요.
- **요청마다의 category와 앱 버전:** `verifyAssertion`은 이 값을 확인하지 않습니다. 필요하다면 assertion의 authenticator data에서 값을 직접 읽어 확인하세요.
- **영수증:** `verifyAttestation`은 `receipt`를 돌려주지만 검증하지는 않습니다. 저장하기 전에 [Apple의 순서](https://developer.apple.com/documentation/devicecheck/assessing-fraud-risk)대로 검증하세요.
- **challenge와 저장한 키:** 라이브러리는 아무것도 저장하지 않습니다.

다음 함수는 쓰는 데이터베이스에 맞춰 직접 만듭니다.

- `takeChallenge`는 서버가 이 사용자에게 이 용도로 발급한 challenge일 때만, 만료되기 전에 한 번만 `true`를 돌려줍니다. 찾은 challenge는 그 자리에서 바로 지워, 뒤의 검증이 실패해도 다시 쓸 수 없게 하세요. 용도는 `register`(등록)와 `request`(요청)입니다. 등록용 challenge의 유효 시간은 앱이 [재시도하는 기간](/ko/guide/app-attest#register-a-key-once)보다 길게, 예를 들어 하루로 두세요.
- `saveKey`는 키를 저장하고, 이미 등록한 키라면 오류를 던집니다.
- `findKey`는 이 사용자의 저장된 키를 돌려줍니다.
- `saveSignCount`는 새 카운터가 저장된 값보다 클 때만 저장하고, 크지 않으면 오류를 던집니다.

```js
import { verifyAssertion, verifyAttestation } from 'node-app-attest';

const app = {
  teamIdentifier: 'ABCDE12345', // Apple 팀 ID
  bundleIdentifier: 'com.example.app',
};

// 키마다 한 번 호출합니다.
export async function registerKey({ userId, keyId, attestation, challenge }) {
  if (await findKey({ userId, keyId })) return; // 앱이 같은 키를 다시 보냈습니다
  if (!(await takeChallenge({ userId, purpose: 'register', challenge }))) {
    throw new Error('Bad challenge');
  }
  const { publicKey } = verifyAttestation({
    ...app,
    keyId,
    challenge,
    attestation: Buffer.from(attestation, 'base64'),
    allowDevelopmentEnvironment: false, // 시험용 서버에서만 true
    authenticatorExtensions: {
      allowedValidationCategories: [2, 4], // TestFlight와 App Store
    },
  });
  await saveKey({ userId, keyId, publicKey, signCount: 0 });
}

// 보호할 요청마다 호출합니다.
export async function verifyRequest({ userId, keyId, assertion, clientData }) {
  const key = await findKey({ userId, keyId });
  if (!key) throw new Error('Unknown key');
  const { challenge, payload } = JSON.parse(clientData);
  if (!(await takeChallenge({ userId, purpose: 'request', challenge }))) {
    throw new Error('Bad challenge');
  }
  const { signCount } = verifyAssertion({
    ...app,
    assertion: Buffer.from(assertion, 'base64'),
    payload: clientData,
    publicKey: key.publicKey,
    signCount: key.signCount,
  });
  await saveSignCount({ userId, keyId, signCount });
  return payload;
}
```

`userId`는 요청 본문이 아니라 서버의 로그인 세션에서 가져오세요. 함수가 오류를 던지면 요청을 거절하세요.

Xcode에서 설치한 앱은 기본으로 개발 환경을 쓰므로, 프로덕션 키만 받는 서버는 이 앱의 키를 거절합니다. `allowDevelopmentEnvironment: true`로 설정하고 category `3`도 허용한 시험용 서버를 따로 두고, 두 환경의 키를 섞지 마세요.

확인할 것 전체는 [서버에 연결하는 앱 검증](https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server)에 있습니다.

## DeviceCheck(iOS) {#devicecheck-ios}

Apple은 기기마다 2비트와 그 값이 마지막으로 바뀐 달을 보관합니다. 비트의 뜻은 직접 정합니다. 예를 들어 "이 기기는 무료 체험을 이미 썼다"를 표시할 수 있습니다. 서버는 [`getDeviceCheckToken()`](/ko/api/device-check)으로 받은 토큰을 Apple에 보내 비트를 읽거나 바꿉니다.

DeviceCheck 토큰에는 요청 내용이 들어 있지 않습니다. 요청 내용을 보호하려면 App Attest를 쓰세요.

토큰은 한 번만 쓰세요. 비트를 읽을 때와 바꿀 때처럼 Apple을 호출할 때마다 앱에서 새 토큰을 받아야 합니다. 실패한 호출을 재시도할 때만 같은 토큰을 다시 보내도 됩니다.

### DeviceCheck 키 만들기 {#create-a-devicecheck-key}

Apple Developer 팀에서 Account Holder나 Admin 역할이 있어야 합니다.

1. [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/authkeys/list)에서 **Keys**를 고르고 추가 버튼(**+**)을 누르세요.
2. 이름을 적고 **DeviceCheck**를 고른 뒤 **Continue**를 누르세요.
3. 만들기를 마치고 `.p8` 파일을 내려받으세요. 한 번만 받을 수 있으니 서버의 안전한 곳에 보관하세요. 앱이나 저장소에는 넣지 마세요.
4. 키 ID와 팀 ID를 적어 두세요.

자세한 순서는 Apple의 [서비스용 비공개 키 만들기](https://developer.apple.com/help/account/keys/create-a-private-key/)에 있습니다.

### Apple 호출하기 {#call-apple}

`https://api.devicecheck.apple.com/v1/` 뒤에 다음 경로를 붙여 `POST` 요청을 보냅니다.

| 경로 | 하는 일 |
| --- | --- |
| `query_two_bits` | 비트를 읽습니다(`bit0`, `bit1`, `last_update_time`) |
| `update_two_bits` | 비트를 바꿉니다. `bit0`이나 `bit1`, 또는 둘 다 보냅니다 |
| `validate_device_token` | 토큰만 확인합니다 |

개발하는 동안에는 `https://api.development.devicecheck.apple.com/v1/`을 쓰세요.

요청마다 키로 서명한 JSON Web Token(JWT)이 필요합니다.

```js
import { createPrivateKey, randomUUID, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const teamId = 'ABCDE12345'; // Apple 팀 ID
const keyId = 'ABC123DEFG'; // DeviceCheck 키의 ID
const privateKey = createPrivateKey(
  readFileSync(process.env.DEVICECHECK_KEY_FILE) // .p8 파일의 경로
);

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function createJwt() {
  const header = encode({ alg: 'ES256', kid: keyId });
  const claims = encode({ iss: teamId, iat: Math.floor(Date.now() / 1000) });
  const signature = sign('sha256', Buffer.from(`${header}.${claims}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${header}.${claims}.${signature.toString('base64url')}`;
}

export function callDeviceCheck(path, deviceToken, bits = {}) {
  return fetch(`https://api.devicecheck.apple.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${createJwt()}` },
    body: JSON.stringify({
      device_token: deviceToken,
      transaction_id: randomUUID(),
      timestamp: Date.now(),
      ...bits,
    }),
  });
}

export async function readBits(deviceToken) {
  const response = await callDeviceCheck('query_two_bits', deviceToken);
  const text = await response.text();
  if (response.status !== 200) {
    throw new Error(`DeviceCheck returned ${response.status}: ${text}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    return null; // 이 기기에 저장된 비트가 없습니다
  }
}
```

`await callDeviceCheck('update_two_bits', token, { bit0: true })`를 호출하면 첫 비트를 켭니다. 상태 코드가 `200`이 아니면 호출이 실패한 것입니다.

이 기기에 저장된 비트가 없으면 `readBits`는 `null`을 돌려줍니다. 이때도 Apple은 `200`으로 답하지만 JSON을 보내지 않습니다. 응답의 문구를 비교하지 말고, 상태 코드가 `200`일 때만 JSON으로 읽지 못한 응답을 저장된 비트가 없는 것으로 다루세요.

모든 필드와 상태 코드는 Apple의 [기기별 데이터 읽고 바꾸기](https://developer.apple.com/documentation/devicecheck/accessing-and-modifying-per-device-data)에 있습니다.

## 앱에 할 일 알려 주기 {#failures}

서버가 요청을 거절할 때는 앱이 다음에 할 일을 알려 주세요. 다음 표는 `example-server`가 보내는 답입니다. 뜻은 앱의 [`error.action`](/ko/api/errors#what-to-do)과 같고 `new-request`만 더 있습니다. `new-request`는 잠시 기다린 뒤 새 challenge와 새 토큰을 받아 요청을 다시 보내라는 뜻입니다. 거절한 토큰과 challenge는 다시 쓸 수 없으므로 서버는 `retry`로 답하지 않습니다.

정확한 원인은 서버 로그에만 남기세요. 응답에 적으면 사용자보다 공격자에게 더 도움이 됩니다.

| 서버에서 난 실패 | 할 일 | 설명 |
| --- | --- | --- |
| 요청에 토큰이 없음 | `stop` | 검사에 실패한 것으로 처리합니다. 지원하지 않는 기기를 받을지는 직접 정합니다. |
| 요청의 challenge를 모르거나, 이미 썼거나, 오래됨. 또는 토큰이 오래됨 | `new-request` |  |
| Google이나 Apple이 429 또는 5xx로 응답함 | `new-request` | 같은 토큰을 다시 쓸 수 있다면 서버에서 먼저 재시도합니다. |
| Google이 401이나 403으로 응답함 | `fix-integration` | 서비스 계정과 API가 켜져 있는지 확인합니다. |
| 패키지 이름, `requestHash`, `nonce`가 다름 | `stop` | 누군가 토큰을 바꿔치기했을 수 있습니다. |
| `MEETS_DEVICE_INTEGRITY`가 없음 | `ask-user` | 사용자에게 [기기를 확인하는 방법](https://support.google.com/googleplay/answer/7165974)을 알려 주고, 통과할 때까지 요청을 거절합니다. |
| `UNRECOGNIZED_VERSION` 또는 `UNLICENSED` | `ask-user` | 사용자에게 Google Play에서 앱을 설치하라고 알려 줍니다. |
| 그 밖의 `UNEVALUATED` 판정 | `unknown` | Google이 원인을 알려 주지 않습니다. |
| 새 키의 challenge를 모르거나, 이미 썼거나, 오래됨 | `new-key` |  |
| attestation이 올바르지 않거나 등록되지 않은 키 ID | `new-key` |  |
| 다른 App Attest 환경의 키 | `fix-integration` | 개발 빌드와 스토어 빌드는 서로 다른 키를 씁니다. |
| 카운터가 커지지 않음 | `new-request` | 누군가 요청을 다시 보냈거나 요청이 다른 순서로 도착했습니다. |
| assertion의 서명이나 App ID가 다름 | `unknown` | 요청을 거절하고 기록합니다. |
| DeviceCheck가 400 `Bad Device Token`으로 응답함 | `new-request` |  |
| DeviceCheck가 401, 403, 405나 다른 400으로 응답함 | `fix-integration` | 서버의 키와 요청 형식을 확인합니다. |

`example-server`는 DeviceCheck를 호출하지 않으므로 마지막 두 줄은 직접 구현할 때 참고하세요.
