---
name: nitro-device-integrity
description: Protect server requests from modified apps with Play Integrity, App Attest, or DeviceCheck through @nitro-device-integrity/react-native. Use to set up attestation, sign requests, or find why a token or key call fails.
license: MIT
---

# Nitro Device Integrity

This file describes the installed version. Types and JSDoc are in `src/DeviceIntegrity.nitro.ts` of this package.

## When to use it

- A server must check that a request comes from the real app on a real device, and the team can add verification to that server.

## When to use something else

- No server will verify the tokens: do not install this. A token that nobody verifies protects nothing.
- Expo apps can use `@expo/app-integrity`. Apps with Firebase can use App Check, which also verifies for you. Use this package when those do not fit.
- This is not a jailbreak or root detector, and it has no "is this device safe" result.
- The app must stay on CocoaPods or on `react-native-nitro-modules` 0.x: use the stable package, `react-native-nitro-device-integrity`.
- Expo Go and web do not work.
- NitroUI apps use `@nitro-device-integrity/nitro-ui`, which has the same API.

## Set up

1. Install `@nitro-device-integrity/react-native@next`, `react-native-nitro-modules`, and `nitro-core`. Use the exact Nitro versions from this package's `peerDependencies`. This version is a prerelease.
2. iOS needs Swift Package Manager and a deployment target of 16.0 or later. Set the target first. Then run `npx react-native spm update`, or `npx react-native spm add --deintegrate` if the app uses CocoaPods. The second command removes CocoaPods from the app, so ask the user first. Every native dependency needs a `Package.swift`.
3. Android with React Native 0.89 needs temporary C++ flags in `android/build.gradle`. Without them the build fails with `folly/folly-config.h file not found`. Copy them from the [installation guide](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/guide/installation#react-native-089-on-android).
4. App Attest: add the App Attest capability to the app target in Xcode. In Expo, add `["@nitro-device-integrity/react-native", { "appAttest": true }]` to `plugins`. Both also need App Attest turned on for the App ID in the Apple Developer portal.
5. Play Integrity: link a Google Cloud project in Play Console and pass its **project number** (a string of digits, not the project ID).
6. Rebuild the native app.

You cannot do the portal and console steps from code. Tell the user which ones remain.

## Protect a request

Create the instance once. The package does not hash, so the app supplies a helper. This one uses `expo-crypto`, which you install separately:

```ts
import { CryptoDigestAlgorithm, CryptoEncoding, digestStringAsync } from 'expo-crypto'
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'

const integrity = createDeviceIntegrity()
const base64Sha256 = (text: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, text, { encoding: CryptoEncoding.BASE64 })
```

Android, with a Standard token:

```ts
await integrity.prepareStandardProvider(cloudProjectNumber) // once per session
const token = await integrity.requestIntegrityToken(await base64Sha256(request))
```

iOS, with App Attest:

```ts
const keyId = await integrity.generateKey() // one key for each user account on a device; save it
const attestation = await integrity.attestKey(keyId, await base64Sha256(serverChallenge)) // once per key
const clientData = JSON.stringify({ challenge: freshChallenge, payload })
const assertion = await integrity.generateAssertion(keyId, await base64Sha256(clientData)) // every request
```

Your server does the rest. If you can edit the server, write all of it, for both platforms. Use a maintained App Attest library instead of your own certificate and CBOR code. If you cannot edit the server, tell the user that this part is missing:

- **Play Integrity:** decode the token with Google's `decodeIntegrityToken` API. Check the package name, the time, the `requestHash`, and then the verdicts.
- **App Attest, once per key:** check the certificate chain to Apple's root, the challenge, the app ID, and a counter of 0. Store the public key.
- **App Attest, every request:** check the signature, that the challenge is unused, and that the counter increased.

## Common mistakes

- **Trusting `isSupported`.** It means that the API is available, not that the device is trusted.
- **Verifying in the app.** The app must not call Google's or Apple's verification servers or hold their keys.
- **Passing plain text as a hash.** The package does not hash. `clientDataHash` must be base64 of the 32-byte SHA-256 digest, not base64 of a hex string.
- **Sending different bytes than you hashed.** Send the same `clientData` string to the server.
- **Losing the `keyId`.** The package does not store it. Keys do not survive a reinstall. On `INVALID_KEY`, generate and attest a new key.
- **Allowing the request when a call fails.** Every method can reject. Check the error with `isIntegrityError(error)` and follow `error.action`. Let the server decide what an unverified request may do.
- **Testing App Attest on the simulator.** `providerType` is `unsupported` there. Use a physical device.
- **Changing the `development` entitlement for release.** iOS uses the production environment for TestFlight and App Store builds. Development builds need the development environment on the server.

## Upgrade from react-native-nitro-device-integrity 0.x

Replace the package, the imports, and the name in the Expo `plugins`, then follow the setup steps. The API is the same.

## Check the app

```sh
npx -p @nitro-device-integrity/react-native nitro-device-integrity check --json
```

Run it in the folder that has `ios` or `app.json`. It reports a missing App Attest entitlement, a missing `prepareStandardProvider()`, verification calls inside the app, and apps that never request a token. It only reads files. It cannot see your server or the developer portals. Exit code 1 means errors, and 2 means that the check did not finish.

Docs: https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ (plain text for agents: `llms.txt`)
