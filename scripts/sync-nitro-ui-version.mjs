#!/usr/bin/env node
// Gives packages/nitro-ui the version of packages/react-native. Changesets versions only
// the yarn workspace; the NitroUI package is a Bun package built from the same sources.
// Usage: node scripts/sync-nitro-ui-version.mjs [--check]
// --check exits 1 when the versions differ, without writing.
import { readFileSync, writeFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const { version } = read('packages/react-native/package.json');
const nitroUIPath = new URL('../packages/nitro-ui/package.json', import.meta.url);
const nitroUI = read('packages/nitro-ui/package.json');
if (nitroUI.version === version) process.exit(0);
if (process.argv.includes('--check')) {
  console.error(`packages/nitro-ui is ${nitroUI.version}, packages/react-native is ${version}`);
  process.exit(1);
}
nitroUI.version = version;
writeFileSync(nitroUIPath, `${JSON.stringify(nitroUI, null, 2)}\n`);
