# Subs mockups

Design mockups for showing coaches and committee members how Subs will look. They are not the
working app. All names, dates and amounts are invented.

| File | What it is |
|---|---|
| `video/subs-demo.mp4` | 83-second walkthrough with captions and sound. Share this one. |
| `index.html` | Every screen side by side. Open it in a browser. |
| `demo.html` | The walkthrough as a looping web page (silent). |
| `stills/` | Each screen as a PNG, for slides or WhatsApp. |
| `screens.js`, `screens.css` | The screens themselves. Edit these to change a mockup. |
| `tools/` | Scripts that render the stills, the frames and the soundtrack. |

## Rebuild after a change

```sh
tools/build-video.sh
```

The soundtrack is synthesised by `tools/soundtrack.py` from sine waves and noise (a short
original tune, birdsong, a bat-on-ball knock on each tap, and applause), so it has no licensed
samples.

## What the walkthrough shows

1. **Parents**: sign in with Google, Apple, Facebook or an email link; add a child; pay £6 for
   junior winter nets; get a receipt.
2. **Coaches**: see who has paid for a session, mark someone as paid in cash, see every
   player's status.
3. **The season**: match fees raised from the Play-Cricket scorecard, credit, and the
   treasurer's view.

Screens marked "Coming for the 2027 season" are planned, not part of the January release.
