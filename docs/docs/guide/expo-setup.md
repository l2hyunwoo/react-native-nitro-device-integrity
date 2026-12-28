---
description: "Add the App Attest entitlement to an Expo app with the config plugin of @nitro-device-integrity/react-native."
---

# Expo Setup

We have not tested 2.x with Expo yet.

> [!WARNING]
> **Expo SDK 58 uses CocoaPods on iOS by default**
>
> Version 2.x does not support CocoaPods. It needs Swift Package Manager (SPM),
> which Expo SDK 58 offers only [as a preview](https://expo.dev/changelog/sdk-58). If your iOS app uses CocoaPods,
> use [version 0.x](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/guide/expo-setup).

Use an [Expo development build](https://docs.expo.dev/develop/development-builds/introduction/) or EAS Build. Expo Go does not include this native module.

```bash
npx expo install @nitro-device-integrity/react-native@next react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 nitro-core@1.0.0-nightly.145.g8bde43445887
```

If you use App Attest, add the config plugin to your app config. It adds the entitlement, which is the app's permission to use App Attest, to your iOS app.

```json
{
  "expo": {
    "plugins": [
      [
        "@nitro-device-integrity/react-native",
        {
          "appAttest": true
        }
      ]
    ]
  }
}
```

Make a new development build after you install the package or change the plugin options.

| Option | Default | Effect |
| --- | --- | --- |
| `appAttest` | `false` | Adds the iOS `com.apple.developer.devicecheck.appattest-environment` entitlement with the value `development`. |

You can keep the value `development` for release builds. Apps from TestFlight or the App Store ignore it and always use the production environment.

> [!WARNING]
> **Also turn on App Attest in the Apple Developer portal**
>
> The plugin cannot turn on the App Attest capability of your App ID. Turn on
> **App Attest** for your App ID in the Apple Developer portal, or let EAS or
> Xcode automatic signing do it. Without it, you cannot sign the app or install it
> on a device. The install error has the code `0xE8008016`.

Play Integrity (Android) and DeviceCheck (iOS) work without the config plugin, because they need no entitlement or permission. Play Integrity needs only the `cloudProjectNumber` that you pass in your code.

Next, finish the [Google and Apple setup](/guide/platform-setup).
