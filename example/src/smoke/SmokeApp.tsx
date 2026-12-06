// Smoke runner for scripts/smoke.sh. Metro serves this instead of src/App when
// started with NITRO_SMOKE=1 (see metro.config.js); the normal app is unchanged.
import { useEffect, useState } from 'react';
import { Platform, Text } from 'react-native';
import {
  DeviceIntegrityModule,
  type DeviceIntegrity,
} from 'react-native-nitro-device-integrity';
import type { HybridObject } from 'react-native-nitro-modules';

type Member = Exclude<keyof DeviceIntegrity, keyof HybridObject<{}>>;

const CALL_TIMEOUT_MS = 5000;
// Keeps each log line below the iOS unified-log and logcat truncation limits.
const CHUNK = 800;
// A valid base64 SHA-256 digest (32 zero bytes).
const HASH = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

// null = property read; array = method call with these fixed arguments.
// Record<Member, ...> makes TypeScript reject a missing or unknown member.
// '0' fails the cloud project number check before any network call, so the
// Play Integrity results do not depend on the emulator's Play services.
const MEMBERS: Record<Member, readonly unknown[] | null> = {
  attestKey: ['smoke-key', HASH],
  generateAssertion: ['smoke-key', HASH],
  generateKey: [],
  getDeviceCheckToken: [],
  isSupported: null,
  prepareStandardProvider: ['0'],
  providerType: null,
  requestClassicIntegrityToken: ['smoke-nonce', '0'],
  requestIntegrityToken: [HASH],
};

// Documented rejections that count as ok, per platform. Simulators and
// emulators have no App Attest, DeviceCheck or Play Integrity backend.
const unsupported = /\bUNSUPPORTED_PLATFORM: /;
const EXPECTED_ERRORS: Record<Member, Partial<Record<string, RegExp>>> = {
  attestKey: { android: unsupported, ios: unsupported },
  generateAssertion: { android: unsupported, ios: unsupported },
  generateKey: { android: unsupported, ios: unsupported },
  getDeviceCheckToken: {
    android: unsupported,
    ios: /\b(UNSUPPORTED_PLATFORM|FEATURE_UNSUPPORTED): /,
  },
  isSupported: {},
  prepareStandardProvider: {
    android: /\bCLOUD_PROJECT_NUMBER_IS_INVALID: /,
    ios: unsupported,
  },
  providerType: {},
  requestClassicIntegrityToken: {
    android: /\bCLOUD_PROJECT_NUMBER_IS_INVALID: /,
    ios: unsupported,
  },
  requestIntegrityToken: {
    android: /\bPROVIDER_NOT_PREPARED: /,
    ios: unsupported,
  },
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
  console.log(
    `SMOKE rn ${item} ${mode} ${ok ? 'ok' : 'fail'} ${ms.toFixed(2)} ${json.slice(0, CHUNK)}`
  );
  for (let i = CHUNK; i < json.length; i += CHUNK) {
    console.log(`SMOKE+ rn ${item} ${json.slice(i, i + CHUNK)}`);
  }
}

// First line only: Android errors carry a stack trace.
const errorMessage = (e: unknown) =>
  (e instanceof Error ? e.message : String(e)).split('\n')[0]!;

class SmokeTimeout extends Error {}

function reportError(
  name: Member,
  mode: 'sync' | 'async',
  ms: number,
  e: unknown
) {
  const error = errorMessage(e);
  const expected = EXPECTED_ERRORS[name][Platform.OS];
  const ok = !!expected && !(e instanceof SmokeTimeout) && expected.test(error);
  report(name, mode, ok, ms, {
    error,
    ...(ok ? { expectedError: true } : {}),
  });
}

async function callMember(name: Member) {
  const args = MEMBERS[name];
  const target = DeviceIntegrityModule as unknown as Record<string, unknown>;
  const start = performance.now();
  let value: unknown;
  try {
    value =
      args === null
        ? target[name]
        : (target[name] as (...a: unknown[]) => unknown)(...args);
  } catch (e) {
    reportError(name, 'sync', performance.now() - start, e);
    return;
  }
  if (!(value instanceof Promise)) {
    report(name, 'sync', true, performance.now() - start, { value });
    return;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new SmokeTimeout(`timeout after ${CALL_TIMEOUT_MS}ms`)),
      CALL_TIMEOUT_MS
    );
  });
  try {
    const resolved = await Promise.race([value, timeout]);
    report(name, 'async', true, performance.now() - start, { value: resolved });
  } catch (e) {
    reportError(name, 'async', performance.now() - start, e);
  } finally {
    clearTimeout(timer);
  }
}

export default function SmokeApp() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    (async () => {
      for (const name of Object.keys(MEMBERS).sort() as Member[]) {
        await callMember(name);
      }
      console.log(`SMOKE DONE pass=${pass} fail=${fail}`);
      setDone(true);
    })();
  }, []);
  return (
    <Text style={{ marginTop: 80, textAlign: 'center' }}>
      SMOKE {done ? 'done' : 'running'}
    </Text>
  );
}
