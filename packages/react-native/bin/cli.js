#!/usr/bin/env node
'use strict';

const { check } = require('./check');
const { name } = require('../package.json');

const USAGE = `Usage: npx -p ${name} nitro-device-integrity check [path] [--json]

Finds missing App Attest setup and integrity results that no server verifies.
Reads files only. Default path: the current folder.

Exit codes: 0 no errors, 1 errors found, 2 the check did not finish.`;

const [command, ...args] = process.argv.slice(2);
if ([command, ...args].some((arg) => arg === '-h' || arg === '--help')) {
  console.log(USAGE);
} else if (command === 'check') {
  process.exitCode = check(args);
} else {
  console.error(USAGE);
  process.exitCode = 2;
}
