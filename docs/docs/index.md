---
layout: home
title: Device attestation for React Native
home:
  title: "Don't trust.\nAttest. 🛡️"
  lead: Get Play Integrity, App Attest, and DeviceCheck tokens in React Native. This library gets the tokens on the device, and your server verifies them to check that a request came from your real app.
  install: |-
    npm install @nitro-device-integrity/react-native@next \
      react-native-nitro-modules@1.0.0-nightly.145.g8bde43445887 \
      nitro-core@1.0.0-nightly.145.g8bde43445887
  mascot: { width: 334, height: 900 }
  actions:
    - { text: Install the library, link: /guide/installation }
    - { text: See how it works, link: /guide/how-it-works }
  tasksTitle: What do you want to do?
  tasks:
    - text: Protect a request on Android
      link: /guide/play-integrity
      details: Get a Play Integrity token that contains the hash of your request.
    - text: Protect a request on iOS
      link: /guide/app-attest
      details: Register an App Attest key once, then sign each request.
    - text: Verify tokens on your server
      link: /guide/server-verification
      details: Create the keys your server needs, then check each token.
    - text: Set up Google and Apple accounts
      link: /guide/platform-setup
      details: Link a Google Cloud project and turn on the App Attest capability.
    - text: Install in an Expo app
      link: /guide/expo-setup
      details: The config plugin adds the App Attest entitlement.
    - text: Handle a failed call
      link: /api/errors
      details: Read error.action to see what to do next, and error.code to see what went wrong.
---

<LibraryHome>

<div>

## Each platform has its own calls

Check `providerType` first, because Android and iOS use different methods. This is the Android call:

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider(projectNumber);
  const token = await integrity.requestIntegrityToken(requestHash);
}
```

`projectNumber` is your Google Cloud project number, and `requestHash` is a hash of the request that you protect. Your app cannot read the token. Only your server can get a verdict from it.

</div>

| Method | Platform | Your server checks |
| --- | --- | --- |
| Play Integrity Standard | Android | Request hash and verdict |
| Play Integrity Classic | Android | One-time value (nonce) from your server, and verdict |
| App Attest | iOS | Signature, one-time value (challenge) from your server, and counter |
| DeviceCheck | iOS | Two bits of device state from Apple |

</LibraryHome>
