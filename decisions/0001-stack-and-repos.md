# 0001: Stack and repository layout

Date: 2026-12-20. Status: accepted.

## Decision

- Five public repos named `icc-subs-*`: hq, contract, api, app, infra.
- Clients: one Expo / React Native codebase for iOS, Android and web.
- API: Rust on Cloudflare Workers with D1.
- Identity: Auth0 free plan with Google, Apple, Facebook and passwordless email.
- Payments: Stripe, confirmed only by signed webhooks.

## Why

- One client codebase is the only realistic option for a single developer, and Expo's cloud
  builds remove the need for a Mac.
- Rust on Workers is officially supported by Cloudflare and costs almost nothing at club
  volume. Go on Workers is community-supported only.
- A managed identity provider carries less risk than hand-built login for a system holding
  children's records. X was dropped because its API charges per login.
- Public repos get branch protection, secret scanning and CodeQL without a paid plan.

## Consequences

- Nothing club-specific or secret may ever be committed.
- Some Rust crypto crates do not build for Workers, so token and webhook verification need a
  spike before the January slice.
- A change to the API shape touches three repos: contract, api and app.
