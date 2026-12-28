---
description: "getDeviceCheckToken으로 Apple DeviceCheck 토큰을 받고, 서버에서 기기마다 2비트를 읽거나 씁니다."
translationOf: api/device-check.md
---

# DeviceCheck

iOS 전용입니다. Android에서는 `UNSUPPORTED_PLATFORM`으로 reject됩니다.

## `getDeviceCheckToken()` {#getdevicechecktoken}

<span class="rp-badge rp-badge--tip">v0.1.0부터</span> <span class="rp-badge rp-badge--info">iOS 14+</span> <span class="rp-badge rp-badge--warning">Android: reject</span> <span class="rp-badge rp-badge--warning">웹: 미지원</span>

```typescript
getDeviceCheckToken(): Promise<string>
```

Apple DeviceCheck 토큰을 생성합니다(기기 수준이며 App Attest보다 가벼움). 서버는 Apple DeviceCheck API로 기기의 2비트 상태를 조회·갱신합니다.
