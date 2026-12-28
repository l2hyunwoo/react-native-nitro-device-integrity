# @nitro-device-integrity

[English](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README.md) | [한국어](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README-ko.md)

Get Play Integrity, App Attest, and DeviceCheck tokens in React Native and [NitroUI](https://github.com/margelo/nitro-ui) without Firebase. Built on [Nitro](https://nitro.margelo.com/) v1.

> **2.x is a prerelease (`next` tag).** The stable version is 0.x: [`react-native-nitro-device-integrity`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main) on Nitro 0.x.

| Package                                                                                                      | Host              |
| ------------------------------------------------------------------------------------------------------------ | ----------------- |
| [`@nitro-device-integrity/react-native`](https://www.npmjs.com/package/@nitro-device-integrity/react-native) | React Native apps |
| [`@nitro-device-integrity/nitro-ui`](https://www.npmjs.com/package/@nitro-device-integrity/nitro-ui)         | NitroUI apps      |

Both packages have the same TypeScript API as 0.x. In your code, only the import path changes. The iOS and Android setup is different, as described below.

| Platform | APIs                                |
| -------- | ----------------------------------- |
| Android  | Play Integrity Standard and Classic |
| iOS      | App Attest and DeviceCheck          |

Install a package only if your server will verify the tokens. You also need to set up your Google and Apple accounts.

> **Your server must verify every token, attestation, and assertion before it allows a protected action.** This library only gets them on the device. Your server decides whether to trust a request.

## Documentation

- [How attestation works](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/how-it-works)
- [Protect a request on Android](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/play-integrity) and [on iOS](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/app-attest)
- [Verify on your server](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/server-verification)
- [API reference](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/api/)
- [Skill for coding agents](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/installation#coding-agents) in versions after 2.0.0-next.3: `npx skills sync`

## Versions

| Package (2.x)  | Nitro (exact version)                   | Host                     | iOS   | Android |
| -------------- | --------------------------------------- | ------------------------ | ----- | ------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0+ | API 24+ |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0+ | API 24+ |

Nitro v1 is an alpha. Use the exact Nitro version from the table. The two packages need different versions because each NitroUI release works with only one. There is no web version.

### Tested versions

| Package        | Host                | iOS                                  | Android                                                   |
| -------------- | ------------------- | ------------------------------------ | --------------------------------------------------------- |
| `react-native` | React Native 0.89.1 | SPM: works. CocoaPods: not supported | Works with [one extra step](#react-native-089-on-android) |
| `react-native` | React Native 0.88.2 | SPM: works. CocoaPods: not supported | Works                                                     |
| `nitro-ui`     | NitroUI 0.8.0       | Works                                | Works                                                     |

## Installation: React Native

```sh
yarn add @nitro-device-integrity/react-native@next \
  react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 \
  nitro-core@1.0.0-nightly.145.g8bde43445887
```

**iOS** builds through Swift Package Manager (SPM), not CocoaPods. Every native dependency of the app needs a `Package.swift`.

1. Set the iOS deployment target of the app to 16.0 or later. Do this first, because the SPM setup copies the target.
2. In the app directory, run `npx react-native spm update`. If the app uses CocoaPods, run `npx react-native spm add --deintegrate` once instead.

React Native CLI 20 finds the iOS project through `ios/Podfile`, so keep that file, even if it is empty. CLI 21 does not need it.

**Android** with React Native 0.89 needs [one extra step](#react-native-089-on-android).

**Expo** has not been tested with 2.x, and Expo SDK 58 uses CocoaPods on iOS by default. Read [Expo setup](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/expo-setup) first.

Rebuild your native app after you install the package. Before you can get a token, finish the setup for your platform:

- **Android:** link a Google Cloud project in the Play Console, and use its project number. The device needs the Google Play Store and Google Play services.
- **iOS:** set up signing, and add the App Attest capability. To use DeviceCheck, your server also needs a DeviceCheck key from your Apple Developer account.

For the steps, see [Google and Apple setup](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/platform-setup).

### React Native 0.89 on Android

The current Nitro v1 nightlies do not set the C++ flags that React Native 0.89 needs, so `react-native-nitro-modules` fails to build with `'folly/folly-config.h' file not found`. Until a Nitro release fixes this, add this to the end of your app's `android/build.gradle`:

```groovy
// Remove this block when a react-native-nitro-modules release sets these flags itself.
subprojects { subproject ->
    if (subproject.name == "react-native-nitro-modules") {
        subproject.plugins.withId("com.android.library") {
            subproject.android.defaultConfig.externalNativeBuild.cmake.cppFlags(
                "-DRN_SERIALIZABLE_STATE",
                "-DFOLLY_NO_CONFIG=1",
                "-DFOLLY_HAVE_CLOCK_GETTIME=1",
                "-DFOLLY_USE_LIBCPP=1",
                "-DFOLLY_CFG_NO_COROUTINES=1",
                "-DFOLLY_MOBILE=1",
                "-DFOLLY_HAVE_RECVMMSG=1",
                "-DFOLLY_HAVE_PTHREAD=1",
                "-DFOLLY_HAVE_XSI_STRERROR_R=1"
            )
        }
    }
}
```

React Native 0.88 does not need this step (tested with 0.88.2). iOS and version 0.x do not need it either. Expo generates `android/build.gradle`, and we have not tested this step with Expo.

## Installation: NitroUI

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

Then rebuild your app. This package does not need React Native.

On Android, the package needs the app's `Context`. `nitro-ui prepare` sets this up for apps that use `NitroActivity`. If your app starts JavaScript without `NitroActivity`, call `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)` before JavaScript starts. Otherwise `isSupported` returns `false`, and methods that need the context reject with an error that names this fix.

## Usage

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // or '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

`isSupported` tells you whether the device can probably give you a token. It does not tell you whether your account setup is finished, or whether your server will accept the token.

| Method                  | Your app calls                                                                      | Your server does                                                        |
| ----------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Play Integrity Standard | `prepareStandardProvider(projectNumber)`, then `requestIntegrityToken(requestHash)` | Decodes the token, then checks the request and the verdict              |
| Play Integrity Classic  | `requestClassicIntegrityToken(nonce, projectNumber)`                                | Decodes the token, then checks the nonce that it issued and the verdict |
| App Attest registration | `generateKey()`, then `attestKey(keyId, clientDataHash)`                            | Verifies the attestation, then stores the public key                    |
| App Attest requests     | `generateAssertion(keyId, clientDataHash)`                                          | Verifies the signature, the new challenge, and the increasing counter   |
| DeviceCheck             | `getDeviceCheckToken()`                                                             | Calls Apple's DeviceCheck API                                           |

Your app computes the hashes and sends the results to your server. For App Attest, `clientDataHash` is a 32-byte SHA-256 digest as base64. For each request, hash a new challenge from your server together with the content of the request. Store the `keyId` in your app, because the library does not store it.

When a call fails, the Promise rejects. Read `error.code` to see why. `error.message` starts with the same code. In versions after 2.0.0-next.3, `error.action` also tells you what to do next. See [Errors](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/api/errors).

## Limitations

- The iOS Simulator does not support App Attest. Use a physical device that supports it.
- Having a token does not mean that the device is safe. Your server must check it and decide whether to accept the request.
- Handle devices without support, network failures, and the limits of Google and Apple. App Attest does not detect jailbreaks. Use attestation as one signal among several against abuse.

## Examples and contributing

- [`example`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example): React Native app.
- [`example-nitro-ui`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example-nitro-ui): NitroUI app.

To build this repository and run its tests, see [CONTRIBUTING](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/CONTRIBUTING.md).

## License

MIT
