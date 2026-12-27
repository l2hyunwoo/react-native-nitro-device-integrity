/**
 * Runs every success and failure that a real device and real accounts can
 * produce, and lists what happened. `example-server/src/verify.mjs` knows the
 * expected results.
 */

import {
  isIntegrityError,
  type DeviceIntegrity,
} from '@nitro-device-integrity/react-native';
import {
  createProtectedRequest,
  type ProtectedRequestOptions,
  type Reply,
} from './protectedRequest';

/** `accepted`, or the action and the reason of the failure. */
export type CheckResult = { name: string; actual: string };

async function outcome(work: () => Promise<unknown>): Promise<string> {
  try {
    const value = await work();
    const reply = value as Partial<Reply> | undefined;
    if (reply?.ok !== false) return 'accepted';
    return [reply.action, reply.reason].filter(Boolean).join(' ');
  } catch (error) {
    if (isIntegrityError(error)) return `${error.action} ${error.reason}`;
    return `Error: ${error instanceof Error ? error.message : String(error)}`;
  }
}

/** Google wants URL-safe base64 for a nonce. */
const nonceFrom = (hash: string) =>
  hash.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

export async function runServerChecks(
  options: ProtectedRequestOptions
): Promise<CheckResult[]> {
  const { integrity, post, sha256Base64, cloudProjectNumber } = options;
  const results: CheckResult[] = [];
  const check = async (name: string, work: () => Promise<unknown>) => {
    results.push({ name, actual: await outcome(work) });
  };
  const newClientData = async (payload: string) =>
    JSON.stringify({
      challenge: (await post<{ challenge: string }>('/challenge', {}))
        .challenge,
      payload,
    });

  let sent: { proof?: { keyId?: string } } = {};
  const send = createProtectedRequest({
    ...options,
    post: (path, body) => {
      if (path === '/protected' && 'proof' in body) sent = body as typeof sent;
      return post(path, body);
    },
  });

  await check('first request', () => send('item-42'));
  await check('second request', () => send('item-43'));
  // Without a proof, the server refuses these requests for another reason.
  if (sent.proof) {
    await check('same request again', () => post('/protected', sent));
    await check('changed request', async () =>
      post('/protected', {
        ...sent,
        clientData: await newClientData('item-44'),
      })
    );
  }

  if (integrity.providerType === 'appAttest') {
    const hash = await sha256Base64('item-45');
    await check('unknown key', () =>
      integrity.generateAssertion(`${'A'.repeat(43)}=`, hash)
    );
    const keyId = sent.proof?.keyId;
    if (keyId) {
      await check('key attested twice', () => integrity.attestKey(keyId, hash));
    }
    await check('DeviceCheck token', () => integrity.getDeviceCheckToken());
    return results;
  }

  const classic = (nonce: string, project = cloudProjectNumber) =>
    integrity.requestClassicIntegrityToken(nonce, project);
  const nonce = nonceFrom(await sha256Base64('item-45'));
  await check('Classic request', async () => {
    const clientData = await newClientData('item-45');
    const token = await classic(nonceFrom(await sha256Base64(clientData)));
    return post('/protected', {
      clientData,
      proof: { type: 'play-classic', token },
    });
  });
  await check('short nonce', () => classic('AAAA'));
  await check('nonce that is not base64', () => classic('!'.repeat(44)));
  await check('wrong project number', () => classic(nonce, '1'));
  await check('long request hash', () =>
    integrity.requestIntegrityToken('A'.repeat(501))
  );
  return results;
}

/** Google allows an app only a few Classic requests per minute. */
const ONLINE_CHECK_DELAY_MS = 15_000;
const ONLINE_CHECKS = 20;

/** Start this in airplane mode. Then turn airplane mode off while it waits. */
export async function runOfflineChecks(
  {
    integrity,
    sha256Base64,
    cloudProjectNumber,
  }: Pick<
    ProtectedRequestOptions,
    'integrity' | 'sha256Base64' | 'cloudProjectNumber'
  >,
  wait: (ms: number) => Promise<void>
): Promise<CheckResult[]> {
  const call = await offlineCall(
    integrity,
    await sha256Base64('offline'),
    cloudProjectNumber
  );
  const offline = await outcome(call);
  let online = offline;
  for (let i = 0; i < ONLINE_CHECKS && online.startsWith('retry'); i++) {
    await wait(ONLINE_CHECK_DELAY_MS);
    online = await outcome(call);
  }
  return [
    { name: 'offline', actual: offline },
    { name: 'same call after going online', actual: online },
  ];
}

async function offlineCall(
  integrity: DeviceIntegrity,
  hash: string,
  cloudProjectNumber: string
): Promise<() => Promise<unknown>> {
  if (integrity.providerType !== 'appAttest') {
    return () =>
      integrity.requestClassicIntegrityToken(
        nonceFrom(hash),
        cloudProjectNumber
      );
  }
  const keyId = await integrity.generateKey();
  return () => integrity.attestKey(keyId, hash);
}
