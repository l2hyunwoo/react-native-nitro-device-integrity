# Installation

This package adds Play Integrity, App Attest, and DeviceCheck to your app, and it needs setup in your Google and Apple accounts. Install it only if your server will verify the tokens.

Version 2.x is a prerelease under the `next` npm dist-tag. It has one package for React Native apps and one for NitroUI apps. Both have the same TypeScript API.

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

## Install in a React Native app

```sh
yarn add @nitro-device-integrity/react-native@next \
  react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 \
  nitro-core@1.0.0-nightly.145.g8bde43445887
```

Nitro v1 builds iOS through Swift Package Manager (SPM), not CocoaPods. Every native dependency of the app needs a `Package.swift`.

1. Set the iOS deployment target of the app to 16.0 or later. Do this first, because the SPM setup copies the target.
2. Set up the Swift packages from the app directory:

```sh
# The app uses CocoaPods:
npx react-native spm add --deintegrate
# The app already uses SPM:
npx react-native spm update
```

React Native CLI 20 finds the iOS project through `ios/Podfile`, so keep that file, even if it is empty. CLI 21 does not need it.

Android needs Google Play Services. Rebuild your native app after installation. There is no web entry point. For Expo, see [Expo setup](/guide/expo-setup).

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

To avoid this step, use React Native 0.88 (tested with 0.88.2). iOS and 0.x do not need it. Expo apps generate `android/build.gradle`, and this step has not been tested with Expo.

## Install in a NitroUI app

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

The package declares its Android context initializer (`nitroUI.android.activityInitializer`), and `nitro-ui prepare` registers it. If your Android host starts JavaScript outside `NitroActivity`, call `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)` before JavaScript starts. Without a context, methods that need it reject with an error that names this fix, and `isSupported` returns `false`.

The NitroUI package does not import React Native. Its two synchronous members, `isSupported` and `providerType`, each took less than 16 ms on an iOS simulator and an Android emulator.

## Upgrade from 0.x

1. Replace `react-native-nitro-device-integrity` with `@nitro-device-integrity/react-native`, and install the Nitro versions above.
2. Change the import path. The TypeScript API is the same.
3. Follow the iOS and Android steps above, and rebuild the app.

Stay on 0.x if your app uses `react-native-nitro-modules` 0.x or CocoaPods.

## Coding agents {#coding-agents}

Versions after 2.0.0-next.3 contain a `check` command and a [skill](https://agentskills.io) for coding agents. The skill matches the installed version: when to use the library, common mistakes, and how to migrate. Agents do not look inside `node_modules`, so link it into your project:

```sh
npx skills sync
```

This links the skills of all your dependencies into `.agents/skills`. Review them before use. Run the command again after you add a package.

## Check the installation

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // or '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

The iOS simulator prints `unsupported` and `false`. These values do not confirm your account setup. Next, finish the [Google and Apple setup](/guide/platform-setup).
