# react-native-nitro-device-integrity

## 2.0.0-next.4

### Minor Changes

- 5fcb728: Add `npx -p @nitro-device-integrity/react-native nitro-device-integrity check`, which finds missing App Attest setup and results that no server verifies, and a skill for coding agents.
- 5e77ca4: Every rejected error now tells what to do next. `error.action` is `retry`, `prepare-provider`, `new-key`, `ask-user`, `fix-integration`, `stop`, or `unknown`. `error.reason` names the cause, `error.hint` explains it to developers, and `error.retryDelaysMs` lists the waits for `retry`. The new `isIntegrityError()` function gives a caught error these types.

### Patch Changes

- 0209dc1: Explain installation, account setup, and server verification more clearly in the READMEs, and give the NitroUI package its own README.
- 1d86a54: The device tests in this repository now use only the simulator or device that you name. The package code did not change.
- 6876d91: Say in the npm description and keywords what the package does.

## 2.0.0-next.3

### Patch Changes

- 3ccc19d: Link the README to the documentation site for 2.x.

## 2.0.0-next.2

### Minor Changes

- 3e1013a: Add `error.code` to library errors on iOS and Android. `error.message` now starts with the same code, as documented, and `error.cause` holds the original native error. Errors without a documented code are unchanged.

### Patch Changes

- 3ef6013: Update the 2.x packages for React Native 0.89 and NitroUI 0.8. `@nitro-device-integrity/react-native` now requires `react-native-nitro-modules` and `nitro-core` `1.0.0-nightly.145.g8bde43445887`. `@nitro-device-integrity/nitro-ui` now requires NitroUI `>=0.8.0 <0.9.0` and stays on Nitro `1.0.0-alpha.nightly.137.gd4793c40b8b8`, the version that NitroUI pins. On Android, React Native 0.89 apps need one temporary Gradle setting, which the README describes.

## 2.0.0-next.1

### Patch Changes

- b277183: Include the LICENSE file in both 2.x packages.

## 0.1.2

### Patch Changes

- 1faa902: Move the source to its own repository, l2hyunwoo/react-native-nitro-device-integrity. Package metadata, the podspec source and README links now point there. The API and native code are unchanged.

## 0.1.1

### Patch Changes

- 1f5c630: Rebuild the native bindings with Nitro 0.37.1 and verify support for React Native 0.88. The `react-native-nitro-modules` requirement stays at `>=0.35.0 <1.0.0`. Android builds also no longer fail when the host app enables AGP 9 built-in Kotlin.
- 251d344: Update the example apps to React Native Harness 1.6.0.
