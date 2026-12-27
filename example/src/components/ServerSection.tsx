/**
 * Sends protected requests to the server in `example-server`.
 */

import { useMemo, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { DeviceIntegrity } from '@nitro-device-integrity/react-native';
import { createProtectedRequest } from '../protectedRequest';
import {
  runOfflineChecks,
  runServerChecks,
  type CheckResult,
} from '../serverChecks';
import { sha256Base64 } from '../utils/hash';
import { ResultCard, type ResultState } from './ResultCard';

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export function ServerSection({ integrity }: { integrity: DeviceIntegrity }) {
  // `adb reverse tcp:8787 tcp:8787` makes localhost work on Android.
  const [serverUrl, setServerUrl] = useState(
    Platform.OS === 'android' ? 'http://localhost:8787' : ''
  );
  const [cloudProjectNumber, setCloudProjectNumber] = useState('');
  const [state, setState] = useState<ResultState>({ status: 'idle' });

  const options = useMemo(
    () => ({
      integrity,
      sha256Base64,
      cloudProjectNumber,
      post: async <T,>(path: string, body: object): Promise<T> => {
        const response = await fetch(`${serverUrl}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        return response.json();
      },
    }),
    [integrity, serverUrl, cloudProjectNumber]
  );
  // One sender for all requests, because it remembers the attested key.
  const send = useMemo(() => createProtectedRequest(options), [options]);

  const run = async (work: () => Promise<ResultState>) => {
    setState({ status: 'loading' });
    try {
      setState(await work());
    } catch (error) {
      setState({ status: 'error', value: String(error) });
    }
  };

  const sendRequest = async (): Promise<ResultState> => {
    const reply = await send('item-42');
    return reply.ok
      ? { status: 'success', value: reply.result }
      : { status: 'error', value: `${reply.action} ${reply.reason ?? ''}` };
  };

  const report = async (results: CheckResult[]): Promise<ResultState> => {
    const lines = results.map(({ name, actual }) => `${name}: ${actual}`);
    const { failed } = await options.post<{ failed?: number }>('/report', {
      results,
    });
    lines.push(
      failed === undefined
        ? 'Start the server with verify.mjs to compare the results.'
        : `Unexpected results: ${failed}`
    );
    return {
      status: failed === 0 ? 'success' : 'error',
      value: lines.join('\n'),
    };
  };

  const busy =
    state.status === 'loading' ||
    serverUrl === '' ||
    (Platform.OS === 'android' && cloudProjectNumber === '');
  const buttons: [string, () => Promise<ResultState>][] = [
    ['Send protected request', sendRequest],
    [
      'Run all checks',
      async () => report(await runServerChecks({ ...options, wait })),
    ],
    [
      'Run offline check (airplane mode)',
      async () => report(await runOfflineChecks(options, wait)),
    ],
  ];

  return (
    <View style={styles.section}>
      <Text style={styles.title}>With a server</Text>
      <Text style={styles.hint}>
        Start example-server on your computer first. Its README tells you how.
      </Text>
      <TextInput
        style={styles.input}
        placeholder="http://my-mac.local:8787"
        value={serverUrl}
        onChangeText={(text) => setServerUrl(text.trim())}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {Platform.OS === 'android' && (
        <TextInput
          style={styles.input}
          placeholder="Google Cloud project number"
          value={cloudProjectNumber}
          onChangeText={(text) => setCloudProjectNumber(text.trim())}
          keyboardType="number-pad"
        />
      )}
      {buttons.map(([label, work]) => (
        <TouchableOpacity
          key={label}
          style={[styles.button, busy && styles.disabled]}
          disabled={busy}
          onPress={() => run(work)}
        >
          <Text style={styles.buttonText}>{label}</Text>
        </TouchableOpacity>
      ))}
      <ResultCard title="Server answer" state={state} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  title: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  hint: { fontSize: 12, color: '#888', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    color: '#1a1a1a',
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  disabled: { backgroundColor: '#b9c7d6' },
  buttonText: { color: 'white', fontSize: 15, fontWeight: '600' },
});
