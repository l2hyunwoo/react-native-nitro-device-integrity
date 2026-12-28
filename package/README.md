# react-native-nitro-device-integrity

[English](README.md) | [한국어](README-ko.md)

Get Play Integrity, App Attest, and DeviceCheck tokens in React Native without Firebase. Built on [Nitro Modules](https://nitro.margelo.com/).

| Platform | APIs                                |
| -------- | ----------------------------------- |
| Android  | Play Integrity Standard and Classic |
| iOS      | App Attest and DeviceCheck          |

Install this package only if your server will verify the tokens. You also need to set up your Google and Apple accounts. You do not need [`react-native-nitro-device-info`](https://github.com/l2hyunwoo/react-native-nitro-device-info) to use it, but the two work well together: that library checks the device inside your app.

> **Your server must verify every token, attestation, and assertion before it allows a protected action.** This library only gets them on the device. Your server decides whether to trust a request.

## Documentation

- [How attestation works](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/how-it-works)
- [Protect a request on Android](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/play-integrity) and [on iOS](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/app-attest)
- [Verify on your server](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/server-verification)
- [API reference](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/api/)
- [Skill for coding agents](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/installation#coding-agents) in versions after 0.2.2: `npx skills sync`

## Installation

You need iOS 14.0 or later with CocoaPods, or Android API level 24 or later. React Native or Nitro may need newer versions. There is no web version.

**iOS needs CocoaPods.** This package does not support Swift Package Manager (SPM), because `react-native-nitro-modules` 0.x has no `Package.swift`. React Native CLI 21.1.2 sets up SPM in new apps with React Native 0.87 or later. If you create a new app, add `--skip-spm`. If your app already uses SPM, switch it to CocoaPods first:

```sh
npx react-native spm deinit
```

Then install the package, and rebuild your native app:

```sh
yarn add react-native-nitro-device-integrity react-native-nitro-modules
cd ios && pod install
```

Before you can get a token, finish the setup for your platform:

- **Android:** link a Google Cloud project in the Play Console, and use its project number. The device needs the Google Play Store and Google Play services.
- **iOS:** set up signing, and add the App Attest capability. To use DeviceCheck, your server also needs a DeviceCheck key from your Apple Developer account.
- **Expo:** follow the [Expo setup](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/expo-setup). You need the config plugin only for App Attest.

For the steps, see [Google and Apple setup](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/platform-setup).

## Usage

```ts
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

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

When a call fails, the Promise rejects. Read `error.code` to see why. `error.message` starts with the same code. In versions after 0.2.2, `error.action` also tells you what to do next. See [Errors](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/api/errors).

## Limitations

- The iOS Simulator does not support App Attest. Use a physical device that supports it.
- Having a token does not mean that the device is safe. Your server must check it and decide whether to accept the request.
- Handle devices without support, network failures, and the limits of Google and Apple. App Attest does not detect jailbreaks. Use attestation as one signal among several against abuse.

## Examples and contributing

The [Integrity Demo](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main/example) shows each call in a real app. To build this repository and run its tests, see [CONTRIBUTING](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/CONTRIBUTING.md).

## License

MIT
