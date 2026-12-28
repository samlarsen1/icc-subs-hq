# icc-subs-hq

Headquarters for Subs, the Ickleford CC payments system. `PLAN.md` is the source of truth for
decisions, standards and phases. Read it before changing anything in any `icc-subs-*` repo.

## Rules for every icc-subs repo

- The repos are public. Never commit secrets, tokens, account IDs, member data or real
  fixtures. Invent all test data.
- Never create, read or edit `.env` files. Only `.env.example` with placeholders.
- Never call live Stripe, Auth0 or Play-Cricket from tests or scripts. Use mocks.
- Money is integer pence. Never floats.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:` ...).
- Shared hook and CI config lives in `guardrails/`. Change it here, then run
  `scripts/sync-guardrails.sh`. Do not edit the copies in other repos.
- Record significant decisions in `decisions/` as short numbered notes.
- Every pull request gets a category from `factory/policy.mjs`. When you add a file about payments,
  sign-in, roles or people's details, check that a pattern there covers it.

## Layout

- `PLAN.md`: plan, architecture, standards, open questions.
- `factory/`: the categories of change and the rules for each (`decisions/0003`).
- `guardrails/`: shared pre-commit configs (one per repo type) and common files.
- `scripts/dev.sh`: runs the API, the app and Stripe's test messages in one terminal.
- `scripts/sync-guardrails.sh`: copies guardrails into sibling repos and installs hooks.
- `scripts/sync-labels.sh`: creates the category labels in every repo.
- `mockups/`: UI mockups, animated walkthrough and the demo video.
- `decisions/`: decision records.
