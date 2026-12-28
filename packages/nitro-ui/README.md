# @nitro-device-integrity/nitro-ui

Get Play Integrity, App Attest, and DeviceCheck tokens in [NitroUI](https://github.com/margelo/nitro-ui) apps without Firebase. Built on [Nitro](https://nitro.margelo.com/) v1.

> **2.x is a prerelease (`next` tag).** For React Native apps, use [`@nitro-device-integrity/react-native`](https://www.npmjs.com/package/@nitro-device-integrity/react-native) instead. It has the same TypeScript API.

| Platform | APIs                                |
| -------- | ----------------------------------- |
| Android  | Play Integrity Standard and Classic |
| iOS      | App Attest and DeviceCheck          |

Install this package only if your server will verify the tokens. You also need to set up your Google and Apple accounts.

> **Your server must verify every token, attestation, and assertion before it allows a protected action.** This library only gets them on the device. Your server decides whether to trust a request.

## Requirements

| NitroUI          | Nitro (exact version)                   | iOS   | Android |
| ---------------- | --------------------------------------- | ----- | ------- |
| `>=0.8.0 <0.9.0` | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | 16.0+ | API 24+ |

We tested this package with NitroUI 0.8.0 on iOS and Android. Nitro v1 is an alpha. This package installs `nitro-core` in the version that NitroUI needs. There is no web version.

## Installation

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

Then rebuild your app. This package does not need React Native.

On Android, the package needs the app's `Context`. `nitro-ui prepare` sets this up for apps that use `NitroActivity`. If your app starts JavaScript without `NitroActivity`, call `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)` before JavaScript starts. Otherwise `isSupported` returns `false`, and methods that need the context reject with an error that names this fix.

Before you can get a token, finish the [Google and Apple setup](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/platform-setup). Android devices need the Google Play Store and Google Play services.

## Usage

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/nitro-ui';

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

## Documentation

The guides import from `@nitro-device-integrity/react-native`. In a NitroUI app, import the same names from `@nitro-device-integrity/nitro-ui`.

- [How attestation works](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/how-it-works)
- [Protect a request on Android](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/play-integrity) and [on iOS](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/app-attest)
- [Verify on your server](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/server-verification)
- [API reference](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/api/)

## Example and contributing

[`example-nitro-ui`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example-nitro-ui) is a NitroUI app that uses this package. To build this repository and run its tests, see [CONTRIBUTING](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/CONTRIBUTING.md).

## License

MIT
