---
description: "getDeviceCheckToken으로 Apple DeviceCheck 토큰을 받고, 서버에서 기기마다 2비트를 읽거나 씁니다."
translationOf: api/device-check.md
---

# DeviceCheck

iOS 전용입니다. Android에서 이 메서드를 호출하면 Promise가 `UNSUPPORTED_PLATFORM`으로 거부됩니다.

## `getDeviceCheckToken()` {#getdevicechecktoken}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 16+</span> <span class="rp-badge rp-badge--warning">Android: reject</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
getDeviceCheckToken(): Promise<string>
```

Apple DeviceCheck 토큰을 base64로 받습니다. 이 토큰은 기기를 식별합니다. 요청 내용은 들어 있지 않으므로 요청 내용을 보호하려면 [App Attest](/ko/api/app-attest)를 쓰세요.

받은 토큰은 서버로 보내고 한 번만 쓰세요. 서버가 Apple을 호출할 때마다 이 메서드를 다시 호출해 새 토큰을 받으세요. 실패한 호출을 재시도할 때만 서버가 같은 토큰을 다시 보내도 됩니다.

서버는 이 토큰으로 Apple이 기기마다 보관하는 2비트를 읽고 바꿀 수 있습니다. 예를 들어 이미 무료 체험을 쓴 기기인지 기록할 수 있습니다. 방법은 [Apple 호출하기](/ko/guide/server-verification#devicecheck-ios)에 있습니다.

```typescript
try {
  const token = await integrity.getDeviceCheckToken();
  await postToYourServer({ token });
} catch (error) {
  // 토큰을 받지 못한 기기입니다. 무엇을 허용할지는 서버에서 정하세요.
}
```

`integrity`는 `createDeviceIntegrity()`로 만든 객체이고, `postToYourServer`는 직접 만드는 함수입니다.

`isSupported`와 `providerType`은 DeviceCheck가 아니라 App Attest를 지원하는지 알려 줍니다. `providerType`이 `unsupported`인 기기에서도 DeviceCheck는 동작할 수 있으니, 이 메서드를 호출하고 오류를 처리하세요. DeviceCheck를 지원하지 않는 기기라면 `error.code`가 `UNSUPPORTED_PLATFORM`입니다.
