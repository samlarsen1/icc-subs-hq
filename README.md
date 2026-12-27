# icc-subs-hq

Subs headquarters: plan, architecture, standards and shared guardrails for the Ickleford CC payments system.

Start with [PLAN.md](PLAN.md).

Repos: `icc-subs-hq`, `icc-subs-contract`, `icc-subs-api`, `icc-subs-app`, `icc-subs-infra`.

## Running it all on your machine

With `icc-subs-api` and `icc-subs-app` set up next to this repo, this runs both, along with
Stripe's test messages, in one terminal. Ctrl+C stops everything.

```sh
scripts/dev.sh
```

It uses whichever branches they are on. Payments are only confirmed if the Stripe CLI is installed
and signed in (`stripe login`) to the sandbox whose key the API uses.

## Backlog

Features and bugs for every Subs repo are
[issues in this repo](https://github.com/samlarsen1/icc-subs-hq/issues).
[Add a feature](https://github.com/samlarsen1/icc-subs-hq/issues/new?template=feature.yml).
