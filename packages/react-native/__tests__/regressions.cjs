const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { createRequire, Module } = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const packageRoot = path.resolve(__dirname, '..');

function loadTypeScript(filename, overrides = {}) {
  const compiled = new Module(filename, module);
  const localRequire = createRequire(filename);
  compiled.filename = filename;
  compiled.require = (id) =>
    overrides[id] ??
    (id.startsWith('.') && !path.extname(id)
      ? loadTypeScript(
          path.resolve(path.dirname(filename), `${id}.ts`),
          overrides
        )
      : localRequire(id));
  compiled._compile(
    ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
      fileName: filename,
    }).outputText,
    filename
  );
  return compiled.exports;
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

// shortcut: state doubles cover async callbacks; use device UI tests for render scheduling.
function demoView(integrity, hash = async () => 'hash') {
  const states = [];
  const generation = { current: 0 };
  let slot = 0;
  const jsx = (type, props) => ({ type, props });
  const { default: App } = loadTypeScript(
    path.resolve(packageRoot, '../../example/src/App.tsx'),
    {
      'react': {
        useMemo: (create) => create(),
        useRef: () => generation,
        useState: (initial) => {
          const index = slot++;
          if (!(index in states)) states[index] = initial;
          return [
            states[index],
            (value) => {
              states[index] = value;
            },
          ];
        },
      },
      'react/jsx-runtime': { jsx, jsxs: jsx },
      'react-native': {
        Platform: { OS: 'ios' },
        StyleSheet: { create: (styles) => styles },
      },
      '@nitro-device-integrity/react-native': {
        createDeviceIntegrity: () => integrity,
        isIntegrityError: () => false,
      },
      './components/ServerSection': { ServerSection: 'ServerSection' },
      './components/ResultCard': { ResultCard: 'ResultCard' },
      './utils/hash': { sha256Base64: hash },
    }
  );
  const nodes = (node) =>
    node && typeof node === 'object'
      ? [node, ...[node.props?.children].flat().flatMap(nodes)]
      : [];
  const section = nodes(App()).find(
    (node) => node.props?.integrity === integrity
  );
  return () => {
    slot = 0;
    const tree = nodes(section.type(section.props));
    return {
      press: (label) => {
        const button = tree.find((node) => node.props?.label === label);
        assert.ok(!button.props.disabled, `${label} is disabled`);
        return button.props.onPress();
      },
      state: (title) =>
        tree.find((node) => node.props?.title === title).props.state,
      assertionDisabled: tree.find(
        (node) => node.props?.label === '3. Generate assertion (per request)'
      ).props.disabled,
    };
  };
}

for (const [method, label] of [
  ['generateKey', '1. Generate key'],
  ['attestKey', '2. Attest key (once)'],
  ['generateAssertion', '3. Generate assertion (per request)'],
]) {
  for (const reject of [false, true]) {
    test(`demo ignores stale ${method} ${reject ? 'failure' : 'success'} after key replacement`, async () => {
      const pending = deferred();
      let keys = 0;
      let calls = 0;
      const integrity = {
        generateKey: () => {
          keys++;
          if (keys === 2 && method === 'generateKey') return pending.promise;
          return Promise.resolve(keys === 1 ? 'old-key' : 'new-key');
        },
        attestKey: () => {
          calls++;
          return method === 'attestKey'
            ? pending.promise
            : Promise.resolve('attestation');
        },
        generateAssertion: () => {
          calls++;
          return pending.promise;
        },
      };
      const view = demoView(integrity);
      await view().press('1. Generate key');
      if (method === 'generateAssertion')
        await view().press('2. Attest key (once)');
      const oldRequest = view().press(label);
      await Promise.resolve();
      if (method !== 'generateKey')
        assert.ok(calls > 0, 'Old native request must be pending');
      await view().press('1. Generate key');
      if (reject) pending.reject(new Error('old request failed'));
      else pending.resolve('old result');
      await oldRequest;
      assert.deepEqual(view().state('generateKey (keyId)'), {
        status: 'success',
        value: 'new-key',
      });
      assert.deepEqual(view().state('attestKey'), { status: 'idle' });
      assert.deepEqual(view().state('generateAssertion'), { status: 'idle' });
      assert.equal(view().assertionDisabled, true);
    });
  }
}

