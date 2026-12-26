# react-native-nitro-device-integrity

## 0.2.2

### Patch Changes

- 2a82d07: Link the README to the new documentation site.

## 0.2.1

### Patch Changes

- 03f8e3c: Rebuild the native bindings with Nitro 0.37.2 and verify support for React Native 0.89 with CocoaPods. The `react-native-nitro-modules` requirement stays at `>=0.35.0 <1.0.0`. Swift Package Manager is not supported, because `react-native-nitro-modules` 0.x has no `Package.swift`.

## 0.2.0

### Minor Changes

- f3c548a: Add `error.code` to library errors on iOS and Android. `error.message` now starts with the same code, as documented, and `error.cause` holds the original native error. Errors without a documented code are unchanged.

## 0.1.3

### Patch Changes

- f56f45f: Android: read the application context in one place. Behavior is unchanged.

## 0.1.2

### Patch Changes

- 1faa902: Move the source to its own repository, l2hyunwoo/react-native-nitro-device-integrity. Package metadata, the podspec source and README links now point there. The API and native code are unchanged.

## 0.1.1

### Patch Changes

- 1f5c630: Rebuild the native bindings with Nitro 0.37.1 and verify support for React Native 0.88. The `react-native-nitro-modules` requirement stays at `>=0.35.0 <1.0.0`. Android builds also no longer fail when the host app enables AGP 9 built-in Kotlin.
- 251d344: Update the example apps to React Native Harness 1.6.0.
