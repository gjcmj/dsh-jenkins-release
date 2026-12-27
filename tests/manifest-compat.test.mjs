import assert from 'node:assert/strict';
import test from 'node:test';
import semver from 'semver';

import packageJson from '../package.json' with { type: 'json' };
import lock from '../package-lock.json' with { type: 'json' };

const DSH_RANGE = '^0.3.0-rc.4 || ^0.4.0-rc.1';

test('engines.dsh declares both supported DSH release lines and accepts the running 0.4.0-rc.1', () => {
  assert.equal(packageJson.engines.dsh, DSH_RANGE);
  assert.equal(packageJson.engines.node, '>=22');
  assert.equal(lock.packages[''].engines.dsh, DSH_RANGE);
  assert.equal(lock.packages[''].version, packageJson.version);

  for (const version of [
    '0.3.0-rc.4', '0.3.0-rc.5', '0.3.0', '0.3.1', '0.3.9',
    '0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.1', '0.4.9',
  ]) {
    assert.equal(semver.satisfies(version, packageJson.engines.dsh), true, `${version} must be accepted`);
  }
  for (const version of ['0.3.0-rc.3', '0.4.0-alpha.1', '0.4.0-alpha.3', '0.5.0-rc.1', '0.5.0', '1.0.0']) {
    assert.equal(semver.satisfies(version, packageJson.engines.dsh), false, `${version} must stay outside the declared range`);
  }
});