for (const [method, label] of [
  ['attestKey', '2. Attest key (once)'],
  ['generateAssertion', '3. Generate assertion (per request)'],
]) {
  test(`demo does not start stale ${method} after hashing finishes`, async () => {
    const hash = deferred();
    let hashing = false;
    const integrity = {
      generateKey: async () => 'key',
      attestKey: async () => {
        assert.ok(!hashing, 'Stale attestation must not start');
        return 'attestation';
      },
      generateAssertion: async () => {
        assert.fail('Stale assertion must not start');
      },
    };
    const view = demoView(integrity, () =>
      hashing ? hash.promise : Promise.resolve('hash')
    );
    await view().press('1. Generate key');
    if (method === 'generateAssertion')
      await view().press('2. Attest key (once)');
    hashing = true;
    const oldRequest = view().press(label);
    await view().press('1. Generate key');
    hash.resolve('hash');
    await oldRequest;
    assert.deepEqual(view().state('attestKey'), { status: 'idle' });
    assert.deepEqual(view().state('generateAssertion'), { status: 'idle' });
  });
}

function integrityWith(methods) {
  let native;
  // Like Nitro: a new object per call, on a frozen prototype.
  const create = () => (native = Object.create(Object.freeze(methods)));
  const { createDeviceIntegrity } = loadTypeScript(
    path.join(packageRoot, 'src/index.ts'),
    {
      './host': {},
      './DeviceIntegrity.nitro': {
        // Returning an object from a constructor makes `new` yield that object.
        DeviceIntegrity: function () {
          return create();
        },
      },
    }
  );
  const integrity = createDeviceIntegrity();
  return { native, integrity };
}

const javaError = (text) =>
  `java.lang.RuntimeException: ${text}\n\tat com.example.Provider.fail(Provider.kt:123)\n\tat java.lang.Thread.run(Thread.java:1119)\n`;
const nsError = (text, code = 1002) =>
  `Error Domain=DeviceIntegrity Code=${code} "${text}" UserInfo={NSLocalizedDescription=${text}}`;

for (const [platform, native, code, message] of [
  [
    'Android',
    javaError('UNSUPPORTED_PLATFORM: generateKey is only available on iOS.'),
    'UNSUPPORTED_PLATFORM',
    'UNSUPPORTED_PLATFORM: generateKey is only available on iOS.',
  ],
  [
    'Android',
    javaError(
      'STANDARD_INTEGRITY_ERROR_-9: -9: Standard Integrity API error (-9): Binding failed.\nAsk the user to update Play Store.'
    ),
    'STANDARD_INTEGRITY_ERROR_-9',
    'STANDARD_INTEGRITY_ERROR_-9: -9: Standard Integrity API error (-9): Binding failed.\nAsk the user to update Play Store.',
  ],
  [
    'Android',
    javaError('CLASSIC_INTEGRITY_ERROR_-14: -14: Update "Play Store"'),
    'CLASSIC_INTEGRITY_ERROR_-14',
    'CLASSIC_INTEGRITY_ERROR_-14: -14: Update "Play Store"',
  ],
  [
    'iOS',
    nsError('INVALID_BASE64: clientDataHash is not valid base64', 1001),
    'INVALID_BASE64',
    'INVALID_BASE64: clientDataHash is not valid base64',
  ],
  [
    'iOS',
    nsError('UNKNOWN_SYSTEM_FAILURE: The "x" operation failed.', 0),
    'UNKNOWN_SYSTEM_FAILURE',
    'UNKNOWN_SYSTEM_FAILURE: The "x" operation failed.',
  ],
  [
    'iOS',
    nsError('UNKNOWN: DeviceCheck error', -1),
    'UNKNOWN',
    'UNKNOWN: DeviceCheck error',
  ],
  [
    'either',
    'INVALID_KEY: already clean',
    'INVALID_KEY',
    'INVALID_KEY: already clean',
  ],
]) {
  test(`${platform} rejection exposes ${code} as error.code and message prefix`, async () => {
    const cause = new Error(native);
    const { integrity } = integrityWith({
      generateKey: () => Promise.reject(cause),
    });
    await assert.rejects(integrity.generateKey(), (error) => {
      assert.ok(error instanceof Error);
      assert.equal(error.code, code);
      assert.equal(error.message, message);
      assert.equal(error.cause, cause);
      return true;
    });
  });
}

test('synchronous native exceptions get the same error.code', () => {
  const { integrity } = integrityWith({
    attestKey() {
      throw new Error(
        `DeviceIntegrity.attestKey(...): ${nsError('INVALID_INPUT: 32 bytes', 1003)}`
      );
    },
  });
  assert.throws(() => integrity.attestKey('key', ''), {
    code: 'INVALID_INPUT',
    message: 'INVALID_INPUT: 32 bytes',
  });
});

