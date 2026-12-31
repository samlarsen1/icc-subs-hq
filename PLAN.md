# Subs: Ickleford CC payments and membership system

_Written 2026-12-20. Status: plan agreed in outline. All five repos are scaffolded with hooks and
CI passing. Mockups and a demo video are in `mockups/`. Updated 2026-12-27: sign-in, accounts,
children, admin-managed training sessions, card payments and cash marking are built. Granting the
coach role in the app and deployment are next.
Open questions are in section 12._

Subs lets Ickleford Cricket Club members sign in with a social account and pay for memberships,
training sessions and match fees, on the web and in iOS and Android apps. It replaces the Stripe
Payment Links and Google Sheet in `cc-demo`.

## 1. Decisions made

| Area | Decision |
|---|---|
| Name | **Subs**. Every repo is `icc-subs-*`. |
| Repos | Five public repos on `samlarsen1`, in the `t2-*` style (section 3). Public so that branch protection, secret scanning and CodeQL are free. |
| Clients | One Expo / React Native (TypeScript) codebase for iOS, Android and web. |
| Backend | Rust on Cloudflare Workers (`workers-rs`), D1 database, Queues, Cron Triggers. |
| Login | Google, Apple or Facebook, or a one-time code sent by email for anyone who prefers email. No passwords. The API only verifies tokens. |
| Identity provider | **Auth0** free plan: Google, Apple and Facebook social logins plus passwordless email. X is dropped because its API now charges per login. Microsoft is dropped; Outlook users use the email code. |
| Email sending | **Cloudflare Email Service** for Auth0 sign-in codes and for reminders, with Resend as the fallback (section 6c). |
| Roles | Sam and one other person hold admin and treasurer. Admins grant the coach role to people after they first log in. |
| Reminders | Email for members, a share button for the existing WhatsApp groups, Telegram for admin alerts (section 5a). |
| Domains | Test on `icc-subs-test.samlarsen.io`. The live club domain follows once its owner grants access (section 2a). |
| Payments | Stripe (the club's existing account). Card data never touches our code. |
| Juniors | Adults hold accounts and pay for child profiles. Juniors aged 16+ may have their own login, with a guardian still linked. |
| Training | Sold per session only. Sessions have no roster in Play-Cricket. |
| Session details | Admins set dates, times, venues and prices in the app. They are stored only in the database, never in a repo. New sessions are drafts until published (2026-12-27, [issue 2](https://github.com/samlarsen1/icc-subs-hq/issues/2)). |
| Match fees | Players can pay in advance. After each game the Play-Cricket scorecard is used to check that everyone who played has paid. |
| Cash | Coaches can mark a player "paid in cash". |
| Small payments | Members can top up credit in one card payment and spend it on sessions and match fees. Single-item payment stays possible. |
| Cancellations | Money paid in advance for a rained-off match or cancelled session stays as account credit. A member can ask for it back. |
| Coach role | Coaches see all players and their payment status for matches and memberships. |
| Player linking | Accounts are auto-matched to Play-Cricket records by name (risks and safeguards in section 6). |
| Launch | Web only at first. A thin first release for junior winter nets in the first week of January 2027 (section 10), memberships by March, apps for the season. |
| Play-Cricket token | Not requested yet. This is the first action (section 11). |

## 2. Architecture

```text
 iOS app ─┐                                   ┌─► D1 (ledger, people, events)
 Android ─┼─► icc-subs-api (Rust Worker) ─────┼─► Queues (webhook + sync jobs)
 Web ─────┘     ▲          ▲         ▲        └─► Google Cloud Storage (backups)
                │          │         │
        Identity provider  │   Play-Cricket API v3
        (signed tokens)    │   (cron: players, fixtures, scorecards; read-only)
                     Stripe webhooks
```

- **Web** is the Expo web export, served as static assets from Cloudflare.
- **API** is a single Rust Worker. It checks the identity provider's signed token on every
  request, applies role checks, and owns all writes.
- **Stripe**: Checkout on web, PaymentSheet with Apple Pay and Google Pay in the apps. Payments
  are confirmed only by signed webhooks. Each person is paid for at most once per Stripe session,
  so repeats are harmless. The Worker records the payment before it answers Stripe, which tries
  again if that fails, so no Queue is needed here. The API creates each payment page from the
  event's price, so training sessions need no Payment Links or Stripe products.
- **Play-Cricket** is read-only: it tells us who the players are and who played each match. It
  holds no payment data.
- **Apple rules**: memberships, training and match fees are real-world services, so Stripe is
  allowed in place of in-app purchase. The app must offer Sign in with Apple and in-app account
  deletion.

## 2a. Domains and environments

| Environment | Host | Stripe mode |
|---|---|---|
| Test | `icc-subs-test.samlarsen.io` (already on Cloudflare) | Test |
| Live | Club domain, to be confirmed | Live |

- The API is served under `/api` on the same host as the site, so there is one hostname to move
  and no cross-origin setup.
- The hostname is configuration, never hard-coded. Moving to the club domain means updating
  Cloudflare, the Auth0 callback URLs, the Google, Apple and Facebook login settings, the
  Stripe webhook and the email sender records.
- If the domain owner will not move nameservers, ask whether they can add DNS records for a
  single subdomain. Check what Cloudflare's plan supports before relying on that.
- The test site takes test payments only. Real payments wait for the live environment.

## 3. Repositories

| Repo | Contents |
|---|---|
| `icc-subs-hq` | This plan, architecture, decision records, standards, shared hook and CI config, runbooks. |
| `icc-subs-contract` | OpenAPI spec for the API. Publishes a generated TypeScript client and the schemas the API is tested against. |
| `icc-subs-api` | Rust Worker, D1 migrations, Play-Cricket sync, Stripe webhook handling. |
| `icc-subs-app` | Expo app for iOS, Android and web. |
| `icc-subs-infra` | Terraform for Cloudflare (Workers, D1, Queues, DNS, WAF) and Stripe products and prices. |

### How `icc-subs-app` builds for each platform

- One codebase with Expo Router. Shared screens live in `app/` and `src/`.
- **No native folders are committed.** `ios/` and `android/` are generated by Expo prebuild from
  `app.config.ts`. Native changes are made through config plugins, never by hand.
- Platform differences use file suffixes: `Pay.ios.tsx`, `Pay.android.tsx`, `Pay.web.tsx`.
- `eas.json` has `development`, `preview` and `production` profiles per platform. EAS Build runs
  in the cloud, so no Mac is needed.
- Store listings and screenshots live in `store/ios/` and `store/android/`.
- CI has three separate jobs (`build-ios`, `build-android`, `deploy-web`) so a failure is
  clearly tied to one platform.

## 4. Data model (outline)

- `account`: a person who signs in, by one or more logins that share a verified email. Has roles: `member`, `coach`, `treasurer`, `admin`.
- `person`: a player, adult or junior. Juniors store name and age group only.
- `guardianship`: links an account to the juniors it pays for. A junior can have several.
- `pc_player`: Play-Cricket `member_id` and name, synced nightly. Linked to a `person`.
- `product`: senior membership, junior membership, adult training session, junior training
  session, adult match fee, junior match fee. Prices come from Stripe via Terraform.
- `event`: a training session (created by an admin) or a match (synced from Play-Cricket).
- `charge`: what a person owes, for a membership, a session or a match.
- `payment`: money received, by Stripe or cash. Cash records who marked it and when.
- `audit_log`: every role change, cash mark, link change and refund.

Balance per person is charges minus payments. A payment made in advance sits as credit and is
used when the charge appears.

## 5. Main flows

1. **Membership**: member picks senior or junior membership for themselves or a child, pays,
   and the person shows as a paid member for the season.
2. **Training**: an admin creates sessions. A member pays for a session for themselves or a
   child. The coach sees the paid list for that session and can add someone as paid in cash.
   Because there is no roster, the system cannot know who attended without paying unless the
   coach records it.
3. **Match fee in advance**: fixtures come from Play-Cricket. A player pays for a fixture
   before the game.
4. **Match follow-up**: after the scorecard is published, the system raises a charge for each
   player in the XI, settles it from any advance payment, and lists the rest as unpaid. Unpaid
   players get a reminder. A coach can mark cash.
5. **Coach board**: all players, membership status, and unpaid matches, filterable by team.
6. **Treasurer**: Stripe payouts against the ledger, cash marked by each coach, refunds, CSV
   export.

Players on a scorecard who have no account still get a charge against their Play-Cricket
record. It attaches to their account when they sign up.

## 5a. Reminders

- **Email** is the default channel, sent from the API through Cloudflare Email
  Service (section 6c).
- **WhatsApp groups**: a "share to WhatsApp" button. The coach taps it, WhatsApp opens with the
  reminder and pay link already written, and they choose the existing group and send. It is
  free and needs no approval. It cannot be fully automatic: WhatsApp's official Groups API
  reportedly only works with groups it created itself, caps them at 8 people, and needs an
  Official Business Account (vendor guides checked 2026-12-21, not Meta's own pages).
- **No unofficial WhatsApp bots.** Tools that automate a personal account break WhatsApp's
  terms and risk that number being banned.
- **Telegram**: automatic alerts to a private admin and coach group (payment received, webhook
  failure, unpaid list before a session), using the same bot approach as the `t2-*` apps.
  Messages carry counts and links, not children's names. It is not a channel for parents,
  because they would all have to join Telegram.
- **Automatic one-to-one WhatsApp messages** are possible later: a WhatsApp Business number,
  approved templates, members' phone numbers and consent, at roughly 1p to 2p a message.

## 5b. Spond

Decided 2026-12-21: Subs does not integrate with Spond and does not use it for payments. The
club may still use Spond for its own scheduling. If a coach wants to compare Spond attendance
with who has paid, they do it by hand against the Subs paid list.

## 6. Player linking by name

Chosen approach: auto-match. This is the weakest point in the design, because names are not
proof of identity and the system holds children's records. Safeguards:

- Auto-link only on a single exact match to an unlinked record. Anything else goes to a coach
  to resolve.
- A link grants sight of that person's own charges only. It never exposes contact details.
- Linking to a junior always creates a guardianship that coaches can see, and coaches are
  notified of each new junior link.
- Coaches and admins can unlink. Every link and unlink is in the audit log.
- A record already linked cannot be claimed again without a coach.

## 6b. Email sign-in codes

- Auth0's passwordless email is on its free plan. The user types their email, gets a one-time
  code, and types it in. Nothing to remember and no password to leak.
- **Codes, not links** (changed 2026-12-21). Auth0's hosted login page (Universal Login) does
  not support emailed links. They need the older Classic Login, and they fail if the link is
  opened in a different browser from the one that asked for it, a known problem on iOS.
- The code works the same way on web and in the apps, so email sign-in does not need links that
  open the app.
- An account is matched by verified email address, so someone who first used Google and later
  uses an email code with the same address reaches the same account. That linking rule must be
  tested, because a mistake there is an account takeover route.
- With only three social logins, Clerk's free plan would now fit as well. Auth0 stays the
  choice; this only means the fallback costs nothing.

## 6c. Email sending

Auth0's built-in sender is for development and testing only, so we need our own provider before
real members sign in. Without one, email sign-in is not ready for the January slice.

**Decision (2026-12-21)**: Cloudflare Email Service, for both sign-in codes and reminders. The
domain and API are already on Cloudflare. Facts from the vendors' docs, checked 2026-12-21:

| | Cloudflare Email Service | Resend (fallback) |
|---|---|---|
| Status | Beta | Not checked |
| Sending to members | Needs the Workers Paid plan | Free plan is enough to start |
| Allowance | 3,000 a month, then $0.35 per 1,000 | 3,000 a month, at most 100 a day |
| Daily limit | Starts low for new accounts and grows. The number is not published. | 100 on the free plan |
| Auth0 connection | SMTP | Built-in integration |
| API connection | Workers binding | HTTP API |

Setup, for the test domain first and again for the club domain:

1. Move the Cloudflare account to Workers Paid. Confirm the monthly price at sign-up.
2. Check the domain's existing DMARC record and what else sends mail from it. If there is no
   DMARC record, Cloudflare's setup adds one with `p=reject`, which can cause other mail from
   that domain to be rejected.
3. Onboard the domain under Email Sending. Cloudflare adds the SPF and DKIM records itself.
4. Create an API token with only the `Email Sending: Edit` permission, for Auth0 alone.
5. In Auth0, open Branding > Email Provider, choose SMTP and enter host
   `smtp.mx.cloudflare.net`, port 465, username `api_token`, and the token as the password. The
   token lives only in Auth0, never in a repo.
6. Set the from address on the onboarded domain, then test delivery to Gmail, Outlook and
   iCloud inboxes, including the spam folder.
7. Find the account's daily limit in the Cloudflare dashboard. Ask for an increase if it would
   not cover a busy first session.

Switch to Resend if the daily limit is too low or delivery is unreliable. Sign-in codes matter
more than reminders, so reminders must never use up the daily limit.

## 6a. Identity provider research (2026-12-20)

Facts from each vendor's own pricing and docs pages, checked today:

| | Clerk | Auth0 |
|---|---|---|
| Free allowance | 50,000 monthly retained users | 25,000 monthly active users |
| Social logins on free plan | **Up to 3**. We need 5, so Clerk means the Pro plan. | Unlimited ("subject to system limitations") |
| Cost for our needs | $25 a month, or $20 billed annually | Free |
| Custom domain | Included on free | Included on free, needs a card on file |
| Uptime guarantee | Enterprise plan only | Enterprise plan only |
| All five logins | Yes, all listed for Expo | Yes |
| Expo support | First-party SDK with native Google and Apple sign-in | Browser-based sign-in (from a Clerk-written comparison, to be confirmed in the spike) |
| Roles feature | Not needed | Not on free plan, but not needed: roles live in our database |

Other findings:

- **Clerk reliability**: three full outages in five weeks in early 2026 (10 Feb DNS provider,
  19 Feb database, 10 Mar database migration), each with a published postmortem. Later 2026
  looks quieter. Auth0's incident history was not researched yet.
- **Neither vendor gives an uptime guarantee** at the price a club would pay.
- **X login costs money.** X's API is now pay-per-use with no free tier. Reading a user's
  profile is listed at $0.01. A login probably costs about a penny (my reading of the price
  list, which does not name the login call). It also needs a payment card on an X developer
  account, and X often returns no email address.
- Club usage is a few hundred people, far below every limit above. The only limit that bites
  is Clerk's cap of 3 social logins on its free plan.

**Decision (2026-12-20)**: Auth0 free plan, without X. It still needs confirming on Expo web
and native in the phase 0 spike. Clerk Pro is the fallback if Auth0's Expo experience is poor. Either way the API verifies
standard signed tokens against the provider's public keys and keeps roles itself, so the
provider can be swapped later without touching the ledger.

## 7. Guardrails and shift-left checks

Shared config lives in `icc-subs-hq` and is copied into each repo by a script, so the repos
cannot drift.

**Pre-commit (every repo)**: gitleaks secret scan, block `.env` and key files, large-file
check, conventional commit messages, actionlint, markdown lint.

| Repo | Extra pre-commit checks | Pre-push |
|---|---|---|
| `icc-subs-api` | `cargo fmt --check`, `cargo clippy -D warnings` | `cargo test`, `cargo deny check` |
| `icc-subs-app` | ESLint, Prettier, `tsc --noEmit` | unit tests |
| `icc-subs-infra` | `terraform fmt`, `validate`, tflint (checkov runs in CI) | none |
| `icc-subs-contract` | Spectral lint, breaking-change check against the last release | none |

**CI (GitHub Actions)**: the same checks again, plus tests with coverage, `cargo audit`,
`npm audit`, Semgrep, licence checks, an SBOM, and a contract test that the API matches the
spec. Actions are pinned to commit SHAs. Dependabot raises
security updates at once and routine ones monthly. Each pull request gets a category that says who
merges it (`decisions/0003-change-categories.md`).

**Branch rules**: `main` is protected, changes arrive by pull request, checks must pass, and
history is linear. The repos are public, so GitHub secret scanning with push protection and
CodeQL are switched on as well as gitleaks and Semgrep. Because the code is public, nothing
club-specific or secret may be committed: no member data, no real fixtures in test files, no
tokens, no account IDs.

## 8. Quality standards

- Rust: no `unwrap` or `expect` outside tests, no `unsafe`, typed errors, money as integer
  pence.
- TypeScript: `strict` mode, no `any`, API access only through the generated client.
- Tests: 80% line coverage on the API, 100% on ledger and authorisation code. Every endpoint
  has a test that a different user is refused.
- Stripe, Play-Cricket and the identity provider are mocked in tests. No live calls in
  development (the `cc-demo` rule).
- Database changes only through numbered, forward-only D1 migrations.
- Each significant decision gets a short record in `icc-subs-hq/decisions/`.
- Accessibility: WCAG 2.2 AA on web, screen-reader labels in the apps.

## 9. Security and privacy standards

- **Cards**: Stripe-hosted fields only, which keeps the club at the lightest PCI level (SAQ A).
- **Tokens**: verify signature, issuer, audience and expiry on every request. Roles are held in
  our database, not trusted from the client.
- **Authorisation**: every query is scoped to the caller's own people unless the caller is a
  coach, treasurer or admin. Enforced in one place in the API.
- **Webhooks**: Stripe signature checked, five-minute tolerance, idempotent by Stripe session and person.
- **Cash marking** is the main fraud route. Every mark is logged with the coach's name and
  shown in a treasurer report.
- **Secrets**: only in Cloudflare secrets and GitHub environment secrets. `.env` files are
  never created or read by tooling; repos carry `.env.example` only.
- **Edge**: Cloudflare WAF, rate limits on login and payment routes, Turnstile on sign-up,
  strict CSP and security headers.
- **Children's data and UK GDPR**: store the minimum (name, age group, guardian link). No
  dates of birth, medical notes or photos. Write a data protection impact assessment and a
  privacy notice before launch, set a retention period, and support export and deletion.
  Check the club's ICO registration. Coach access to junior records should be limited to
  people with a current DBS check, recorded by an admin.
- **Operations**: staging and production are separate Cloudflare environments and separate
  Stripe modes. Nightly D1 export to the
  Google Cloud bucket that holds Terraform state, kept for 14 days (`decisions/0004`). Deploys run from CI with scoped API tokens.

## 10. Phases

| Phase | When | Outcome |
|---|---|---|
| 0. January slice | Now to first week of Jan 2027 | Web only: junior winter nets at £6 a session (below). |
| 1. Web launch | Jan to Mar 2027 | Adult training, memberships, top-up credit, cancellations to credit, treasurer export, email reminders. |
| 2. Play-Cricket | Mar to Apr 2027 | Roster sync and name matching, fixtures, advance match fees, scorecard follow-up. |
| 3. Apps | Apr to May 2027 | iOS and Android in the stores, Apple Pay and Google Pay, push reminders. |
| 4. Retire cc-demo | Jun 2027 | Payment Links switched off, history imported. |

### January slice

The first winter nets session is on Thursday 7 January 2027, about two weeks away including
Christmas, on a stack that is new to this project. The slice is therefore as thin as it can be
while still being the real system:

1. Sign in with Auth0 on the web: Google, Apple, Facebook, or a one-time code sent by email.
2. Add a child profile (name and age group).
3. Pay £6 for a junior training session for that child, through Stripe Checkout. The
   price is set on the session in the app.
4. A signed Stripe webhook records the payment.
5. Admins see who has paid for each session, can mark "paid in cash", and can grant the coach
   role. Coaches see the same paid list.
6. The first two admins are named in a deployment setting, not in the public code.

Left out of the slice: credit top-ups, memberships, adult training, Play-Cricket, reminders,
exports and the apps.

**Fallback**: a Stripe Payment Link and QR code for junior winter nets, set to £6 (the 2026
link in `cc-demo` was built for £5). If the slice is not tested and deployed three days before the first session, the first
session runs on the Payment Link and Subs takes over the following week. Payments are never
taken on untested code to hit a date.

**Needed from Sam before the build can deploy**: a Cloudflare account and the domain, an Auth0
tenant, an email provider (section 6c), the social login apps at Google, Apple and Facebook (each takes setup time,
and Facebook and Apple can need verification), and Stripe test and live keys set as
deployment secrets.

**Spikes to run in phase 0**, because they could change the design:

1. Token verification and Stripe webhook signature checks in Rust compiled to WebAssembly.
   Some common Rust crypto crates do not build for Workers.
2. D1 from Rust: transactions and migration tooling for a ledger.
3. Auth0 with Expo on web and native.

## 11. Next actions

1. **Sam**: ask the club's Play-Cricket admin to email <play.cricket@ecb.co.uk> for an API token
   and `site_id`. It needs a signed fair-usage agreement, so it has a lead time.
2. **Sam**: enrol in the Apple Developer Program and Google Play Console. Both need identity
   checks that can take weeks.
3. Answer the open questions below.
4. **Sam**: set up email sending for the test domain (section 6c).
5. Run the three spikes.
6. Build the January slice: contract first, then API, then web screens from the mockups.

## 12. Open questions

1. Winter nets end dates and the junior break. An admin enters the dates in the app.
2. The live club domain, and whether real payments in January may run on a `samlarsen.io`
   address if it is not ready.
3. Access to the old Auth0 account. Google, Apple and Facebook developer accounts are still to
   be created. Email codes alone are enough to start testing.
4. Other prices: adult training, senior and junior membership, match fees, and any sibling or
   family discounts.
5. Top-up amounts, and whether credit expires or is refundable at season end.
6. Who can cancel an event and trigger the credit: coaches, or treasurer only?
7. Do store apps publish under the club's name or Sam's? Apple needs a D-U-N-S number for an
   organisation account.
8. Import existing 2026 payers from the `cc-demo` sheet, or start clean?
