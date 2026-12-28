---
description: "iOS에서 generateKey, attestKey, generateAssertion으로 App Attest 키를 만들고, 증명하고, 요청에 서명합니다."
translationOf: api/app-attest.md
---

# App Attest

iOS 전용입니다. Android에서 이 메서드를 호출하면 Promise가 `UNSUPPORTED_PLATFORM`으로 거부됩니다.

## `generateKey()` {#generatekey}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: reject</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
generateKey(): Promise<string>
```

Secure Enclave에서 App Attest 키 쌍을 만들고 `keyId`를 반환합니다.

> [!WARNING]
> **keyId를 직접 저장하세요**
>
> 라이브러리는 `keyId`를 저장하지 않으며, 이 값이 없으면 키를 다시 쓸 수 없습니다. Keychain 같은 곳에 저장하세요. **앱을 다시 설치하거나** 기기를 옮기거나 백업을 복원하면 App Attest 키는 사라집니다. `error.action`이 `new-key`이면 새 키를 만드세요.

## `attestKey()` {#attestkey}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: reject</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
attestKey(keyId: string, clientDataHash: string): Promise<string>
```

이 키가 진짜 앱의 것이라는 증명을 Apple에 요청합니다. 키마다 **한 번만** 할 수 있고, 네트워크에 연결되어 있어야 합니다.

`clientDataHash`에는 서버가 발급한 challenge의 SHA-256 해시를 base64로 넘깁니다. 라이브러리는 해시를 계산하지 **않습니다**. base64로 바꾸기 전의 해시는 정확히 **32바이트**여야 합니다. base64가 아니면 `INVALID_BASE64`로, 길이가 다르면 `INVALID_INPUT`으로 거부됩니다. 이 검사는 기기가 App Attest를 지원하는지 확인하기 전에 합니다.

attestation을 base64로 돌려줍니다. 서버만 [검증](/ko/guide/server-verification#app-attest-ios)할 수 있으므로 서버로 보내세요.

`SERVER_UNAVAILABLE`로 거부되면 나중에 같은 `keyId`와 같은 `clientDataHash`로 다시 시도하세요. Apple에서 다른 오류가 오면 그 키를 버리고 새 키를 만드세요. 둘 중 무엇을 할지는 [`error.action`](/ko/api/errors#what-to-do)이 알려 줍니다.

## `generateAssertion()` {#generateassertion}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: reject</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
generateAssertion(keyId: string, clientDataHash: string): Promise<string>
```

증명받은 키로 요청 하나에 서명합니다. 오프라인에서도 동작합니다.

서버에서 새로 받은 일회용 challenge와 요청 내용을 합쳐 데이터를 만들고, 그 데이터의 SHA-256 해시를 base64로 넘기세요. `attestKey`와 같은 입력 검사를 합니다.

assertion을 base64로 돌려줍니다. 서버는 [서명을 검증](/ko/guide/server-verification#app-attest-ios)하고, challenge와 계속 커지기만 하는 카운터를 확인해서 같은 요청을 다시 보내지 못하게 막습니다.
