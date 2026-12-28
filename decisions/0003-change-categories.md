# 0003: The kind of change decides what may merge itself

Date: 2026-12-28. Status: proposed.

## Decision

Every pull request gets a category. Code decides it, from the files the change really touches. The
title is only a claim, which the files can raise and never lower.

| Category | What it covers | Who merges, in the end |
|---|---|---|
| 1 `cat:1-patch` | Security patches and dependency updates | Itself, once switched on |
| 2 `cat:2-fix` | Bug fixes and small improvements | Itself, once switched on |
| 3 `cat:3-feature` | Anything new | The owner |
| 4 `cat:4-payments` | Anything that touches money | The owner |
| 5 `cat:5-access` | Sign-in, roles, security, children's and members' details | The owner |

**Nothing merges itself yet.** The labels come first, so the sorting can be checked against real
changes before anything depends on it.

Even in categories 1 and 2, the owner merges a change that:

- touches guarded files: workflows, deploy settings, database migrations, infrastructure, these rules;
- removes or rewrites lines in a test;
- is a fix of more than 300 lines, or a fix that also changes dependencies;
- moves a package to a version that may not be compatible;
- moves a package that checks sign-ins or payments;
- cannot be read in full.

## Why

- The T2 system works this way, and a merge to `main` here deploys itself, so the merge is the gate.
- A person approving every patch gets slow and careless. A model judging the risk can be wrong or
  talked round. Fixed rules in code are predictable and can be tested.
- Subs holds children's details and takes money, so those stay with a person for good.

## Before anything merges itself

1. The repos' own tests must be required on `main`. Today only the hooks and the secret scan are.
2. A failed deploy must put the previous version back.
3. Errors on the running site must be noticed without a member reporting them.
4. Category 1 goes first, on the test site only. Category 2 follows once there is a record of how
   category 1 went.
5. The live site keeps its own approval until the owner decides otherwise.

## Consequences

- Some harmless changes will wait for the owner, because the rules prefer that mistake.
- A new file about payments or access must match a pattern in `factory/policy.mjs`. If it does not,
  it counts as category 2, so add the pattern in the same pull request.
