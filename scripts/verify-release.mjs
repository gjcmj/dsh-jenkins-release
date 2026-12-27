#!/usr/bin/env node
/**
 * Release guard for the single-source public package.
 *
 * Fails before packing/publishing when any identity-bearing field drifts, or
 * when the packed tarball does not match the source. No external dependencies:
 * this must be safe to run from prepack/prepublishOnly.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TOKEN_RECORD_KEY, isValidCredentialKey, previousTokenRecordKey, tokenRecordKey,
} from '../lib/credential-key.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED_NAME = 'dsh-jenkins-release';
const LOCAL_IDENTITY = '@local/dsh-jenkins';
const EXPECTED_DSH_RANGE = '^0.3.0-rc.4 || ^0.4.0-rc.1';
const errors = [];

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function check(condition, message) {
  if (!condition) errors.push(message);
}

function identityFromPatch(patch) {
  const rowId = patch.match(/^\s+- id:\s*(\S+)\s*$/m)?.[1] ?? null;
  const moduleName = patch.match(/^\s+name:\s+['"]?([^'"\n]+)['"]?\s*$/m)?.[1] ?? null;
  return { rowId, moduleName };
}

function identityFromClient(client) {
  const loaderId = client.match(/window\.__ModuleLoader__\.load\(\{\s*id:\s*'([^']+)'/)?.[1] ?? null;
  const tabId = client.match(/const JENKINS_TAB_ID = '([^']+)';/)?.[1] ?? null;
  return { loaderId, tabId };
}

function validateIdentity({ label, pkg, patch, client, lock }) {
  const prefix = `[${label}]`;
  check(pkg?.name === EXPECTED_NAME, `${prefix} package name must be ${EXPECTED_NAME}, got ${JSON.stringify(pkg?.name)}`);
  check(typeof pkg?.version === 'string' && /^\d+\.\d+\.\d+$/.test(pkg.version), `${prefix} package version must be a stable semver`);
  check(pkg?.private !== true, `${prefix} package must not be private`);
  check(pkg?.license === 'MIT', `${prefix} package license must be MIT`);
  check(pkg?.repository?.url === 'https://github.com/gjcmj/dsh-jenkins-release.git', `${prefix} repository URL mismatch`);
  check(pkg?.engines?.dsh === EXPECTED_DSH_RANGE, `${prefix} engines.dsh must declare the tested DSH ranges ${EXPECTED_DSH_RANGE}`);
  check(pkg?.engines?.node === '>=22', `${prefix} engines.node must remain >=22`);

  if (lock !== undefined) {
    check(lock.name === pkg?.name, `${prefix} package-lock name mismatch`);
    check(lock.version === pkg?.version, `${prefix} package-lock root version mismatch`);
    check(lock.packages?.['']?.name === pkg?.name, `${prefix} package-lock packages[""].name mismatch`);
    check(lock.packages?.['']?.version === pkg?.version, `${prefix} package-lock packages[""].version mismatch`);
    check(lock.packages?.['']?.engines?.dsh === EXPECTED_DSH_RANGE, `${prefix} package-lock packages[""].engines.dsh mismatch`);
  }

  const patchIdentity = identityFromPatch(patch);
  check(patchIdentity.moduleName === pkg?.name, `${prefix} cordis.patch.yml module name must equal package name, got ${JSON.stringify(patchIdentity.moduleName)}`);
  check(patchIdentity.rowId === pkg?.name, `${prefix} cordis.patch.yml row id must equal package name, got ${JSON.stringify(patchIdentity.rowId)}`);
  check(/schemaVersion:\s*2\b/.test(patch), `${prefix} cordis.patch.yml must ship schemaVersion: 2`);
  check(/connections:\s*\[\]/.test(patch), `${prefix} cordis.patch.yml must ship empty connections`);
  check(/targets:\s*\[\]/.test(patch), `${prefix} cordis.patch.yml must ship empty targets`);
  check(!patch.includes(LOCAL_IDENTITY), `${prefix} cordis.patch.yml must not mention ${LOCAL_IDENTITY}`);

  const clientIdentity = identityFromClient(client);
  check(clientIdentity.loaderId === pkg?.name, `${prefix} client __ModuleLoader__ id mismatch: ${JSON.stringify(clientIdentity.loaderId)}`);
  check(clientIdentity.tabId === `${pkg?.name}/builds`, `${prefix} client JENKINS_TAB_ID mismatch: ${JSON.stringify(clientIdentity.tabId)}`);
  check(client.includes(`'${LOCAL_IDENTITY}'`) === false, `${prefix} client must not contain local identity`);
  check(client.includes('const JENKINS_PACKAGE_NAME = JENKINS_TAB_ID.slice(0, -\'/builds\'.length);'), `${prefix} client must derive package name from the same tab id`);
}

function validateRuntimeFiles() {
  const checked = ['package.json', 'cordis.patch.yml', 'client.js', 'index.js'];
  const additional = [
    ...readdirSync(path.join(root, 'lib')).filter((name) => name.endsWith('.js')).map((name) => `lib/${name}`),
    ...readdirSync(path.join(root, 'locale')).filter((name) => name.endsWith('.json')).map((name) => `locale/${name}`),
  ];
  for (const relativePath of [...checked, ...additional]) {
    check(!read(relativePath).includes(LOCAL_IDENTITY), `[source] shipped runtime file ${relativePath} still mentions ${LOCAL_IDENTITY}`);
  }
}

function validateCredentialKeyContract() {
  const samples = ['legacy', 'conn_main', 'conn_A_B', 'conn-a-b', 'x'.repeat(64)];
  const keys = samples.map((id) => tokenRecordKey(id));
  for (const [index, key] of keys.entries()) {
    const segments = key.split('/');
    check(segments.length === 2, `[credential-key] ${samples[index]} must produce exactly two segments`);
    check(segments.every((segment) => /^[a-z][a-z0-9-]*$/u.test(segment)), `[credential-key] ${key} violates the DSH segment grammar`);
    check(isValidCredentialKey(key), `[credential-key] ${key} is not accepted by the credential-key guard`);
  }
  check(keys[0] === TOKEN_RECORD_KEY && isValidCredentialKey(TOKEN_RECORD_KEY), '[credential-key] legacy key must remain valid and unchanged');
  check(new Set(keys).size === samples.length, '[credential-key] distinct connection ids must not collide');
  check(!isValidCredentialKey(previousTokenRecordKey('conn_main')), '[credential-key] migration fixture must stay recognised as malformed');
  // Migration-only code lives in lib/credential-key.js and scripts/; runtime code must never reference it.
  for (const relativePath of ['index.js', 'client.js', 'lib/runtime.js', 'lib/http-api.js', 'lib/tools.js', 'lib/jenkins-client.js', 'lib/activity-store.js', 'lib/binding-store.js']) {
    check(!read(relativePath).includes('previousTokenRecordKey'), `[credential-key] runtime file ${relativePath} must not use the malformed legacy address`);
    check(!read(relativePath).includes('/connections/'), `[credential-key] runtime file ${relativePath} must not build four-segment credential keys`);
  }
}

function validateTarball(tarball) {
  const label = `tarball:${path.basename(tarball)}`;
  if (!existsSync(tarball)) {
    errors.push(`[${label}] file not found`);
    return;
  }
  const list = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trim().split('\n');
  for (const required of ['package/package.json', 'package/cordis.patch.yml', 'package/client.js', 'package/index.js', 'package/README.md', 'package/LICENSE']) {
    check(list.includes(required), `[${label}] missing ${required}`);
  }
  check(!list.some((entry) => entry.includes('node_modules/')), `[${label}] must not contain node_modules`);
  const readFromTarball = (entry) => execFileSync('tar', ['-xOzf', tarball, `package/${entry}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const pkg = JSON.parse(readFromTarball('package.json'));
  const patch = readFromTarball('cordis.patch.yml');
  const client = readFromTarball('client.js');
  const sourcePkg = JSON.parse(read('package.json'));
  validateIdentity({ label, pkg, patch, client });
  check(pkg.version === sourcePkg.version, `[${label}] tarball version ${pkg.version} differs from source ${sourcePkg.version}`);
  check(readFromTarball('README.md').includes('## 许可证与声明'), `[${label}] README.md must carry the license section`);
  check(readFromTarball('README.en.md').includes('## License and notices'), `[${label}] README.en.md must carry the license section`);
}

const sourcePkg = JSON.parse(read('package.json'));
const sourcePatch = read('cordis.patch.yml');
const sourceClient = read('client.js');
const sourceLock = JSON.parse(read('package-lock.json'));
validateIdentity({ label: 'source', pkg: sourcePkg, patch: sourcePatch, client: sourceClient, lock: sourceLock });
validateRuntimeFiles();
validateCredentialKeyContract();

const tarballFlag = process.argv.indexOf('--tarball');
if (tarballFlag !== -1) {
  const tarball = process.argv[tarballFlag + 1];
  if (tarball === undefined || tarball.startsWith('--')) {
    errors.push('--tarball requires a path');
  } else {
    validateTarball(path.resolve(process.cwd(), tarball));
  }
}

if (errors.length > 0) {
  console.error(`Release identity check FAILED (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Release identity check OK: ${sourcePkg.name}@${sourcePkg.version}`);
console.log('  package.json / package-lock.json / cordis.patch.yml / client.js / runtime files agree');
console.log('  DSH credential record keys: two lowercase-hyphen segments; malformed legacy address is migration-only');
console.log(`  DSH compatibility range declared: ${sourcePkg.engines.dsh}`);
if (tarballFlag !== -1) console.log(`  tarball verified: ${process.argv[tarballFlag + 1]}`);
