---
layout: home
title: Device attestation for React Native
home:
  title: "Don't trust.\nAttest. 🛡️"
  lead: Get Play Integrity, App Attest, and DeviceCheck tokens in React Native. The library issues tokens on the device, and your server verifies them.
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
      details: Bind a Play Integrity token to the hash of your request.
    - text: Protect a request on iOS
      link: /guide/app-attest
      details: Register an App Attest key once, then sign each request.
    - text: Verify tokens on your server
      link: /guide/server-verification
      details: Check the request details first, then apply your policy to the verdict.
    - text: Set up Google and Apple accounts
      link: /guide/platform-setup
      details: Link a Google Cloud project and turn on the App Attest capability.
    - text: Install in an Expo app
      link: /guide/expo-setup
      details: The config plugin adds the App Attest entitlement.
    - text: Handle a failed call
      link: /api/errors
      details: Read the reason from error.code.
---

<LibraryHome>

<div>

## Each platform has its own calls

Check the provider first. The tokens are opaque, so the app cannot read a verdict from them.

```ts
import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';

const integrity = createDeviceIntegrity();

if (integrity.providerType === 'playIntegrity') {
  await integrity.prepareStandardProvider(projectNumber);
  const token = await integrity.requestIntegrityToken(requestHash);
}
```

</div>

| Flow | Platform | Your server checks |
| --- | --- | --- |
| Play Integrity Standard | Android | Request hash and verdict |
| Play Integrity Classic | Android | Issued nonce and verdict |
| App Attest | iOS | Signature, challenge, and counter |
| DeviceCheck | iOS | Two bits of device state from Apple |

</LibraryHome>