test('errors without a documented code are the original object', async () => {
  for (const cause of [
    new Error('Error Domain=NSURLErrorDomain Code=-1009 "Offline"'),
    new Error(javaError('SOMETHING_ELSE: x')),
    new Error('got UNKNOWN: x'),
    'not an Error',
  ]) {
    const { integrity } = integrityWith({
      generateKey: () => Promise.reject(cause),
      attestKey() {
        throw cause;
      },
    });
    await assert.rejects(integrity.generateKey(), (error) => error === cause);
    assert.throws(
      () => integrity.attestKey('key', ''),
      (error) => error === cause
    );
    assert.equal(cause.code, undefined);
  }
});

const RETRY = [5_000, 10_000, 20_000];

async function rejection(method, message) {
  const { integrity } = integrityWith({
    [method]: () => Promise.reject(new Error(message)),
  });
  return integrity[method]('a', 'b').then(
    () => assert.fail(`${method} must reject`),
    (error) => error
  );
}

// Every constant of the Play Integrity SDK version in build.gradle, from
// `javap -constants` on StandardIntegrityErrorCode and IntegrityErrorCode.
const PLAY_SDK_VERSION = '1.6.0';
const PLAY_ERRORS = {
  STANDARD: [
    [0, 'UNKNOWN', 'unknown'],
    [-1, 'API_NOT_AVAILABLE', 'unknown'],
    [-2, 'PLAY_STORE_NOT_FOUND', 'ask-user'],
    [-3, 'NETWORK_ERROR', 'retry'],
    [-5, 'APP_NOT_INSTALLED', 'stop'],
    [-6, 'PLAY_SERVICES_NOT_FOUND', 'ask-user'],
    [-7, 'APP_UID_MISMATCH', 'stop'],
    [-8, 'TOO_MANY_REQUESTS', 'retry'],
    [-9, 'CANNOT_BIND_TO_SERVICE', 'ask-user'],
    [-12, 'GOOGLE_SERVER_UNAVAILABLE', 'retry'],
    [-14, 'PLAY_STORE_VERSION_OUTDATED', 'ask-user'],
    [-15, 'PLAY_SERVICES_VERSION_OUTDATED', 'ask-user'],
    [-16, 'CLOUD_PROJECT_NUMBER_IS_INVALID', 'fix-integration'],
    [-17, 'REQUEST_HASH_TOO_LONG', 'fix-integration'],
    [-18, 'CLIENT_TRANSIENT_ERROR', 'retry'],
    [-19, 'INTEGRITY_TOKEN_PROVIDER_INVALID', 'prepare-provider'],
    [-100, 'INTERNAL_ERROR', 'retry'],
    [-4, 'UNKNOWN', 'unknown'],
    [-999, 'UNKNOWN', 'unknown'],
  ],
  CLASSIC: [
    [0, 'UNKNOWN', 'unknown'],
    [-1, 'API_NOT_AVAILABLE', 'unknown'],
    [-2, 'PLAY_STORE_NOT_FOUND', 'ask-user'],
    [-3, 'NETWORK_ERROR', 'retry'],
    [-4, 'PLAY_STORE_ACCOUNT_NOT_FOUND', 'ask-user'],
    [-5, 'APP_NOT_INSTALLED', 'stop'],
    [-6, 'PLAY_SERVICES_NOT_FOUND', 'ask-user'],
    [-7, 'APP_UID_MISMATCH', 'stop'],
    [-8, 'TOO_MANY_REQUESTS', 'retry'],
    [-9, 'CANNOT_BIND_TO_SERVICE', 'ask-user'],
    [-10, 'NONCE_TOO_SHORT', 'fix-integration'],
    [-11, 'NONCE_TOO_LONG', 'fix-integration'],
    [-12, 'GOOGLE_SERVER_UNAVAILABLE', 'retry'],
    [-13, 'NONCE_IS_NOT_BASE64', 'fix-integration'],
    [-14, 'PLAY_STORE_VERSION_OUTDATED', 'ask-user'],
    [-15, 'PLAY_SERVICES_VERSION_OUTDATED', 'ask-user'],
    [-16, 'CLOUD_PROJECT_NUMBER_IS_INVALID', 'fix-integration'],
    [-17, 'CLIENT_TRANSIENT_ERROR', 'retry'],
    [-100, 'INTERNAL_ERROR', 'retry'],
    [-18, 'UNKNOWN', 'unknown'],
    [-19, 'UNKNOWN', 'unknown'],
  ],
};

