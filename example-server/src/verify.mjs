/**
 * Verifies the library with real accounts and a real device. See README.md.
 *
 *   node src/verify.mjs bundle  --version-code 1     Signed bundle for Google Play
 *   node src/verify.mjs apk                          Same app for `adb install`
 *   node src/verify.mjs android [--sideloaded]       Server for "Run all checks"
 *   node src/verify.mjs ios     --team-id ID [--distributed]    Same, on your local network
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir, hostname, userInfo } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createAppAttest } from './app-attest.mjs';
import { createChallenges, KEY_CHALLENGE_TTL_MS } from './challenges.mjs';
import { createHttpServer, routesOf } from './http.mjs';
import { createDecoder } from './play-integrity.mjs';
import { createService } from './service.mjs';
import { compare, verdictSummary } from './expected-results.mjs';

const APP_ID = 'nitrodeviceintegrity.demo';
const PORT = 8787;
const SECRETS =
  process.env.INTEGRITY_SECRETS_DIR ??
  join(homedir(), '.config/nitro-device-integrity');
const KEYCHAIN_ITEM = 'nitro-device-integrity-upload';
const androidRoot = fileURLToPath(
  new URL('../../example/android', import.meta.url)
);

const { positionals, values: options } = parseArgs({
  allowPositionals: true,
  options: {
    'version-code': { type: 'string', default: '1' },
    'team-id': { type: 'string' },
    'sideloaded': { type: 'boolean', default: false },
    'distributed': { type: 'boolean', default: false },
  },
});

function fail(message) {
  console.error(message);
  process.exit(1);
}

function secretFile(name) {
  const path = join(SECRETS, name);
  if (!existsSync(path)) fail(`Missing file: ${path}`);
  if (statSync(path).mode & 0o077) {
    fail(`Other users can read ${path}. Run: chmod 600 "${path}"`);
  }
  return path;
}

function buildAndroid(task, output) {
  const keystore = secretFile('upload.jks');
  let password;
  try {
    password = execFileSync(
      'security',
      [
        'find-generic-password',
        '-a',
        userInfo().username,
        '-s',
        KEYCHAIN_ITEM,
        '-w',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trimEnd();
  } catch {
    fail(`Cannot read the keychain item ${KEYCHAIN_ITEM}`);
  }
  const signing = {
    'android.injected.signing.store.file': keystore,
    'android.injected.signing.store.password': password,
    'android.injected.signing.key.alias': 'upload',
    'android.injected.signing.key.password': password,
    'android.injected.version.code': options['version-code'],
  };
  // Environment variables, because other users can see command arguments.
  const env = { ...process.env };
  for (const [name, value] of Object.entries(signing)) {
    env[`ORG_GRADLE_PROJECT_${name}`] = value;
  }
  const { status } = spawnSync('./gradlew', [task, '--no-daemon'], {
    cwd: androidRoot,
    env,
    stdio: 'inherit',
  });
  if (status !== 0) fail('The build failed');
  console.log(`\nCreated ${join(androidRoot, 'app/build/outputs', output)}`);
}

function startServer(platform) {
  if (platform === 'ios' && !options['team-id']) fail('Add --team-id');
  const mode = options.sideloaded ? 'sideloaded' : platform;
  const environment = options.distributed ? 'production' : 'development';
  const app = {
    teamIdentifier: options['team-id'],
    bundleIdentifier: APP_ID,
  };
  const serverResults = [];

  if (platform === 'android') {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = secretFile(
      'play-service-account.json'
    );
  }
  const decode = createDecoder(APP_ID);
  const appAttest = createAppAttest({ ...app, environment });
  const otherServer = createAppAttest({
    ...app,
    environment: options.distributed ? 'development' : 'production',
  });

  const service = createService({
    challenges: createChallenges(),
    keyChallenges: createChallenges({ ttlMs: KEY_CHALLENGE_TTL_MS }),
    appAttest: {
      ...appAttest,
      register(key) {
        let actual = 'accepted';
        try {
          otherServer.register(key);
        } catch (error) {
          actual = error.action;
        }
        serverResults.push({
          name: 'server for the other environment',
          actual,
        });
        appAttest.register(key);
      },
    },
    play: {
      packageName: APP_ID,
      decode: async (token) => {
        const payload = await decode(token);
        console.log('Google verdict:', verdictSummary(payload));
        return payload;
      },
    },
  });

  const report = ({ results }) => {
    const rows = compare(mode, [...results, ...serverResults.splice(0)]);
    console.table(rows);
    const failed = rows.filter((row) => row.result === 'FAIL').length;
    const path = join(SECRETS, `report-${mode}-${Date.now()}.json`);
    mkdirSync(SECRETS, { recursive: true, mode: 0o700 });
    writeFileSync(
      path,
      `${JSON.stringify({ mode, environment, rows }, null, 2)}\n`
    );
    console.log(`${failed} unexpected results. Saved ${path}`);
    return { failed };
  };

  const host = platform === 'ios' ? '0.0.0.0' : '127.0.0.1';
  createHttpServer({ ...routesOf(service), '/report': report }).listen(
    PORT,
    host,
    () => {
      console.log(
        platform === 'ios'
          ? `Type this server URL in the app: http://${hostname()}:${PORT}`
          : `Run: adb reverse tcp:${PORT} tcp:${PORT}`
      );
      console.log('Then tap "Run all checks". Press Ctrl+C to stop.');
    }
  );
}

switch (positionals[0]) {
  case 'bundle':
    buildAndroid(':app:bundleRelease', 'bundle/release/app-release.aab');
    break;
  case 'apk':
    buildAndroid(':app:assembleRelease', 'apk/release/app-release.apk');
    break;
  case 'android':
  case 'ios':
    startServer(positionals[0]);
    break;
  default:
    fail('Use one of: bundle, apk, android, ios');
}
