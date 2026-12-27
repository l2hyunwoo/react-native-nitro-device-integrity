/**
 * Sends a request with a proof of integrity to the server in `example-server`,
 * and does what `error.action` or the server's answer tells the app to do.
 *
 * Send one request at a time. Assertions that arrive out of order are rejected.
 */

import {
  isIntegrityError,
  type DeviceIntegrity,
  type IntegrityAction,
} from '@nitro-device-integrity/react-native';

type Action = IntegrityAction | 'new-request';
export type Failure = { ok: false; action: Action; reason?: string };
export type Reply = { ok: true; result: string } | Failure;

type AttestedKey = {
  keyId: string;
  challenge: string;
  /** Kept until the server has it, because a key can be attested only once. */
  attestation?: string;
  registered: boolean;
};

export interface ProtectedRequestOptions {
  integrity: DeviceIntegrity;
  /** POSTs JSON to the example server and returns the JSON answer. */
  post: <T>(path: string, body: object) => Promise<T>;
  sha256Base64: (text: string) => Promise<string>;
  cloudProjectNumber: string;
  wait?: (ms: number) => Promise<void>;
}

/** The first key and one replacement. The count starts again when the app restarts. */
const MAX_FAILED_KEYS = 2;

/** The server can also ask for a wait. These are the values Google recommends. */
const NEW_REQUEST_DELAYS_MS = [5_000, 10_000, 20_000];

const defaultWait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export function createProtectedRequest({
  integrity,
  post,
  sha256Base64,
  cloudProjectNumber,
  wait = defaultWait,
}: ProtectedRequestOptions) {
  // shortcut: a real app keeps the key ID in the Keychain, one key per user.
  let key: AttestedKey | undefined;
  let failedKeys = 0;
  let providerIsReady = false;

  const newChallenge = async () =>
    (await post<{ challenge: string }>('/challenge', {})).challenge;

  return async function send(payload: string): Promise<Reply> {
    let waits = 0;
    let providerWasRenewed = false;

    /** Repeats one library call with the same arguments while it says `retry`. */
    async function call<T>(work: () => Promise<T>): Promise<T> {
      try {
        return await work();
      } catch (error) {
        if (!isIntegrityError(error) || error.action !== 'retry') throw error;
        const delay = error.retryDelaysMs[waits++];
        if (delay === undefined) throw error;
        await wait(delay);
        return call(work);
      }
    }

    async function attestedKey(): Promise<AttestedKey | Failure> {
      if (!key) {
        const keyId = await call(() => integrity.generateKey());
        const { challenge } = await post<{ challenge: string }>(
          '/app-attest/challenge',
          {}
        );
        key = { keyId, challenge, registered: false };
      }
      if (key.registered) return key;
      const { keyId, challenge } = key;
      if (key.attestation === undefined) {
        const hash = await sha256Base64(challenge);
        key.attestation = await call(() => integrity.attestKey(keyId, hash));
      }
      const reply = await post<Reply>('/app-attest/keys', {
        keyId,
        attestation: key.attestation,
        challenge,
      });
      if (!reply.ok) return reply;
      key.registered = true;
      return key;
    }

    async function sendWithProof(): Promise<Reply> {
      if (integrity.providerType === 'appAttest') {
        const ready = await attestedKey();
        if ('ok' in ready) return ready;
        const clientData = JSON.stringify({
          challenge: await newChallenge(),
          payload,
        });
        const hash = await sha256Base64(clientData);
        const assertion = await call(() =>
          integrity.generateAssertion(ready.keyId, hash)
        );
        return post<Reply>('/protected', {
          clientData,
          proof: { type: 'app-attest', keyId: ready.keyId, assertion },
        });
      }

      if (!providerIsReady) {
        await call(() => integrity.prepareStandardProvider(cloudProjectNumber));
        providerIsReady = true;
      }
      const clientData = JSON.stringify({
        challenge: await newChallenge(),
        payload,
      });
      const hash = await sha256Base64(clientData);
      const token = await call(() => integrity.requestIntegrityToken(hash));
      return post<Reply>('/protected', {
        clientData,
        proof: { type: 'play-standard', token },
      });
    }

    async function withoutProof(failure: Failure): Promise<Reply> {
      const reply = await post<Reply>('/protected', {
        clientData: JSON.stringify({ payload }),
      });
      // The first failure tells more than "the request has no proof".
      return reply.ok ? reply : failure;
    }

    if (failedKeys >= MAX_FAILED_KEYS) {
      return withoutProof({ ok: false, action: 'stop' });
    }

    for (;;) {
      let failure: Failure;
      let hasProof = true;
      try {
        const reply = await sendWithProof();
        if (reply.ok) {
          failedKeys = 0;
          return reply;
        }
        failure = reply;
      } catch (error) {
        if (!isIntegrityError(error)) throw error;
        console.warn(`${error.message}\n${error.hint}`);
        failure = { ok: false, action: error.action, reason: error.reason };
        hasProof = false;
      }

      switch (failure.action) {
        case 'new-request': {
          const delay = NEW_REQUEST_DELAYS_MS[waits++];
          if (delay === undefined) return failure;
          await wait(delay);
          break;
        }
        case 'prepare-provider':
          if (providerWasRenewed) return withoutProof(failure);
          providerWasRenewed = true;
          providerIsReady = false;
          break;
        case 'new-key':
          key = undefined;
          // Every new key raises Apple's risk metric for the device.
          if (++failedKeys >= MAX_FAILED_KEYS) {
            return withoutProof({ ...failure, action: 'stop' });
          }
          break;
        case 'ask-user':
          // Google gives a fresh verdict only after a new prepare call.
          providerIsReady = false;
          return failure;
        case 'fix-integration':
          return failure;
        default:
          return hasProof ? failure : withoutProof(failure);
      }
    }
  };
}
