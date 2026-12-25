// Smoke runner for scripts/smoke.sh nitro-ui. Same inputs and verdict rules as
// the React Native runner (example/src/smoke/SmokeApp.tsx).
import { useEffect, useState } from 'react';
import { Platform } from 'nitro-ui-core';
import { Text, View } from 'nitro-ui-renderer';
import {
  DeviceIntegrityModule,
  type DeviceIntegrity,
} from '@nitro-device-integrity/nitro-ui';
import type { HybridObject } from 'nitro-core';

type Member = Exclude<keyof DeviceIntegrity, keyof HybridObject>;

const CALL_TIMEOUT_MS = 5000;
// Keeps each log line below the iOS unified-log and logcat truncation limits.
const CHUNK = 800;
// A valid base64 SHA-256 digest (32 zero bytes).
const HASH = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

type Case = {
  args: readonly unknown[];
  // The documented `error.code` per platform. Simulators and emulators have no
  // App Attest, DeviceCheck or Play Integrity backend, so every call fails.
  // null = an error without a documented code, which must arrive unchanged.
  code: { android: RegExp | null; ios: RegExp | null };
};

const UNSUPPORTED = /^UNSUPPORTED_PLATFORM$/;
const both = (code: RegExp | null) => ({ android: code, ios: code });
// Nitro rejects a wrong argument type synchronously, before the native method runs.
const WRONG_TYPE: Case = { args: [1, 2], code: both(null) };
const HASH_CASES: readonly Case[] = [
  { args: ['smoke-key', HASH], code: both(UNSUPPORTED) },
  {
    args: ['smoke-key', 'not valid base64!!'],
    code: { android: UNSUPPORTED, ios: /^INVALID_BASE64$/ },
  },
  {
    args: ['smoke-key', 'AA=='],
    code: { android: UNSUPPORTED, ios: /^INVALID_INPUT$/ },
  },
  WRONG_TYPE,
];
const INVALID_NUMBER = {
  android: /^CLOUD_PROJECT_NUMBER_IS_INVALID$/,
  ios: UNSUPPORTED,
};

// null = property read; array = method calls with these fixed arguments.
// Record<Member, ...> makes TypeScript reject a missing or unknown member.
// '1' passes the local check, so the Play Integrity SDK reports its own numeric
// error; which one depends on the emulator's Play services.
const MEMBERS: Record<Member, readonly Case[] | null> = {
  attestKey: HASH_CASES,
  generateAssertion: HASH_CASES,
  generateKey: [{ args: [], code: both(UNSUPPORTED) }],
  getDeviceCheckToken: [
    {
      args: [],
      code: {
        android: UNSUPPORTED,
        ios: /^(UNSUPPORTED_PLATFORM|FEATURE_UNSUPPORTED)$/,
      },
    },
  ],
  isSupported: null,
  prepareStandardProvider: [
    { args: ['0'], code: INVALID_NUMBER },
    { args: ['not-a-number'], code: INVALID_NUMBER },
    {
      args: ['1'],
      code: { android: /^STANDARD_INTEGRITY_ERROR_-\d+$/, ios: UNSUPPORTED },
    },
  ],
  providerType: null,
  requestClassicIntegrityToken: [
    { args: ['smoke-nonce', '0'], code: INVALID_NUMBER },
    {
      args: ['c21va2Utbm9uY2Utc21va2U', '1'],
      code: { android: /^CLASSIC_INTEGRITY_ERROR_-\d+$/, ios: UNSUPPORTED },
    },
    WRONG_TYPE,
  ],
  requestIntegrityToken: [
    {
      args: [HASH],
      code: { android: /^PROVIDER_NOT_PREPARED$/, ios: UNSUPPORTED },
    },
  ],
};

function stableJson(value: unknown): string {
  return (
    JSON.stringify(value, (_key, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]])
          )
        : v
    ) ?? 'null'
  );
}

let pass = 0;
let fail = 0;

function report(
  item: string,
  mode: 'sync' | 'async',
  ok: boolean,
  ms: number,
  payload: unknown
) {
  if (ok) pass++;
  else fail++;
  const json = stableJson(payload);
  console.info(
    `SMOKE nitro-ui ${item} ${mode} ${ok ? 'ok' : 'fail'} ${ms.toFixed(2)} ${json.slice(0, CHUNK)}`
  );
  for (let i = CHUNK; i < json.length; i += CHUNK) {
    console.info(`SMOKE+ nitro-ui ${item} ${json.slice(i, i + CHUNK)}`);
  }
}

class SmokeTimeout extends Error {}

const firstLine = (e: unknown) =>
  (e instanceof Error ? e.message : String(e)).split('\n')[0];

function checkError(e: unknown, expected: RegExp | null) {
  const { message, code, cause } = e as Error & {
    code?: unknown;
    cause?: unknown;
  };
  const ok =
    !(e instanceof SmokeTimeout) &&
    e instanceof Error &&
    (expected === null
      ? code === undefined
      : typeof code === 'string' &&
        expected.test(code) &&
        message.startsWith(`${code}: `) &&
        firstLine(cause)!.includes(`${code}: `));
  return { ok, code, message, cause: cause && firstLine(cause) };
}

async function runCase(name: Member, { args, code }: Case) {
  const target = DeviceIntegrityModule as unknown as Record<
    string,
    (...a: readonly unknown[]) => Promise<unknown>
  >;
  const expected = code[Platform.OS as 'android' | 'ios'];
  let mode = 'sync';
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const promise = target[name]!(...args);
    mode = 'async';
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new SmokeTimeout(`timeout after ${CALL_TIMEOUT_MS}ms`)),
        CALL_TIMEOUT_MS
      );
    });
    const value = await Promise.race([promise, timeout]);
    return { mode, ok: false, value };
  } catch (e) {
    return { mode, ...checkError(e, expected) };
  } finally {
    clearTimeout(timer);
  }
}

async function callMember(name: Member) {
  const cases = MEMBERS[name];
  const start = performance.now();
  if (cases === null) {
    try {
      const value = DeviceIntegrityModule[name];
      report(name, 'sync', true, performance.now() - start, { value });
    } catch (e) {
      report(name, 'sync', false, performance.now() - start, {
        error: firstLine(e),
      });
    }
    return;
  }
  const results = [];
  for (const item of cases) results.push(await runCase(name, item));
  report(
    name,
    'async',
    results.every((r) => r.ok),
    performance.now() - start,
    results
  );
}

export default function SmokeApp() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    (async () => {
      for (const name of Object.keys(MEMBERS).sort() as Member[]) {
        await callMember(name);
      }
      console.info(`SMOKE DONE pass=${pass} fail=${fail}`);
      setDone(true);
    })();
  }, []);
  return (
    <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>SMOKE {done ? 'done' : 'running'}</Text>
    </View>
  );
}
