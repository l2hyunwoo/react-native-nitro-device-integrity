---
description: "Android에서 Play Integrity Standard 공급자를 준비하고 Standard나 Classic 토큰을 요청합니다."
translationOf: api/play-integrity.md
---

# Play Integrity

Android 전용입니다. iOS에서는 `UNSUPPORTED_PLATFORM`으로 reject됩니다.

## `prepareStandardProvider()` {#preparestandardprovider}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--warning">iOS: reject</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
prepareStandardProvider(cloudProjectNumber: string): Promise<void>
```

Play Integrity **Standard** 토큰 provider를 준비합니다. Provider는 이 객체에만 캐시됩니다. 세션마다 한 번 호출하고 [객체를 함께 쓰세요](/ko/guide/play-integrity#prepare-the-provider-once). JavaScript 숫자 정밀도 손실을 막기 위해 `cloudProjectNumber`는 문자열로 전달합니다.

프로젝트 번호가 잘못되면 `error.code`는 `CLOUD_PROJECT_NUMBER_IS_INVALID`입니다. SDK 오류는 `STANDARD_INTEGRITY_ERROR_<숫자 코드>`입니다. 예를 들어 네트워크 오류는 `STANDARD_INTEGRITY_ERROR_-3`입니다. iOS에서는 `UNSUPPORTED_PLATFORM`입니다.

## `requestIntegrityToken()` {#requestintegritytoken}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--warning">iOS: reject</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
requestIntegrityToken(requestHash: string): Promise<string>
```

Standard 토큰을 요청합니다. 먼저 `prepareStandardProvider`를 호출해야 합니다. 캐시한 provider가 만료됐다면(`INTEGRITY_TOKEN_PROVIDER_INVALID`) 자동으로 한 번 다시 준비하고 요청을 재시도합니다.

`requestHash`는 요청의 핵심 매개변수를 SHA-256으로 해시한 base64 값입니다(최대 500바이트). 서버 nonce가 아니며 호출자가 계산합니다. 불투명한 암호화 토큰 문자열을 반환합니다.

## `requestClassicIntegrityToken()` {#requestclassicintegritytoken}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--warning">iOS: reject</span> <span class="rp-badge rp-badge--info">Android API 24+</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
requestClassicIntegrityToken(nonce: string, cloudProjectNumber: string): Promise<string>
```

Play Integrity **Classic** 흐름입니다(일회성, 서버 nonce 기반). 자주 검사할 때는 Standard를 우선 사용하세요. `nonce`는 서버가 생성한 일회용 URL-safe base64 값이어야 하며 길이는 16–500바이트입니다.
