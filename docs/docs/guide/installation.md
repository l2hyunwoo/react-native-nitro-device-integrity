---
description: "Install react-native-nitro-device-integrity, link it with CocoaPods on iOS, and check that the native module loads."
---

# Installation

This package is separate from `react-native-nitro-device-info`. It adds Play Integrity, App Attest, and DeviceCheck to your app, and it needs setup in your Google and Apple accounts. Install it only if your server will verify the tokens.

```bash
yarn add react-native-nitro-device-integrity react-native-nitro-modules
cd ios && pod install
```

The package sets iOS 14.0+ and Android API 24+ as native minimums. Its Nitro and React Native dependencies can raise these minimums. Play Integrity requires Google Play Services. DeviceCheck exists from iOS 11, but this package does not support installing on iOS 11.

Rebuild your native app after installation. There is no web entry point. For Expo, see [Expo setup](/guide/expo-setup).

## iOS needs CocoaPods

Swift Package Manager (SPM) is not supported, because `react-native-nitro-modules` 0.x has no `Package.swift`. New React Native 0.89 apps use SPM by default. Create the app with `--skip-spm`, or switch an existing app to CocoaPods:

```sh
npx react-native spm deinit
cd ios && pod install
```

## Coding agents {#coding-agents}

Versions after 0.2.2 contain a `check` command and a [skill](https://agentskills.io) for coding agents. The skill matches the installed version: when to use the library, how to protect a request, and common mistakes. Agents do not look inside `node_modules`, so link it into your project:

```sh
npx skills sync
```

This links the skills of all your dependencies into `.agents/skills`. Review them before use. Run the command again after you add a package.

## Check the installation

```ts
import { createDeviceIntegrity } from 'react-native-nitro-device-integrity';

const integrity = createDeviceIntegrity();

console.log(integrity.providerType); // 'playIntegrity', 'appAttest', or 'unsupported'
console.log(integrity.isSupported);
```

The iOS simulator prints `unsupported` and `false`. These values do not confirm your account setup. Next, finish the [Google and Apple setup](/guide/platform-setup).