for (const [api, rows] of Object.entries(PLAY_ERRORS)) {
  const method =
    api === 'STANDARD'
      ? 'requestIntegrityToken'
      : 'requestClassicIntegrityToken';
  for (const [number, reason, action] of rows) {
    const code = `${api}_INTEGRITY_ERROR_${number}`;
    test(`${code} tells the app to ${action}`, async () => {
      const error = await rejection(method, javaError(`${code}: ${number}: x`));
      assert.equal(error.code, code);
      assert.equal(error.reason, reason);
      assert.equal(error.action, action);
      assert.deepEqual(
        error.retryDelaysMs,
        action === 'retry' ? RETRY : undefined
      );
      assert.ok(error.hint.length > 0);
    });
  }
}

test('the tested Play error codes belong to the SDK version in use', () => {
  const gradle = readFileSync(
    path.join(packageRoot, 'android/build.gradle'),
    'utf8'
  );
  assert.equal(
    /com\.google\.android\.play:integrity:([\d.]+)/.exec(gradle)?.[1],
    PLAY_SDK_VERSION,
    'Compare the SDK constants with PLAY_ERRORS, then update PLAY_SDK_VERSION'
  );
});

// [method, code, native error number, reason, action]
for (const [method, code, number, reason, action] of [
  ['attestKey', 'SERVER_UNAVAILABLE', 4, 'SERVER_UNAVAILABLE', 'retry'],
  ['attestKey', 'INVALID_KEY', 3, 'INVALID_KEY', 'new-key'],
  ['attestKey', 'INVALID_INPUT', 2, 'INVALID_INPUT', 'new-key'],
  [
    'attestKey',
    'UNKNOWN_SYSTEM_FAILURE',
    0,
    'UNKNOWN_SYSTEM_FAILURE',
    'new-key',
  ],
  ['attestKey', 'UNKNOWN', 9, 'UNKNOWN', 'new-key'],
  ['attestKey', 'FEATURE_UNSUPPORTED', 1, 'FEATURE_UNSUPPORTED', 'stop'],
  ['attestKey', 'INVALID_INPUT', 1003, 'INVALID_INPUT', 'fix-integration'],
  ['attestKey', 'INVALID_BASE64', 1001, 'INVALID_BASE64', 'fix-integration'],
  ['attestKey', 'UNSUPPORTED_PLATFORM', 1002, 'UNSUPPORTED_PLATFORM', 'stop'],
  [
    'generateAssertion',
    'SERVER_UNAVAILABLE',
    4,
    'SERVER_UNAVAILABLE',
    'unknown',
  ],
  ['generateAssertion', 'INVALID_KEY', 3, 'INVALID_KEY', 'new-key'],
  ['generateAssertion', 'INVALID_INPUT', 2, 'INVALID_INPUT', 'fix-integration'],
  [
    'generateAssertion',
    'INVALID_INPUT',
    1003,
    'INVALID_INPUT',
    'fix-integration',
  ],
  [
    'generateAssertion',
    'UNKNOWN_SYSTEM_FAILURE',
    0,
    'UNKNOWN_SYSTEM_FAILURE',
    'unknown',
  ],
  ['generateAssertion', 'UNKNOWN', 9, 'UNKNOWN', 'unknown'],
  [
    'generateAssertion',
    'FEATURE_UNSUPPORTED',
    1,
    'FEATURE_UNSUPPORTED',
    'stop',
  ],
  [
    'generateAssertion',
    'INVALID_BASE64',
    1001,
    'INVALID_BASE64',
    'fix-integration',
  ],
  ...['generateKey', 'getDeviceCheckToken'].flatMap((name) => [
    [name, 'SERVER_UNAVAILABLE', 4, 'SERVER_UNAVAILABLE', 'unknown'],
    [name, 'INVALID_KEY', 3, 'INVALID_KEY', 'unknown'],
    [name, 'INVALID_INPUT', 2, 'INVALID_INPUT', 'unknown'],
    [name, 'UNKNOWN_SYSTEM_FAILURE', 0, 'UNKNOWN_SYSTEM_FAILURE', 'unknown'],
    [name, 'UNKNOWN', 9, 'UNKNOWN', 'unknown'],
    [name, 'FEATURE_UNSUPPORTED', 1, 'FEATURE_UNSUPPORTED', 'stop'],
    [name, 'UNSUPPORTED_PLATFORM', 1002, 'UNSUPPORTED_PLATFORM', 'stop'],
  ]),
]) {
  test(`${method} ${code} (${number}) tells the app to ${action}`, async () => {
    const error = await rejection(method, nsError(`${code}: x`, number));
    assert.equal(error.code, code);
    assert.equal(error.reason, reason);
    assert.equal(error.action, action);
    assert.deepEqual(
      error.retryDelaysMs,
      action === 'retry' ? RETRY : undefined
    );
    assert.ok(error.hint.length > 0);
  });
}

