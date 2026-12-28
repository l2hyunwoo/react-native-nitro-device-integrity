---
description: "Install react-native-nitro-device-integrity, link it with CocoaPods on iOS, and check that the native module loads."
---

# Installation

Install this package only if your server will verify the tokens. You also need to set up your Google and Apple accounts. The package does not need `react-native-nitro-device-info`.

## Requirements

- iOS 14.0 or later, with CocoaPods
- Android API level 24 or later, with the Google Play Store and Google Play services on the device
- `react-native-nitro-modules` 0.35.0 or later, but not 1.0

React Native or Nitro may need a newer iOS or Android version than these. We tested this package with React Native 0.89. There is no web version.

## iOS needs CocoaPods

This package does not support Swift Package Manager (SPM), because `react-native-nitro-modules` 0.x has no `Package.swift`. React Native CLI 21.1.2 sets up SPM in new apps with React Native 0.87 or later. If you create a new app, add `--skip-spm`. If your app already uses SPM, switch it to CocoaPods before you continue:

```sh
npx react-native spm deinit
```

## Install the package

```bash
yarn add react-native-nitro-device-integrity react-native-nitro-modules
cd ios && pod install
```

Android needs no other step. For Expo, follow [Expo setup](/guide/expo-setup) instead.

Then rebuild your native app. Reloading JavaScript is not enough, because the package has native code.

## Check the installation

```ts
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

The iOS Simulator prints `unsupported` and `false`. These values do not tell you whether your account setup is finished. Next, finish the [Google and Apple setup](/guide/platform-setup).

## Coding agents {#coding-agents}

Versions after 0.2.2 come with a [skill](https://agentskills.io) for coding agents and a [`check` command](/guide/platform-setup#check-your-app). The skill matches the installed version. It tells an agent when to use the library, how to protect a request, and which mistakes to avoid.

Agents do not look inside `node_modules`. Run this command to link the skill into your project:

```sh
npx skills sync
```

The command links the skills of all your dependencies into `.agents/skills`. Review them before an agent uses them, and run the command again after you add a package.
