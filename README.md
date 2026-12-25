# @nitro-device-integrity

[English](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README.md) | [한국어](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/v2/README-ko.md)

Device attestation for React Native and [NitroUI](https://github.com/margelo/nitro-ui), built on [Nitro](https://nitro.margelo.com/) v1.

> **2.x is a prerelease (`next` tag).** The stable release is 1.x: [`react-native-nitro-device-integrity`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/main) on Nitro 0.x.

| Package                                                                                                      | Host              |
| ------------------------------------------------------------------------------------------------------------ | ----------------- |
| [`@nitro-device-integrity/react-native`](https://www.npmjs.com/package/@nitro-device-integrity/react-native) | React Native apps |
| [`@nitro-device-integrity/nitro-ui`](https://www.npmjs.com/package/@nitro-device-integrity/nitro-ui)         | NitroUI apps      |

Both packages are built from the same sources and have the same TypeScript API as 1.x. Only the import path changes.

| Platform | APIs                                |
| -------- | ----------------------------------- |
| Android  | Play Integrity Standard and Classic |
| iOS      | App Attest and DeviceCheck          |

> **Your backend must verify the issued tokens, attestations, and assertions before accepting a protected action.** The library provides the native APIs; your server decides whether to trust a request.

## Versions

| Package (2.x)  | Nitro (exact version)                   | Host                     | iOS   | Android |
| -------------- | --------------------------------------- | ------------------------ | ----- | ------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0+ | API 24+ |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0+ | API 24+ |

The two packages use different Nitro versions because each NitroUI release pins one.

Nitro v1 is an alpha. Use the exact Nitro version from the table.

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

- **iOS:** Nitro v1 builds through Swift Package Manager, not CocoaPods. First set the app's iOS deployment target to 16.0 or later. If the app uses CocoaPods, then run `npx react-native spm add --deintegrate` once. If it already uses SPM, run `npx react-native spm update`. React Native CLI 20 finds the iOS project through `ios/Podfile`, so keep that file, even if it is empty. CLI 21 does not need it. Every native dependency of the app needs a `Package.swift`.
- **Android:** Google Play Services and a Google Cloud project configured for Play Integrity are required. Link the project in Play Console and use its project number.
- **iOS accounts:** configure your app's signing and App Attest capability. DeviceCheck server queries need a DeviceCheck key from your Apple Developer account.
- **Expo:** the React Native package includes the config plugin (`app.plugin.js`) from 1.x. See the [Expo setup guide](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/docs/device-attestation.md#expo-config-plugin). It has not been tested with 2.x.

### React Native 0.89 on Android

This temporary step is only for 2.x prereleases on Android with React Native 0.89. The current Nitro v1 nightlies do not set the C++ flags that React Native 0.89 needs, so `react-native-nitro-modules` fails to build with `'folly/folly-config.h' file not found`. Add this to the end of your app's `android/build.gradle`:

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

To avoid this step, use React Native 0.88 (tested with 0.88.2). iOS and 1.x do not need it. Expo apps generate `android/build.gradle`, and this step has not been tested with Expo.

## Installation: NitroUI

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

The package declares its Android context initializer (`nitroUI.android.activityInitializer`), and `nitro-ui prepare` registers it. If your Android host starts JavaScript outside `NitroActivity`, call `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)` before JavaScript starts. Without a context, methods that need it reject with an error that names this fix, and `isSupported` returns `false`.

The NitroUI package does not import React Native. Its two synchronous members, `isSupported` and `providerType`, each took less than 16 ms on an iOS simulator and an Android emulator.

## Usage

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // or '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

`isSupported` checks device availability. It does not confirm that your developer accounts are configured or that server verification will succeed.

| Flow                    | App calls                                                                           | Backend responsibility                                        |
| ----------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Play Integrity Standard | `prepareStandardProvider(projectNumber)`, then `requestIntegrityToken(requestHash)` | Decode the token and validate the request and verdict         |
| Play Integrity Classic  | `requestClassicIntegrityToken(nonce, projectNumber)`                                | Decode the token and validate the issued nonce and verdict    |
| App Attest registration | `generateKey()`, then `attestKey(keyId, clientDataHash)`                            | Validate the attestation and store the public key             |
| App Attest requests     | `generateAssertion(keyId, clientDataHash)`                                          | Verify the signature, fresh challenge, and increasing counter |
| DeviceCheck             | `getDeviceCheckToken()`                                                             | Use Apple's DeviceCheck server API                            |

Your app computes the request hashes and sends the results to your backend. For App Attest, `clientDataHash` must be a base64-encoded, 32-byte SHA-256 digest. Use a fresh server challenge and include the request payload in assertion client data. Persist the `keyId` in your app; the library does not store it for you.

Native failures reject the returned promise. Read the error identifier from `error.code`; `error.message` starts with the same code. See the [API reference](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/docs/device-attestation.md) (written for 1.x; the API is the same) for complete examples, input requirements, error codes, and server verification guidance.

## Limitations

- App Attest is unavailable on the iOS simulator. Use a supported physical device for attestation.
- A token alone does not establish device trust. Your backend must check the provider's response and apply your access policy.
- Handle unsupported devices, network failures, and platform quotas. App Attest is not a jailbreak detector, and attestation is one input to your abuse prevention policy.

## Examples and contributing

- [`example`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example): React Native app.
- [`example-nitro-ui`](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/tree/v2/example-nitro-ui): NitroUI app.

For source setup and tests, see [CONTRIBUTING](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/CONTRIBUTING.md).

## License

MIT

<!-- CI filter check -->
