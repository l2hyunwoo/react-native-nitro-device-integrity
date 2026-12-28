---
description: "Install @nitro-device-integrity/react-native, link it with Swift Package Manager on iOS, and check that the native module loads."
---

# Installation

Install this package only if your server will verify the tokens. You also need to set up your Google and Apple accounts.

Version 2.x is a prerelease under the `next` npm dist-tag. There is one package for React Native apps and one for NitroUI apps. Both have the same TypeScript API.

## Requirements {#versions}

| Package (2.x)  | Nitro (exact version)                   | Host                     | iOS   | Android |
| -------------- | --------------------------------------- | ------------------------ | ----- | ------- |
| `react-native` | `1.0.0-nightly.145.g8bde43445887`       | React Native `>=0.88.0`  | 16.0+ | API 24+ |
| `nitro-ui`     | `1.0.0-alpha.nightly.137.gd4793c40b8b8` | NitroUI `>=0.8.0 <0.9.0` | 16.0+ | API 24+ |

Nitro v1 is an alpha. Use the exact Nitro version from the table. The two packages need different versions because each NitroUI release works with only one.

Android devices need the Google Play Store and Google Play services. There is no web version.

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

For Expo, read [Expo setup](/guide/expo-setup) first.

### iOS

Nitro v1 builds iOS through Swift Package Manager (SPM), not CocoaPods. Every native dependency of the app needs a `Package.swift`. To check a dependency, look for that file in its folder in `node_modules`.

1. Set the iOS deployment target of the app to 16.0 or later. Do this first, because the SPM setup copies the target.
2. Set up the Swift packages from the app directory:

```sh
# The app uses CocoaPods:
npx react-native spm add --deintegrate
# The app already uses SPM:
npx react-native spm update
```

React Native CLI 20 finds the iOS project through `ios/Podfile`, so keep that file, even if it is empty. CLI 21 does not need it.

### React Native 0.89 on Android

If you use React Native 0.89, Android needs one temporary step. The current Nitro v1 nightlies do not set the C++ flags that React Native 0.89 needs, so `react-native-nitro-modules` fails to build with `'folly/folly-config.h' file not found`. Add this to the end of your app's `android/build.gradle`:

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

### Rebuild the app

Rebuild your native app after you install the package. Reloading JavaScript is not enough, because the package has native code.

## Install in a NitroUI app

```sh
bun add @nitro-device-integrity/nitro-ui@next
bunx nitro-ui prepare
```

Then rebuild your app. This package does not need React Native.

On Android, the package needs the app's `Context`. `nitro-ui prepare` sets this up for apps that use `NitroActivity`. If your app starts JavaScript without `NitroActivity`, call `com.margelo.nitro.nitrodeviceintegrity.HostContext.initialize(context)` before JavaScript starts. Otherwise `isSupported` returns `false`, and methods that need the context reject with an error that names this fix.

## Upgrade from 0.x

1. Replace `react-native-nitro-device-integrity` with `@nitro-device-integrity/react-native`, and install the Nitro versions above.
2. Change the import path. The TypeScript API is the same.
3. The iOS and Android setup is different, so follow the steps above. Then rebuild the app.

Stay on 0.x if your app uses `react-native-nitro-modules` 0.x or CocoaPods.

## Check the installation

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'; // or '@nitro-device-integrity/nitro-ui'

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

The iOS Simulator prints `unsupported` and `false`. These values do not tell you whether your account setup is finished. Next, finish the [Google and Apple setup](/guide/platform-setup).

## Coding agents {#coding-agents}

Versions of `@nitro-device-integrity/react-native` after 2.0.0-next.3 come with a [skill](https://agentskills.io) for coding agents and a [`check` command](/guide/platform-setup#check-your-app). The skill matches the installed version. It tells an agent when to use the library, how to protect a request, which mistakes to avoid, and how to upgrade from 0.x.

Agents do not look inside `node_modules`. Run this command to link the skill into your project:

```sh
npx skills sync
```

The command links the skills of all your dependencies into `.agents/skills`. Review them before an agent uses them, and run the command again after you add a package.
