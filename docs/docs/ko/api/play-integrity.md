---
description: "Android에서 Play Integrity Standard 토큰 provider를 준비하고 Standard나 Classic 토큰을 요청합니다."
translationOf: api/play-integrity.md
---

# Play Integrity

Android 전용입니다. iOS에서 이 메서드를 호출하면 Promise가 `UNSUPPORTED_PLATFORM`으로 거부됩니다.

## `prepareStandardProvider()` {#preparestandardprovider}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--warning">iOS: reject</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
prepareStandardProvider(cloudProjectNumber: string): Promise<void>
```

Play Integrity **Standard** 토큰 provider를 준비합니다. 세션마다 `requestIntegrityToken()`을 처음 호출하기 전에 한 번 호출하세요. 토큰 provider는 이 객체에만 보관되므로 앱에서 [객체 하나를 함께 쓰세요](/ko/guide/play-integrity#prepare-the-provider-once).

`cloudProjectNumber`는 Google Cloud 프로젝트 번호입니다. JavaScript 숫자로 다루면 자릿수를 잃을 수 있어서 문자열로 받습니다.

프로젝트 번호가 잘못되면 `error.code`는 `CLOUD_PROJECT_NUMBER_IS_INVALID`입니다. Google SDK에서 실패하면 `STANDARD_INTEGRITY_ERROR_<숫자 코드>`입니다. 예를 들어 네트워크 오류는 `STANDARD_INTEGRITY_ERROR_-3`입니다.

## `requestIntegrityToken()` {#requestintegritytoken}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--warning">iOS: reject</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
requestIntegrityToken(requestHash: string): Promise<string>
```

Standard 토큰을 요청합니다. 같은 객체에서 `prepareStandardProvider()`를 먼저 호출하세요. 토큰 provider가 만료됐다면(`INTEGRITY_TOKEN_PROVIDER_INVALID`) 라이브러리가 다시 준비하고 요청을 한 번 재시도합니다.

`requestHash`는 바뀌면 안 되는 값을 앱에서 해시한 값입니다. SHA-256 해시를 base64로 바꿔 넘기면 됩니다. 최대 500바이트이며, 서버가 발급한 nonce가 **아닙니다**. Google도 이 값을 볼 수 있으니 민감한 정보를 해시하지 않은 채로 넣지 마세요.

암호화된 토큰을 돌려줍니다. 앱은 내용을 읽을 수 없고, 서버가 [해독해서 확인](/ko/guide/server-verification#play-integrity-android)합니다.

## `requestClassicIntegrityToken()` {#requestclassicintegritytoken}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--warning">iOS: reject</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
requestClassicIntegrityToken(nonce: string, cloudProjectNumber: string): Promise<string>
```

서버가 발급한 nonce로 Play Integrity **Classic** 토큰을 한 번 요청합니다. 자주 검사한다면 Standard를 쓰세요. Classic은 토큰 provider를 준비하지 않아도 됩니다.

`nonce`는 서버가 만든 일회용 값이어야 합니다. 16바이트 이상의 임의 값을 만들고 줄바꿈 없는 URL-safe base64로 바꾸세요. 바꾼 문자열은 500자를 넘으면 안 됩니다.

Google SDK에서 실패하면 `error.code`는 `CLASSIC_INTEGRITY_ERROR_<숫자 코드>`입니다.
