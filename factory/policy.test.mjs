import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  approvalReasons,
  categorise,
  changesMoreThanVersions,
  isBreaking,
  lockedUpdates,
  manifestUpdates,
} from './policy.mjs';

const file = (filename, extra = {}) => ({
  filename,
  additions: 1,
  deletions: 0,
  patch: '',
  ...extra,
});
const category = (title, paths, { repo = 'icc-subs-app', author = 'someone' } = {}) =>
  categorise({ repo, title, author, files: paths.map((path) => file(path)) });
const reasons = (level, files) =>
  approvalReasons({ category: level, files, changedFiles: files.length });

test('the title gives the starting category', () => {
  assert.equal(category('fix: wrap long names', ['src/components/ui.tsx']), 2);
  assert.equal(category('feat: sort sessions', ['src/components/ui.tsx']), 3);
  assert.equal(category('fix!: drop an address', ['src/components/ui.tsx']), 3);
  assert.equal(category('no convention', ['src/components/ui.tsx']), 3);
  assert.equal(category('chore(deps): bump a package', ['package-lock.json']), 1);
});

test('a harmless title cannot hide what the files are', () => {
  for (const path of [
    'src/auth/auth-client.web.ts',
    'src/app/child/[id].tsx',
    'src/components/role-editor.tsx',
    'public/_headers',
    'auth0/add-verified-email.js',
    'crates/subs-worker/src/roles.rs',
    'crates/subs-worker/src/lib.rs',
    'crates/subs-domain/src/access_token.rs',
    'e2e/roles.test.mjs',
  ]) {
    assert.equal(category('chore: tidy up', [path, 'README.md']), 5, path);
  }
  for (const path of [
    'src/app/pay/[id].tsx',
    'src/lib/money.ts',
    'crates/subs-worker/src/stripe.rs',
    'crates/subs-domain/src/ledger.rs',
    'e2e/checkouts.test.mjs',
    'crates/subs-worker/src/events.rs',
    'src/app/admin/[id].tsx',
    'src/lib/session-form.ts',
  ]) {
    assert.equal(category('docs: explain', [path]), 4, path);
  }
  assert.equal(category('fix: wording', ['openapi.yaml'], { repo: 'icc-subs-contract' }), 3);
  assert.equal(category('chore: tidy', ['modules/platform/main.tf'], { repo: 'icc-subs-infra' }), 5);
});

test('moving a file does not lower its category', () => {
  const files = [file('src/lib/other.ts', { previous_filename: 'src/lib/money.ts' })];
  assert.equal(categorise({ repo: 'icc-subs-app', title: 'chore: move', author: 'a', files }), 4);
});

test('only Dependabot can change a workflow as a patch', () => {
  const paths = ['.github/workflows/ci.yml'];
  assert.equal(category('Bump an action', paths, { author: 'dependabot[bot]' }), 1);
  assert.equal(category('chore: bump an action', paths), 2);
  const shared = ['guardrails/common/.github/workflows/guardrails.yml'];
  assert.equal(category('Bump an action', shared, { author: 'dependabot[bot]' }), 1);
  assert.match(reasons(1, [file(shared[0])]).join(), /guarded/);
});

test('categories 3 to 5 always need the owner', () => {
  for (const level of [3, 4, 5]) assert.equal(reasons(level, [file('README.md')]).length, 1);
});

test('a small fix could merge itself, but not one that changes the rules or the tests', () => {
  assert.deepEqual(reasons(2, [file('src/components/ui.tsx', { deletions: 3 })]), []);
  assert.deepEqual(reasons(2, [file('src/lib/dates.test.ts')]), []);
  for (const path of [
    '.github/workflows/deploy.yml',
    '.pre-commit-config.yaml',
    'factory/policy.mjs',
    'migrations/0007_example.sql',
    'scripts/wait-for-api.mjs',
    'CLAUDE.md',
    'crates/subs-worker/wrangler.toml',
  ]) {
    assert.match(reasons(2, [file(path)]).join(), /guarded/, path);
  }
  assert.match(reasons(2, [file('src/lib/dates.test.ts', { deletions: 1 })]).join(), /tests/);
  assert.match(reasons(2, [file('src/a.ts', { additions: 301 })]).join(), /large/);
  assert.match(reasons(2, [file('package.json')]).join(), /dependencies/);
});

