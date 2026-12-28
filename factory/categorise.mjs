// Labels a pull request with its category, and says who has to merge it.
//
//   node factory/categorise.mjs <owner/repo> <pull request number> [--dry-run]
//
// Run by .github/workflows/category.yml. It only reads the list of changed files, and never runs
// anything from the pull request.
import { appendFileSync } from 'node:fs';

import { LABELS, approvalReasons, categorise } from './policy.mjs';

const [repository, number, mode] = process.argv.slice(2);
if (!/^[\w.-]+\/[\w.-]+$/.test(repository ?? '') || !/^\d+$/.test(number ?? '')) {
  console.error('usage: categorise.mjs <owner/repo> <pull request number> [--dry-run]');
  process.exit(1);
}

async function github(path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${repository}/${path}`, {
    ...options,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'x-github-api-version': '2022-11-28',
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`);
  return response.status === 204 ? undefined : response.json();
}

const pull = await github(`pulls/${number}`);
const files = [];
for (let page = 1; page <= 30; page += 1) {
  const batch = await github(`pulls/${number}/files?per_page=100&page=${page}`);
  files.push(...batch);
  if (batch.length < 100) break;
}

const category = categorise({
  repo: repository.split('/')[1],
  title: pull.title,
  author: pull.user.login,
  files,
});
const reasons = approvalReasons({ category, files, changedFiles: pull.changed_files });
const verdict =
  reasons.length > 0
    ? `The owner merges this: ${reasons.join('; ')}.`
    : 'This could merge itself once automatic merging is switched on. For now the owner merges it.';

if (mode !== '--dry-run') {
  const wanted = LABELS[category];
  const present = pull.labels.map((label) => label.name);
  const stale = present.filter((name) => Object.values(LABELS).includes(name) && name !== wanted);
  for (const name of stale) {
    await github(`issues/${number}/labels/${encodeURIComponent(name)}`, { method: 'DELETE' });
  }
  if (!present.includes(wanted)) {
    await github(`issues/${number}/labels`, {
      method: 'POST',
      body: JSON.stringify({ labels: [wanted] }),
    });
  }
}
console.log(`${LABELS[category]}. ${verdict}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  // File names come from the pull request, so they are shown as code, not as Markdown.
  const text = `${LABELS[category]}. ${verdict}`.replaceAll('`', "'");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Category\n\n\`\`\`text\n${text}\n\`\`\`\n`);
}
