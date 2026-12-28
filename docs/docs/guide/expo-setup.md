---
description: "Add the App Attest entitlement to an Expo app with the config plugin of react-native-nitro-device-integrity."
---

# Expo Setup

Use an [Expo development build](https://docs.expo.dev/develop/development-builds/introduction/) or EAS Build. Expo Go does not include this native module.

```bash
npx expo install react-native-nitro-device-integrity react-native-nitro-modules
```

If you use App Attest, add the config plugin to your app config. It adds the entitlement, which is the app's permission to use App Attest, to your iOS app.

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-nitro-device-integrity",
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
