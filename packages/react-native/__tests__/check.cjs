const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { afterEach, beforeEach, test } = require('node:test');

const CLI = join(__dirname, '../bin/cli.js');

let app;
beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), 'nitro-check-'));
});
afterEach(() => rmSync(app, { recursive: true, force: true }));

function run(args, files) {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(app, file)), { recursive: true });
    writeFileSync(join(app, file), content);
  }
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: app,
    encoding: 'utf8',
  });
}

/** Finding locations as `file:line rule`, plus the exit code. */
function check(files) {
  const { status, stdout } = run(['check', '--json'], files);
  const { findings, errors } = JSON.parse(stdout);
  return {
    status,
    errors,
    found: findings.map(({ file, line, rule }) => `${file}:${line} ${rule}`),
  };
}

const SAMPLE =
  "require('@nitro-device-integrity/react-native').createDeviceIntegrity();\n";
const MODULE = `import { createDeviceIntegrity } from '@nitro-device-integrity/react-native';
export const integrity = createDeviceIntegrity();
`;
const ENTITLEMENT =
  '<key>com.apple.developer.devicecheck.appattest-environment</key><string>development</string>';
const attest = 'integrity.attestKey(keyId, hash);';

test('reports App Attest calls without the entitlement', () => {
  const app = { 'src/integrity.ts': MODULE, 'src/sign.ts': attest };
  assert.deepEqual(check({ ...app, 'ios/App/App.entitlements': '<dict/>' }), {
    status: 1,
    errors: [],
    found: ['ios/App/App.entitlements:null missing-app-attest-entitlement'],
  });
  assert.deepEqual(
    check({ 'ios/App/App.entitlements': ENTITLEMENT }).found,
    []
  );
});

test('reads the Expo plugin option', () => {
  const config = (appAttest) =>
    JSON.stringify({
      expo: {
        plugins: [['@nitro-device-integrity/react-native', { appAttest }]],
      },
    });
  const app = { 'src/integrity.ts': MODULE, 'src/sign.ts': attest };
  assert.deepEqual(check({ ...app, 'app.json': config(false) }).found, [
    'app.json:null missing-app-attest-entitlement',
  ]);
  assert.deepEqual(check({ 'app.json': config(true) }).found, []);
});

test('says when there is no iOS project to read', () => {
  const { status, found } = check({
    'integrity.ts': MODULE,
    'sign.ts': attest,
  });
  assert.equal(status, 0);
  assert.deepEqual(found, ['sign.ts:1 app-attest-entitlement-unknown']);
});

test('reports a token request without a prepared provider', () => {
  const app = {
    'a.ts': MODULE,
    'b.ts': 'integrity.requestIntegrityToken(hash);',
  };
  assert.deepEqual(check(app).found, ['b.ts:1 provider-not-prepared']);
  assert.deepEqual(
    check({ 'c.ts': "integrity.prepareStandardProvider('1');" }).found,
    []
  );
});

test('reports verification in the app, but not on a server', () => {
  const url =
    'https://playintegrity.googleapis.com/v1/com.app:decodeIntegrityToken';
  const { status, found } = check({
    'app.ts': `import 'react-native';\nfetch(\`${url}\`);`,
    'server/verify.ts': `import express from 'express';\nfetch('${url}');`,
  });
  assert.equal(status, 1);
  assert.deepEqual(found, [
    'app.ts:2 verified-in-app',
    'server/verify.ts:2 verifier-location-unknown',
  ]);
});

test('reports an app that requests nothing to verify', () => {
  assert.deepEqual(
    check({ 'a.ts': `${MODULE}if (integrity.isSupported) unlock();` }).found,
    ['a.ts:2 nothing-to-verify']
  );
});

test('ignores the same method names in other code', () => {
  const { found } = check({
    'crypto.ts': 'crypto.subtle.generateKey(a, b, c);',
    'other.ts': 'sdk.attestKey(keyId, hash);',
  });
  assert.deepEqual(found, []);
});

test('finds the instance under any name', () => {
  for (const [i, code] of [
    "import { DeviceIntegrityModule as di } from '@nitro-device-integrity/react-native'; di.requestIntegrityToken(h);",
    "import { createDeviceIntegrity as create } from '@nitro-device-integrity/react-native'; create().requestIntegrityToken(h);",
    "import * as DI from '@nitro-device-integrity/react-native'; DI.createDeviceIntegrity().requestIntegrityToken(h);",
  ].entries()) {
    const file = `case-${i}.ts`;
    const { found } = check({ [file]: code });
    assert.deepEqual(found, [`${file}:1 provider-not-prepared`]);
    rmSync(join(app, file));
  }
});

test("follows an instance through the app's own module", () => {
  const app = {
    'lib.ts': "export * from '@nitro-device-integrity/react-native';",
    'a.ts': `import { DeviceIntegrityModule } from './lib';
DeviceIntegrityModule.requestIntegrityToken(h);`,
  };
  assert.deepEqual(check(app).found, ['a.ts:2 provider-not-prepared']);
});

test('does not take an Expo option from a comment', () => {
  const { found } = check({
    'integrity.ts': MODULE,
    'sign.ts': attest,
    'app.config.ts':
      '// TODO: turn on appAttest\nexport default { plugins: [] };',
  });
  assert.deepEqual(found, [
    'app.config.ts:null missing-app-attest-entitlement',
  ]);
});

test('accepts an Expo option from a variable', () => {
  const { found } = check({
    'integrity.ts': MODULE,
    'sign.ts': attest,
    'app.config.mjs':
      "const appAttest = true; export default { plugins: [['@nitro-device-integrity/react-native', { appAttest }]] };",
  });
  assert.deepEqual(found, []);
});

test('changes no file and prints a place and a fix', () => {
  const { stdout } = run(['check'], { 'a.js': SAMPLE });
  assert.match(stdout, /^a\.js:\d+:\d+ {2}\w+ {2}[\w-]+\n {2}.+\n {2}Fix: .+/);
  assert.deepEqual(readdirSync(app), ['a.js']);
  assert.equal(readFileSync(join(app, 'a.js'), 'utf8'), SAMPLE);
});

test('exits with 2 when it cannot finish', () => {
  assert.equal(run(['check', 'missing'], {}).status, 2);
  assert.equal(run(['check', '--fix'], {}).status, 2);
  assert.equal(run([], {}).status, 2);
  const { status, errors } = check({ 'broken.js': `${SAMPLE}\nconst = ;` });
  assert.equal(status, 2);
  assert.equal(errors[0].file, 'broken.js');
});
