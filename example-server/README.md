# Example server

[English](README.md) | [한국어](README-ko.md)

A small Node.js server that verifies the results of `@nitro-device-integrity/react-native` and tells the app what to do after a failure. It covers Play Integrity (Standard and Classic) and App Attest.

It is an example. It keeps challenges and keys in memory, so they are lost when it stops.

Automated tests use real Apple attestations and simulated Google answers. The server has not yet run against Google's servers or with a real device.

## Run it

```sh
yarn install
yarn test

GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
ANDROID_PACKAGE_NAME=com.example.app \
APPLE_TEAM_ID=ABCDE12345 \
IOS_BUNDLE_ID=com.example.app \
yarn start
```

| Variable | Meaning |
|---|---|
| `GOOGLE_APPLICATION_CREDENTIALS` | Key file of a service account in the Google Cloud project that your app uses |
| `ANDROID_PACKAGE_NAME`, `IOS_BUNDLE_ID`, `APPLE_TEAM_ID` | Your app |
| `APP_ATTEST_ENVIRONMENT` | `production` (default) or `development`. Apps that you install from Xcode use `development`. |
| `REQUIRE_PLAY_LICENSE` | `true` also refuses accounts that did not get the app from Google Play |
| `HOST`, `PORT` | `127.0.0.1` and `8787` by default |

## Requests

All requests are `POST` with a JSON body.

| Path | Body | Answer |
|---|---|---|
| `/challenge` | `{}` | `{ challenge }` for one request, valid for 5 minutes |
| `/app-attest/challenge` | `{}` | `{ challenge }` for one new key, valid for a day |
| `/app-attest/keys` | `{ keyId, attestation, challenge }` | `{ ok: true }` or a failure |
| `/protected` | `{ clientData, proof }` | `{ ok: true, result }` or a failure |

`clientData` is the exact JSON text that the app hashed: `{ challenge, payload }`. A failure is `{ ok: false, action, reason? }`. See [the list of failures](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/server-verification#failures).

The app side is [`example/src/protectedRequest.ts`](../example/src/protectedRequest.ts).

## Check with real accounts and devices

`src/verify.mjs` checks the demo app on a real device. It reads secrets only from your computer and never prints tokens or keys.

Put these in `~/.config/nitro-device-integrity`, readable only by you (`chmod 600`):

- `play-service-account.json`: key file of the service account.
- `upload.jks`: Android upload key with the alias `upload`. Its password is in the macOS keychain item `nitro-device-integrity-upload`.

### Android

1. Build the bundle, upload it to the internal testing track, and install the app from Google Play. For later uploads, use a higher version code.

   ```sh
   node src/verify.mjs bundle --version-code 1
   ```

2. Connect the device with USB, forward the port, and start the server.

   ```sh
   adb reverse tcp:8787 tcp:8787
   node src/verify.mjs android
   ```

3. In the _With a server_ section of the app, enter the Cloud project number and tap _Run all checks_.
4. Wait a minute, because Google limits Classic requests. Turn on airplane mode, tap _Run offline check_, and turn airplane mode off after a few seconds.
5. Uninstall the app. Build the same app with `node src/verify.mjs apk`, install it with `adb install`, start the server with `node src/verify.mjs android --sideloaded`, and tap _Run all checks_.

### iOS

1. Install the demo app on an iPhone from Xcode in the Release configuration.
2. Start the server with your team ID. It accepts connections from your local network until you stop it.

   ```sh
   node src/verify.mjs ios --team-id ABCDE12345
   ```

3. Enter the URL that it prints and tap _Run all checks_. Then do the offline check as on Android.

For a TestFlight build, add `--distributed`.

Each run prints a table and saves it next to the secrets as `report-*.json`. `FAIL` means that a real result differs from the documented one.
