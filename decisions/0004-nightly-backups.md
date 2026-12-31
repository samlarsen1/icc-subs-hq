# 0004: Nightly backups go to the Google bucket that holds Terraform state

Date: 2026-12-28. Status: accepted.

## Decision

A GitHub workflow in `icc-subs-api` exports the database every night, proves the copy can be
restored, and stores it under `backups/` in that environment's Google Cloud Storage bucket, in
London. Copies are deleted after 14 days. This replaces the plan to use Cloudflare R2.

## Why

- A copy outside Cloudflare survives the loss of the whole Cloudflare account.
- The bucket exists already, is private, and is not open to anyone but the owner.
- Cloudflare's own history covers the last 7 days, or 30 on the paid plan, but goes if the database
  or account goes.

## How the shared bucket stays safe

- The workflow can only add files under `backups/`. It cannot read or change the state, or read,
  replace or delete a backup.
- It proves who it is with GitHub's own identity, limited to `main` in that one repo and one GitHub
  environment. No Google key exists to leak.
- Only files under `backups/` are deleted by age.
- Workflow logs are public, and Wrangler prints a link to download the export. The script never
  shows Wrangler's output.

## Consequences

- Google can bring back a deleted file for 7 days, so a copy is gone for good after about 21. That
  was 30 days for the state too; its older versions are still kept. The privacy notice should say so.
- Copies hold children's names and members' email addresses, so access to the bucket matters as
  much as access to the database.
- A failed backup is emailed by GitHub. A skipped night is not noticed until alerts are built.
