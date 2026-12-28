// What each kind of change may do on its own. Rules only: no network, no model.
//
//   1 patch     security patches and dependency updates   may merge itself, once switched on
//   2 fix       bug fixes and small improvements          may merge itself, once switched on
//   3 feature   anything new                              the owner merges
//   4 payments  anything that touches money               the owner merges
//   5 access    sign-in, roles, security, personal data   the owner merges
//
// The title only claims a category. The files a change touches can raise it, never lower it.
// decisions/0003-change-categories.md has the reasons.

export const LABELS = {
  1: 'cat:1-patch',
  2: 'cat:2-fix',
  3: 'cat:3-feature',
  4: 'cat:4-payments',
  5: 'cat:5-access',
};

/** A bigger fix than this, in added and deleted lines, is worth the owner's eyes. */
export const MAX_FIX_LINES = 300;

const DEPENDENCY_FILES = [
  /(^|\/)package(-lock)?\.json$/,
  /(^|\/)Cargo\.(toml|lock)$/,
  /(^|\/)\.terraform\.lock\.hcl$/,
];
// The copies in guardrails/ are where the other repos' workflows come from.
const WORKFLOWS = /^(guardrails\/common\/)?\.github\/workflows\//;

// By file name, so that a new page or module about the same subject is caught too.
const ACCESS = [
  /^auth0\//,
  /(^|\/)src\/auth\//,
  /(^|\/)(access_token|account|accounts|auth|blocking|members|roles|club_code|child|children)(\.test)?\.(rs|mjs)$/,
  // Every route, and whether it needs a sign-in, is set here.
  /(^|\/)subs-worker\/src\/lib\.rs$/,
  /(^|\/)subs-worker\/src\/store\.rs$/,
  /(^|\/)src\/app\/(_layout|account|callback|join|members|waiting|add-child|add-player)\.tsx$/,
  /(^|\/)src\/app\/(child|player)\//,
  /(^|\/)(block-button|child-form|player-form|club-code-card|join-screen|role-editor|sign-in-screen|waiting-button)\.tsx$/,
  /(^|\/)src\/lib\/(club-code|invite|invite\.web|members|token)(\.test)?\.ts$/,
  // Sends the access token with every request.
  /(^|\/)src\/api\/server-api(\.test)?\.ts$/,
  /^public\/_headers$/,
  /^SECURITY\.md$/,
];
const PAYMENTS = [
  /(^|\/)(checkout|checkouts|payments|stripe|stripe_signature|ledger|money)(\.test)?\.(rs|mjs)$/,
  // Admins set the price of a session here.
  /(^|\/)(event|events)(\.test)?\.(rs|mjs)$/,
  /(^|\/)src\/app\/admin\//,
  /(^|\/)src\/lib\/session-form(\.test)?\.ts$/,
  /(^|\/)src\/app\/(pay|paid|coach)\//,
  /(^|\/)src\/app\/history\.tsx$/,
  /(^|\/)src\/lib\/(money|payments|open-checkout|open-checkout\.web)(\.test)?\.ts$/,
];
/** The contract is what the API promises, so a change to it is something new. */
const FEATURE = [/^openapi\.yaml$/, /^src\/api\/schema\.ts$/];

/** These decide what is checked, deployed or stored, so the owner merges them in any category. */
const GUARDED = [
  /^\.github\//,
  /^\.[^/]+$/,
  /(^|\/)(CLAUDE|AGENTS)\.md$/,
  /^(\.claude|\.vscode|factory|guardrails|scripts|migrations|seeds|envs|modules)\//,
  /(^|\/)(wrangler\.(toml|jsonc?)|clippy\.toml|deny\.toml|rust-toolchain\.toml|rustfmt\.toml)$/,
  /^(app|eas|tsconfig)\.json$/,
  /^(eslint|metro)\.config\.js$/,
];

/** Packages that check sign-ins and payments. */
const SENSITIVE_PACKAGES = /^(@auth0\/.+|getrandom|hmac|jsonwebtoken|rsa|sha2|worker)$/;

const TESTS = /(^|\/)(e2e|tests?)\/|\.test\.[a-z]+$/;

const matches = (path, patterns) => patterns.some((pattern) => pattern.test(path));
const isDependencyFile = (path) => matches(path, DEPENDENCY_FILES);

/** What the title says: a Conventional Commit type, which every repo already uses. */
export function claimed(title) {
  const type = /^([a-z]+)(\([^)]*\))?(!)?:/.exec(title);
  if (!type || type[3] || type[1] === 'feat') return 3;
  return type[1] === 'fix' ? 2 : 1;
}

function categoryOf(path, repo, fromDependabot) {
  if (isDependencyFile(path)) return 1;
  if (fromDependabot && WORKFLOWS.test(path)) return 1;
  if (repo === 'icc-subs-infra' && path.endsWith('.tf')) return 5;
  if (matches(path, ACCESS)) return 5;
  if (matches(path, PAYMENTS)) return 4;
  if (matches(path, FEATURE)) return 3;
  return 2;
}

/** The old name counts too, so that moving a file does not hide what it is. */
const pathsOf = (file) => [file.filename, file.previous_filename].filter(Boolean);

/** The claimed category, raised to what the changed files amount to. */
export function categorise({ repo, title, author, files }) {
  const fromDependabot = author === 'dependabot[bot]';
  // Dependabot's titles are generated, and may not follow the convention.
  const claim = fromDependabot ? 1 : claimed(title);
  const found = files.flatMap(pathsOf).map((path) => categoryOf(path, repo, fromDependabot));
  return Math.max(claim, ...found);
}