test('library checks on Android tell the app what to do', async () => {
  for (const [method, code, action] of [
    [
      'prepareStandardProvider',
      'CLOUD_PROJECT_NUMBER_IS_INVALID',
      'fix-integration',
    ],
    ['requestIntegrityToken', 'PROVIDER_NOT_PREPARED', 'prepare-provider'],
    ['generateKey', 'UNSUPPORTED_PLATFORM', 'stop'],
  ]) {
    const error = await rejection(method, javaError(`${code}: x`));
    assert.equal(error.reason, code);
    assert.equal(error.action, action);
  }
});

test('an error without a code gets an action but no made-up cause', async () => {
  const offline = 'Error Domain=NSURLErrorDomain Code=-1009 "Offline"';
  for (const [method, message, action] of [
    ['attestKey', offline, 'new-key'],
    ['generateKey', offline, 'unknown'],
    ['attestKey', 'Value is undefined, expected a String', 'unknown'],
    ['requestIntegrityToken', javaError('SOMETHING_ELSE: x'), 'unknown'],
  ]) {
    const error = await rejection(method, message);
    assert.equal(error.message, message);
    assert.equal(error.code, undefined);
    assert.equal(error.reason, 'UNKNOWN');
    assert.equal(error.action, action);
  }
});

test('isIntegrityError accepts rejected errors only', async () => {
  const { isIntegrityError } = loadTypeScript(
    path.join(packageRoot, 'src/actions.ts')
  );
  assert.ok(isIntegrityError(await rejection('attestKey', 'x')));
  for (const other of [new Error('x'), 'x', null, undefined, { action: 'x' }]) {
    assert.equal(isIntegrityError(other), false);
  }
});

test('the HybridObject keeps its identity, receiver, arguments and results', async () => {
  const { native, integrity } = integrityWith({
    async requestClassicIntegrityToken(...args) {
      return [this === native, ...args];
    },
  });
  assert.equal(integrity, native);
  assert.deepEqual(await integrity.requestClassicIntegrityToken('nonce', '1'), [
    true,
    'nonce',
    '1',
  ]);
});

test('availability check dependency is packaged at Android runtime', () => {
  const gradle = readFileSync(
    path.join(packageRoot, 'android/build.gradle'),
    'utf8'
  );
  assert.match(
    gradle,
    /implementation "com\.google\.android\.gms:play-services-base:/
  );
  assert.doesNotMatch(
    gradle,
    /compileOnly "com\.google\.android\.gms:play-services-base:/
  );
});

test('demo SHA-256 matches native crypto for UTF-8, padding, and surrogate vectors', async () => {
  const { sha256Base64 } = loadTypeScript(
    path.resolve(packageRoot, '../../example/src/utils/hash.ts')
  );
  for (const input of [
    '',
    'abc',
    'a'.repeat(55),
    'a'.repeat(56),
    'a'.repeat(64),
    'a'.repeat(1000),
    '안녕하세요 🌍',
    '\ud800',
    '\udc00',
    '\ud800a',
  ]) {
    assert.equal(
      await sha256Base64(input),
      createHash('sha256').update(input).digest('base64')
    );
  }
});

test('Expo plugin is opt-in and repeated prebuilds preserve unrelated entitlements', async () => {
  const plugin = loadTypeScript(
    path.join(packageRoot, 'plugin/src/withDeviceIntegrity.ts')
  ).default;
  const disabled = plugin({ name: 'test', slug: 'test' });
  assert.equal(disabled.mods?.ios?.entitlements, undefined);

  const existing = { 'aps-environment': 'development' };
  const baseConfig = () => ({
    name: 'test',
    slug: 'test',
    _internal: { projectRoot: packageRoot },
  });
  let config = plugin(baseConfig(), { appAttest: true });
  const firstMod = config.mods.ios.entitlements;
  config = plugin(config, { appAttest: true });
  assert.equal(config.mods.ios.entitlements, firstMod);
  const runMod = (cfg, modResults) =>
    cfg.mods.ios.entitlements({
      ...cfg,
      modResults,
      modRequest: {
        platform: 'ios',
        modName: 'entitlements',
        projectRoot: packageRoot,
      },
    });
  const first = await runMod(config, { ...existing });
  const second = await runMod(plugin(baseConfig(), { appAttest: true }), {
    ...first.modResults,
  });
  assert.deepEqual(second.modResults, {
    ...existing,
    'com.apple.developer.devicecheck.appattest-environment': 'development',
  });
});
