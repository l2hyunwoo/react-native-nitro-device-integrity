---
'@nitro-device-integrity/react-native': minor
---

Add `error.code` to library errors on iOS and Android. `error.message` now starts with the same code, as documented, and `error.cause` holds the original native error. Errors without a documented code are unchanged.