/** Whether a version change may break something: before 1.0, a minor version can too. */
export function isBreaking(from, to) {
  const [a, b] = [from, to].map((version) =>
    (/(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(version) ?? []).slice(1).map((n) => Number(n ?? 0)),
  );
  if (a.length === 0 || b.length === 0 || a[0] !== b[0]) return true;
  return a[0] === 0 && (a[1] !== b[1] || (a[1] === 0 && a[2] !== b[2]));
}

/** The packages a lock file's diff moves to another version. */
export function lockedUpdates(patch) {
  const updates = [];
  let name;
  let from;
  for (const line of patch.split('\n')) {
    if (line.startsWith('@@')) name = from = undefined;
    const text = line.slice(1);
    const found =
      /^\s*"(?:.*node_modules\/)([^"]+)": \{$/.exec(text) ?? /^name = "(.+)"$/.exec(text);
    if (found) {
      name = found[1];
      from = undefined;
    }
    const version = /^\s*"?version"?(?: =|:) "([^"]+)",?$/.exec(text)?.[1];
    if (version && line.startsWith('-')) from = version;
    if (version && line.startsWith('+') && from) updates.push({ name, from, to: version });
  }
  return updates;
}

/** The packages a lock file's diff adds or drops, as when one of two versions goes away. */
export function lockedAddsAndDrops(patch) {
  return patch
    .split('\n')
    .map((line) => /^[-+](?:name = "(.+)"|\s*"(?:.*node_modules\/)([^"]+)": \{)$/.exec(line))
    .filter(Boolean)
    .map((found) => found[1] ?? found[2]);
}

/** The packages a manifest's diff moves to another version. */
export function manifestUpdates(patch) {
  const read = (sign) =>
    patch
      .split('\n')
      .filter((line) => line.startsWith(sign))
      .map((line) =>
        /^\s*"?([^"\s=:]+)"?\s*[=:]\s*(?:\{.*?version\s*=\s*)?"([~^=]?\d[^"]*)"/.exec(line.slice(1)),
      )
      .filter(Boolean)
      .map(([, name, version]) => ({ name, version }));
  const after = read('+');
  return read('-').flatMap(({ name, version }) => {
    const to = after.find((item) => item.name === name)?.version;
    return to && to !== version ? [{ name, from: version, to }] : [];
  });
}

/** Whether a manifest's diff does anything but move packages it already had. */
export function changesMoreThanVersions(patch) {
  const lines = (sign) =>
    patch.split('\n').filter((line) => line.startsWith(sign) && line.slice(1).trim());
  // The line with its version numbers taken out, so that only a new version compares equal.
  const shape = (line) => line.slice(1).replace(/"[~^=]?\d+(\.\d+)*"/g, '"version"').trim();
  const [before, after] = [lines('-'), lines('+')].map((side) => side.map(shape).sort());
  return (
    before.length !== after.length ||
    before.some((line, index) => line !== after[index] || !line.includes('"version"'))
  );
}

function dependencyReasons(files) {
  const reasons = new Set();
  const protects = (name) => {
    if (SENSITIVE_PACKAGES.test(name)) reasons.add(`${name} protects sign-in or payments`);
  };
  for (const file of files.filter((item) => isDependencyFile(item.filename))) {
    // GitHub leaves out a long diff.
    if (!file.patch) {
      reasons.add(`the diff of ${file.filename} is too long to check`);
      continue;
    }
    const isManifest = /(package\.json|Cargo\.toml)$/.test(file.filename);
    if (isManifest && changesMoreThanVersions(file.patch)) {
      reasons.add(`it changes more than versions in ${file.filename}`);
    }
    if (!isManifest) lockedAddsAndDrops(file.patch).forEach(protects);
    const updates = isManifest ? manifestUpdates(file.patch) : lockedUpdates(file.patch);
    for (const { name, from, to } of updates) {
      if (name) protects(name);
      else reasons.add(`a package in ${file.filename} could not be identified`);
      if (isBreaking(from, to)) reasons.add(`${name ?? 'a package'} ${to} may not be compatible`);
    }
  }
  return [...reasons];
}

/** Why the owner has to merge this. Empty if it could merge itself once that is switched on. */
export function approvalReasons({ category, files, changedFiles }) {
  if (category > 2) return [`category ${category} always needs the owner`];
  const reasons = [];
  if (files.length === 0 || files.length !== changedFiles) {
    reasons.push('not every changed file could be read');
  }
  const guarded = files.flatMap(pathsOf).filter((path) => matches(path, GUARDED));
  if (guarded.length > 0) reasons.push(`it changes guarded files (${guarded.slice(0, 3).join(', ')})`);
  if (files.some((file) => file.deletions > 0 && pathsOf(file).some((path) => TESTS.test(path)))) {
    reasons.push('it removes or rewrites lines in tests');
  }
  if (category === 2) {
    if (files.some((file) => isDependencyFile(file.filename))) reasons.push('it changes dependencies');
    const lines = files.reduce((sum, file) => sum + file.additions + file.deletions, 0);
    if (lines > MAX_FIX_LINES) reasons.push(`it is large (${lines} lines)`);
  }
  return [...reasons, ...dependencyReasons(files)];
}
