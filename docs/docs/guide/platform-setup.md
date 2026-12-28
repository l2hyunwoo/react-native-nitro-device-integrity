---
description: "Link a Google Cloud project for Play Integrity, and add the App Attest capability to your Apple app."
---

# Google and Apple Setup

Tokens are issued only after you set up your developer accounts and app.

## Android (Play Integrity)

1. Create/select a **Google Cloud** project and enable the Play Integrity API.
2. Link it in **Play Console** → *Play Integrity API*.
3. Pass that **Cloud project number** to `prepareStandardProvider` /
   `requestClassicIntegrityToken`.
4. On your server, set up the Google service account (or response-encryption keys).

## iOS (App Attest / DeviceCheck)

1. Add the **App Attest** capability to your app target (Xcode → Signing &
   Capabilities), which adds the
   `com.apple.developer.devicecheck.appattest-environment` entitlement.
2. Use a **bundle identifier you own** and set your Development Team.
3. For DeviceCheck server queries, create a DeviceCheck `.p8` key in the Apple
   Developer portal.

> [!NOTE]
> **The library configures none of this**
>
> All of the above lives in your developer accounts and app target. The library
> cannot set it up — it only issues tokens once your app is configured.

## Check your app {#check-your-app}

Run this in the folder that has `ios` or `app.json`. It only reads files.

```sh
npx react-native-nitro-device-integrity check
```

| Rule | Problem |
| --- | --- |
| `missing-app-attest-entitlement` | The app calls App Attest, but the iOS project has no entitlement. |
| `provider-not-prepared` | The app requests a Standard token but never calls `prepareStandardProvider()`. |
| `verified-in-app` | App code calls Google's or Apple's verification server. Only your server may do this. |
| `verifier-location-unknown` | A file calls the verification server, but the check cannot see whether it is app or server code (`info`). |
| `app-attest-entitlement-unknown` | The app calls App Attest, but there is no iOS project or Expo config in this folder (`info`). |
| `nothing-to-verify` | The app never requests a token, attestation, or assertion. |

The check cannot see your server, Play Console, or the Apple Developer portal. Add `--json` for tools. The exit code is 1 for errors and 2 if the check did not finish. The check does not open `build`, `dist`, or symbolic links.