test('a list of files that is cut short needs the owner', () => {
  const files = [file('README.md')];
  assert.match(approvalReasons({ category: 2, files, changedFiles: 2 }).join(), /every changed file/);
  assert.match(approvalReasons({ category: 2, files: [], changedFiles: 0 }).join(), /every/);
});

const npmPatch = (name, from, to) =>
  `@@ -1,4 +1,4 @@\n     "node_modules/${name}": {\n-      "version": "${from}",\n+      "version": "${to}",\n`;
const cargoPatch = (name, from, to) =>
  `@@ -1,4 +1,4 @@\n [[package]]\n name = "${name}"\n-version = "${from}"\n+version = "${to}"\n`;

test('reads which packages move', () => {
  assert.deepEqual(lockedUpdates(npmPatch('a/node_modules/@x/y', '1.0.0', '1.0.1')), [
    { name: '@x/y', from: '1.0.0', to: '1.0.1' },
  ]);
  assert.deepEqual(lockedUpdates(cargoPatch('serde', '1.0.1', '1.0.2')), [
    { name: 'serde', from: '1.0.1', to: '1.0.2' },
  ]);
});

test('a compatible update could merge itself, and others need the owner', () => {
  const lock = (patch, name = 'Cargo.lock') => reasons(1, [file(name, { patch, deletions: 1 })]);
  assert.deepEqual(lock(cargoPatch('serde', '1.0.1', '1.1.0')), []);
  assert.deepEqual(lock(npmPatch('left', '1.0.1', '1.0.2'), 'package-lock.json'), []);
  assert.match(lock(cargoPatch('serde', '1.0.1', '2.0.0')).join(), /compatible/);
  assert.match(lock(cargoPatch('jsonwebtoken', '10.0.0', '10.0.1')).join(), /protects/);
  assert.match(
    lock(npmPatch('@auth0/auth0-spa-js', '2.0.0', '2.0.1'), 'package-lock.json').join(),
    /protects/,
  );
  assert.match(lock(undefined).join(), /too long/);
  assert.match(lock('@@ -1 +1 @@\n-version = "1.0.0"\n+version = "1.0.1"\n').join(), /identified/);
});

test('an update that only shows in the manifest still needs the owner', () => {
  // The lock file already had the new version for another package, so it only drops the old one.
  const manifest = file('Cargo.toml', { patch: '-hmac = "0.12"\n+hmac = "0.13"' });
  assert.match(reasons(1, [manifest]).join(), /protects.*compatible/);
  const lock = '@@ -1,4 +1 @@\n-[[package]]\n-name = "hmac"\n-version = "0.12.1"\n';
  assert.match(reasons(1, [file('Cargo.lock', { patch: lock })]).join(), /protects/);
  assert.deepEqual(
    manifestUpdates('-a = { version = "1.0", features = ["x"] }\n+a = { version = "2.0", features = ["x"] }'),
    [{ name: 'a', from: '1.0', to: '2.0' }],
  );
  assert.deepEqual(manifestUpdates('-    "b": "^1.0.0",\n+    "b": "^1.0.1",'), [
    { name: 'b', from: '^1.0.0', to: '^1.0.1' },
  ]);
});

test('before 1.0, a minor version may break things', () => {
  assert.equal(isBreaking('0.12.1', '0.12.2'), false);
  assert.equal(isBreaking('0.12.1', '0.13.0'), true);
  assert.equal(isBreaking('0.0.1', '0.0.2'), true);
  assert.equal(isBreaking('^4.1.0', '^4.2.0'), false);
  assert.equal(isBreaking('main', '1.0.0'), true);
});

test('a manifest may move versions and nothing else', () => {
  assert.equal(changesMoreThanVersions('-    "a": "^1.0.0",\n+    "a": "^1.0.1",'), false);
  assert.equal(
    changesMoreThanVersions('-a = { version = "0.3.1", features = ["x"] }\n+a = { version = "0.3.2", features = ["x"] }'),
    false,
  );
  assert.equal(changesMoreThanVersions('+    "new": "^1.0.0",'), true);
  assert.equal(changesMoreThanVersions('-    "a": "^1.0.0",\n+    "b": "^1.0.0",'), true);
  assert.equal(changesMoreThanVersions('-    "test": "jest",\n+    "test": "true",'), true);
});
