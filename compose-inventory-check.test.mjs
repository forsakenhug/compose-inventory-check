import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audit, main } from './compose-inventory-check.mjs';

const report = (has_docker, ...names) => ({ has_docker, config_contents: Object.fromEntries(names.map(name => [name, 'never returned'])) });
function fixture(t, ...names) {
  const root = mkdtempSync(join(tmpdir(), 'compose-fixture-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of names) writeFileSync(join(root, name), 'services: {}\n');
  return root;
}
for (const name of ['Dockerfile', 'compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml']) {
  test(name + ' is recognized in both parts of the report', t => {
    const result = audit(fixture(t, name), report(true, name));
    assert.deepEqual(result.expected, [name]);
    assert.deepEqual(result.missing, []);
    assert.equal(result.reportedDocker, result.expectedDocker);
  });
}
test('detects missing short names and independent docker flag mismatch', t => {
  const root = fixture(t, 'compose.yaml', 'docker-compose.yaml');
  const result = audit(root, report(false, 'docker-compose.yaml'));
  assert.deepEqual(result.missing, ['compose.yaml']);
  assert.equal(result.expectedDocker, true);
  assert.equal(result.reportedDocker, false);
});
test('unrelated YAML, directories and nested files are not root manifests', t => {
  const root = fixture(t, 'settings.yaml');
  mkdirSync(join(root, 'compose.yaml'));
  writeFileSync(join(root, 'compose.yaml', 'compose.yaml'), '');
  assert.deepEqual(audit(root, report(false, 'settings.yaml')).expected, []);
});
test('reports a claimed root manifest that is not there', t => {
  assert.deepEqual(audit(fixture(t), report(true, 'compose.yml')).unexpected, ['compose.yml']);
});
test('CLI returns 0, 1 and 2 without emitting config contents', t => {
  const root = fixture(t, 'compose.yaml');
  const path = join(root, 'report.json'), quiet = () => {};
  writeFileSync(path, JSON.stringify(report(true, 'compose.yaml')));
  assert.equal(main([root, path], line => assert.doesNotMatch(line, /never returned/), quiet), 0);
  writeFileSync(path, JSON.stringify(report(false)));
  assert.equal(main([root, path], quiet, quiet), 1);
  writeFileSync(path, '{}');
  assert.equal(main([root, path], quiet, quiet), 2);
});
