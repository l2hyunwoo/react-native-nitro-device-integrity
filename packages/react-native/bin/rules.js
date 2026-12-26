'use strict';

const fs = require('fs');
const path = require('path');
const source = require('./source');
const { name } = require('../package.json');

const MODULES = new Set([name, '@nitro-device-integrity/nitro-ui']);
const INSTANCES = new Set(['createDeviceIntegrity', 'DeviceIntegrityModule']);
const DOCS =
  'https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next';
const ENTITLEMENT = 'com.apple.developer.devicecheck.appattest-environment';
// generateKey() is left out: the Web Crypto API has a method with the same name.
const APP_ATTEST = new Set(['attestKey', 'generateAssertion']);
const NEEDS_SERVER = new Set([
  ...APP_ATTEST,
  'requestIntegrityToken',
  'requestClassicIntegrityToken',
  'getDeviceCheckToken',
]);
const METHOD_CALL = new RegExp(
  `\\b(${[...NEEDS_SERVER, 'prepareStandardProvider'].join('|')})\\b`
);
const VERIFIER_HOSTS = [
  'playintegrity.googleapis.com',
  'api.devicecheck.apple.com',
  'api.development.devicecheck.apple.com',
];

/** Null when the app has App Attest set up; otherwise the file to change, if there is one. */
function missingAppAttest(root) {
  const configs = ['ts', 'js', 'mjs', 'cjs', 'mts', 'cts']
    .map((extension) => `app.config.${extension}`)
    .concat('app.json')
    .map((file) => path.join(root, file))
    .filter((file) => fs.existsSync(file));
  const entitlements = source.listFiles(root, (file) =>
    file.endsWith('.entitlements')
  );
  const has = (file, text) => fs.readFileSync(file, 'utf8').includes(text);
  if (entitlements.some((file) => has(file, ENTITLEMENT))) return null;
  if (configs.some((file) => has(file, ENTITLEMENT))) return null;
  // A disabled plugin option is missing setup; a value computed in app.config is left to the app.
  if (
    configs.some((file) =>
      /\bappAttest\b(?!['"]?\s*:\s*false\b)/.test(
        withoutComments(fs.readFileSync(file, 'utf8'))
      )
    )
  ) {
    return null;
  }
  const expo = configs.find((file) =>
    /['"]?\bexpo\b|\bplugins\b/.test(fs.readFileSync(file, 'utf8'))
  );
  if (entitlements.length > 0) return { file: entitlements[0], isExpo: false };
  if (expo) return { file: expo, isExpo: true };
  const ios = path.join(root, 'ios');
  return { file: fs.existsSync(ios) ? ios : null, isExpo: false };
}

/** The modules that a file loads at run time. Type imports and mocks do not count. */
function loadedModules(ast) {
  const modules = [];
  source.walk(ast.program, (node) => {
    const isType = node.importKind === 'type' || node.exportKind === 'type';
    const specifier = source.moduleSpecifier(node);
    if (specifier && !isType && node.callee?.object?.name !== 'jest') {
      modules.push(specifier.value);
    }
  });
  return modules;
}

const withoutComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '$1');

function findProblems(root) {
  const findings = [];
  const calls = new Map();
  let created = null;
  let hasPackage = false;
  const add = (file, node, severity, rule, message, fix, page) =>
    findings.push({
      rule,
      severity,
      file,
      line: node?.loc.start.line ?? null,
      column: node ? node.loc.start.column + 1 : null,
      message,
      fix,
      docs: `${DOCS}/${page}`,
    });

  const usesVerifier = (code) =>
    VERIFIER_HOSTS.some((host) => code.includes(host));
  const usesPackage = (code) =>
    [...MODULES].some((module) => code.includes(module));
  // The instance often comes from the app's own module, so calls are matched by name.
  const accept = (code) =>
    usesPackage(code) || METHOD_CALL.test(code) || usesVerifier(code);
  const { filesScanned, errors } = source.readSources(
    root,
    accept,
    (file, ast, code) => {
      const loaded = loadedModules(ast);
      const isAppCode = loaded.some(
        (module) => MODULES.has(module) || module === 'react-native'
      );
      hasPackage ||= loaded.some((module) => MODULES.has(module));
      const { valueOf } = source.createResolver(ast, MODULES);
      source.walk(ast.program, (node, ancestors) => {
        if (/^(Optional)?CallExpression$/.test(node.type)) {
          const method = node.callee.property?.name ?? node.callee.name;
          if (!calls.has(method)) calls.set(method, { file, node });
        }
        const isExported =
          node.type === 'ExportSpecifier' &&
          MODULES.has(ancestors.at(-1).source?.value) &&
          INSTANCES.has(node.local.name);
        const isUsed =
          (source.isMember(node) || source.isReference(node, ancestors)) &&
          INSTANCES.has(valueOf(node, ancestors));
        if (isExported || isUsed) created ??= { file, node };
        const text =
          node.type === 'StringLiteral'
            ? node.value
            : node.type === 'TemplateElement'
              ? node.value.cooked
              : null;
        if (!VERIFIER_HOSTS.some((host) => text?.includes(host))) return;
        if (isAppCode) {
          add(
            file,
            node,
            'error',
            'verified-in-app',
            'App code calls the verification server directly. This needs your private credentials in the app, and an attacker who controls the app can change the answer.',
            'Send the token to your own server and call this address from there.',
            'guide/server-verification'
          );
        } else {
          add(
            file,
            node,
            'info',
            'verifier-location-unknown',
            'This file calls the verification server. The check cannot see whether the file is part of the app or of your server.',
            'If the app loads this file, move the call to your own server.',
            'guide/server-verification'
          );
        }
      });
    }
  );

  // Without this package in the app, methods with the same names belong to other code.
  if (!hasPackage) return { filesScanned, findings, errors };

  const attest = [...APP_ATTEST]
    .map((method) => calls.get(method))
    .find(Boolean);
  const missing =
    attest && fs.statSync(root).isDirectory() ? missingAppAttest(root) : null;
  if (missing && !missing.file) {
    add(
      attest.file,
      attest.node,
      'info',
      'app-attest-entitlement-unknown',
      'The app calls App Attest, but there is no ios folder or Expo config here, so the entitlement was not checked.',
      'Run this command in the folder of the app that has `ios`, `app.json`, or `app.config.js`.',
      'guide/platform-setup'
    );
  } else if (missing) {
    add(
      missing.file,
      null,
      'error',
      'missing-app-attest-entitlement',
      `The app calls App Attest, but its iOS project has no ${ENTITLEMENT} entitlement.`,
      missing.isExpo
        ? `Add ["${name}", { "appAttest": true }] to \`plugins\`, run prebuild, and turn on App Attest for the App ID.`
        : 'In Xcode, add the App Attest capability to the app target.',
      missing.isExpo ? 'guide/expo-setup' : 'guide/platform-setup'
    );
  }
  const token = calls.get('requestIntegrityToken');
  if (token && !calls.has('prepareStandardProvider')) {
    add(
      token.file,
      token.node,
      'error',
      'provider-not-prepared',
      'The app never calls prepareStandardProvider(), so requestIntegrityToken() rejects with PROVIDER_NOT_PREPARED.',
      'Call `await integrity.prepareStandardProvider(cloudProjectNumber)` once before the first request.',
      'guide/play-integrity'
    );
  }
  if (created && ![...NEEDS_SERVER].some((method) => calls.has(method))) {
    add(
      created.file,
      created.node,
      'warning',
      'nothing-to-verify',
      'The app loads DeviceIntegrity but never requests a token, attestation, or assertion. `isSupported` and `providerType` do not show that a device is trusted.',
      'Request a token or assertion for the protected request and verify it on your server.',
      'guide/how-it-works'
    );
  }
  return { filesScanned, findings, errors };
}

module.exports = { findProblems };
