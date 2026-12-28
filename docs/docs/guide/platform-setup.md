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
