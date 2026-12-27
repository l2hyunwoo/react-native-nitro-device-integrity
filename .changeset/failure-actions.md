---
"@nitro-device-integrity/react-native": minor
---

Every rejected error now tells what to do next. `error.action` is `retry`, `prepare-provider`, `new-key`, `ask-user`, `fix-integration`, `stop`, or `unknown`. `error.reason` names the cause, `error.hint` explains it to developers, and `error.retryDelaysMs` lists the waits for `retry`. The new `isIntegrityError()` function gives a caught error these types.
