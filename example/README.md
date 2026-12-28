# Integrity Demo App

[English](README.md) | [한국어](README-ko.md)

This React Native app shows how to use [`@nitro-device-integrity/react-native`](../packages/react-native):
Play Integrity on Android, and App Attest and DeviceCheck on iOS.

The app **issues** attestation tokens and shows them on screen (truncated). The
_With a server_ section sends requests to [`example-server`](../example-server),
which verifies them. See the
[API documentation](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/server-verification)
for the server-side verification guide.

## What it shows

- `providerType` / `isSupported` for the current device.
- **Android**: enter your Cloud project number → _Prepare provider_ →
  _Request integrity token_ (Play Integrity Standard).
- **iOS**: _Generate key_ → _Attest key_ → _Generate assertion_ (App Attest),
  plus a _DeviceCheck token_ button.
- **With a server**: a protected request that follows `error.action` and the
  server's answer (`src/protectedRequest.ts`), and checks for real devices.
- Graceful errors when the device/setup is unsupported (e.g. iOS Simulator).

`clientDataHash` / `requestHash` are computed in-app with a self-contained
SHA-256 (`src/utils/hash.ts`) — no native crypto dependency.

## Running the app

From the repository root, install the dependencies and build the package. On iOS, also set up the Swift packages before the first build:

```bash
yarn
yarn prepare
yarn example spm      # iOS only
```

Then run the app:

```bash
yarn example ios      # iOS (real device required for App Attest)
yarn example android  # Android (needs Google Play Services)
```

From this directory:

```bash
yarn ios
yarn android
```

After you change the `.nitro.ts` API in `packages/core`, run `yarn materialize` and
`yarn nitrogen` from the repository root.

## Setup required for real tokens

You get real tokens only after you finish this setup. Until then, each button
shows an error that tells what is missing.

### iOS (App Attest)

- Open `ios/NitroDeviceIntegrityDemo.xcodeproj`, select the target →
  _Signing & Capabilities_.
- Set your **Development Team** and a **bundle identifier you own** (App Attest
  does not work with a placeholder bundle ID).
- The **App Attest** capability is pre-wired via
  `NitroDeviceIntegrityDemo.entitlements`
  (`com.apple.developer.devicecheck.appattest-environment = development`).
- Run on a **real device** — App Attest is unsupported in the Simulator.

### Android (Play Integrity)

- In the **Play Console**, select your app, and go to _Protected with Play_.
- Next to _Play Integrity API_, select _Get started_, then _Link Cloud project_,
  and choose a **Google Cloud** project. Linking also turns on the API.
- Enter that **Cloud project number** in the app's input field.
- Run on a device with **Google Play Services** (most physical devices;
  emulators with Play Store).

## Device tests

Install workspace dependencies and prepare the integrity package as described in [CONTRIBUTING](../CONTRIBUTING.md#tests).

1. Select an existing simulator (`xcrun simctl list devices available`), or a running emulator or connected Android device (`adb devices`).
2. Install a **Debug** demo app on that same device. For iOS:

   ```sh
   yarn example ios --mode Debug --simulator "<simulator name>" --no-packager
   ```

   For Android, use `yarn example android --device "<serial>" --no-packager`.

3. From the repository root, name the device and run the harness for that platform. The harness stops with instructions if you do not name one:

   ```sh
   SIM_DEVICE="<simulator name>" SIM_OS="<iOS version>" yarn example test:e2e:ios
   # Or, for Android:
   ANDROID_SERIAL="<serial>" yarn example test:e2e:android
   ```

The harness starts Metro. A Release app uses bundled JavaScript and cannot load these harness tests. Tests cover availability, invalid hash inputs, and native promise rejections across the JavaScript bridge. Simulator results confirm client behavior; real-device attestation and backend verification need separate checks.

## Production integration

The step-by-step sections use fixed sample challenges and do not verify tokens. Production apps must get fresh, one-time challenges from their server and verify the issued results before accepting protected actions. See the [attestation API and server verification guide](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/server-verification).
