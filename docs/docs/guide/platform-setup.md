---
description: "Link a Google Cloud project for Play Integrity, and add the App Attest capability to your Apple app."
---

# Google and Apple Setup

You get tokens only after you set up your developer accounts and your app. The library cannot do these steps for you.

## Android (Play Integrity)

1. Open the [Google Play Console](https://play.google.com/console/developers), select your app, and go to **Protected with Play**.
2. Next to **Play Integrity API**, select **Get started**. Then select **Link Cloud project**, and choose the Google Cloud project to use. Linking also turns on the Play Integrity API for that project.
3. Copy the **project number** of that Google Cloud project. It has only digits and is not the project ID. Pass it as a string to `prepareStandardProvider` or `requestClassicIntegrityToken`.
4. Create a service account in the same Google Cloud project. Your server uses it to ask Google to decode the tokens. See [the steps](/guide/server-verification#create-a-service-account).

If your app is not on Google Play, turn on the Play Integrity API in the [Google Cloud console](https://console.cloud.google.com/marketplace/product/google/playintegrity.googleapis.com) instead of steps 1 and 2, and use that project in steps 3 and 4. You also need [your own condition for the app verdict](/guide/server-verification#outside-google-play) on your server.

The menu names are from Google's [setup guide](https://developer.android.com/google/play/integrity/setup).

## iOS (App Attest / DeviceCheck)

Both APIs need an App ID that is registered to your team.

1. In Xcode, select your app target and open **Signing & Capabilities**. Set your team and a **bundle identifier that you own**.
2. For App Attest, add the **App Attest** capability there. Xcode adds the `com.apple.developer.devicecheck.appattest-environment` entitlement, which is the app's permission to use App Attest.
3. For DeviceCheck, create a private key in the Apple Developer portal. Your server uses it to call Apple. See [the steps](/guide/server-verification#create-a-devicecheck-key).

In an Expo app, use the [config plugin](/guide/expo-setup) for step 2.

During development, App Attest makes keys for Apple's development environment. Apps from TestFlight or the App Store always use the production environment. A key works in only one of them, so [your server must know which one to accept](/guide/server-verification#app-attest-ios).

## Check your app {#check-your-app}

In versions after 2.0.0-next.3, a command finds common mistakes in your app. Run it in the folder that has `ios` or `app.json`. It only reads files.

```sh
npx -p @nitro-device-integrity/react-native nitro-device-integrity check
```

| Rule | Problem |
| --- | --- |
| `missing-app-attest-entitlement` | The app calls App Attest, but the iOS project does not have the entitlement. |
| `provider-not-prepared` | The app requests a Standard token but never calls `prepareStandardProvider()`. |
| `verified-in-app` | App code calls Google's or Apple's verification server. Only your server may do this. |
| `verifier-location-unknown` | A file calls the verification server, but the check cannot see whether it is app or server code (`info`). |
| `app-attest-entitlement-unknown` | The app calls App Attest, but there is no iOS project or Expo config in this folder (`info`). |
| `nothing-to-verify` | The app never requests a token, attestation, or assertion. |

The command reads only the files in this folder, and it does not open `build`, `dist`, or symbolic links. Check your server, the Play Console, and the Apple Developer portal yourself.

To read the result with another tool, add `--json`. The exit code is 1 if there are errors, and 2 if the check did not finish.
