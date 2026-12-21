# 0002: Email sign-in codes and email sending

Date: 2026-12-21. Status: accepted.

## Decision

- Email sign-in uses a one-time code, not a link.
- Cloudflare Email Service sends the sign-in codes (from Auth0 over SMTP) and the reminders
  (from the API). Resend is the fallback.

## Why

- Auth0 Universal Login does not support emailed links. Classic Login does, but the link fails
  when opened in a different browser from the one that asked for it.
- Auth0's built-in sender is not for production.
- The domain and API are already on Cloudflare, which sets up SPF and DKIM itself.

## Consequences

- Sending to members needs the Workers Paid plan.
- Cloudflare's service is in beta and its starting daily limit is not published, so check the
  limit and test delivery before launch.
- Email sign-in no longer needs links that open the app.
