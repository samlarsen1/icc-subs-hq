// Subs mockup screens. Plain HTML strings so index.html and demo.html work from file://
// All names, dates and amounts are invented for illustration. No real member data.

const BALL = `<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="#a8281f"/><path d="M8 9c7 8 7 18 0 26M36 9c-7 8-7 18 0 26" fill="none" stroke="#f6e7c8" stroke-width="2" stroke-dasharray="3 3"/></svg>`;

const status = (cls = "") =>
  `<div class="statusbar ${cls}"><span>9:41</span><span class="dots">•••</span></div>`;

const tabs = (on, items) =>
  `<div class="tabs">${items
    .map((t) => `<div class="${t === on ? "on" : ""}"><span><i></i>${t}</span></div>`)
    .join("")}</div>`;

const parentTabs = (on) => tabs(on, ["Home", "Pay", "History", "Account"]);
const coachTabs = (on) => tabs(on, ["Sessions", "Players", "Matches", "Account"]);

const SCREENS = {
  signin: {
    title: "Sign in",
    html: `${status()}
    <div class="body" style="padding:26px 22px;gap:14px">
      <div style="margin-top:34px" class="logo">${BALL}<span>Subs</span></div>
      <div style="text-align:center" class="note">Ickleford Cricket Club<br>Memberships, training and match fees</div>
      <div style="flex:1"></div>
      <div class="stack">
        <div class="btn outline" id="t-google"><span class="glyph" style="background:#4285f4">G</span>Continue with Google</div>
        <div class="btn dark"><span class="glyph" style="background:#444">A</span>Continue with Apple</div>
        <div class="btn outline"><span class="glyph" style="background:#1877f2">f</span>Continue with Facebook</div>
        <div class="divider">or</div>
        <div class="btn outline" id="t-email">Email me a sign-in link</div>
      </div>
      <div class="note" style="text-align:center;margin:6px 0 10px">No password to remember. We never see your card details.</div>
    </div>`,
  },

  magic: {
    title: "Email sign-in link",
    html: `${status()}
    <div class="body center">
      <div class="logo" style="font-size:26px">${BALL}<span>Subs</span></div>
      <div class="big" style="margin-top:18px">Check your email</div>
      <div class="note" style="font-size:14px">We sent a sign-in link to</div>
      <div class="field" style="text-align:left"><label>Email</label><div class="value">priya@example.com</div></div>
      <div class="card hero" style="text-align:left">
        <div class="name">Tap the link to sign in</div>
        <div class="meta">It works once and expires in 10 minutes. On your phone it opens Subs directly.</div>
      </div>
      <div class="note">Wrong address? Go back</div>
    </div>`,
  },

  addchild: {
    title: "Add a child",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Step 1 of 2</div><h1>Add your child</h1><div class="sub">We only keep a name and age group.</div></div>
    <div class="body">
      <div class="field focus"><label>First name</label><div class="value">Arjun</div></div>
      <div class="field"><label>Last name</label><div class="value">Shah</div></div>
      <div class="h2">Age group</div>
      <div class="seg"><span>U9</span><span class="on">U11</span><span>U13</span><span>U15</span><span>U17</span></div>
      <div class="card">
        <div class="meta">No date of birth, medical notes or photos are stored. You can remove a child at any time.</div>
      </div>
      <div style="flex:1"></div>
      <div class="btn primary" id="t-save">Save and continue</div>
    </div>`,
  },

  home: {
    title: "Parent home",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Ickleford CC</div><h1>Hello, Priya</h1><div class="sub">2 players on your account</div></div>
    <div class="body">
      <div class="card hero">
        <div class="meta">Next session</div>
        <div class="name" style="font-size:17px">Junior winter nets</div>
        <div class="meta">Wed 6 Jan, 6:00pm · Sports hall</div>
        <div class="row" style="margin-top:12px;border:0;padding:0">
          <div class="grow"><span class="amount" style="font-size:20px">£6</span> <span class="meta">per child</span></div>
          <div class="btn primary small" id="t-pay">Pay now</div>
        </div>
      </div>
      <div class="h2">Your players</div>
      <div class="card">
        <div class="row"><div class="avatar">AS</div><div class="grow"><div class="name">Arjun Shah</div><div class="meta">Under 11</div></div><span class="chip due">Not paid</span></div>
        <div class="row"><div class="avatar alt">MS</div><div class="grow"><div class="name">Maya Shah</div><div class="meta">Under 9</div></div><span class="chip due">Not paid</span></div>
      </div>
      <div class="btn outline">Add another child</div>
    </div>
    ${parentTabs("Home")}`,
  },

  choose: {
    title: "Choose who is training",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Step 2 of 2</div><h1>Junior winter nets</h1><div class="sub">Wed 6 Jan, 6:00pm · Sports hall</div></div>
    <div class="body">
      <div class="h2">Who is training?</div>
      <div class="card">
        <div class="row"><div class="check on"></div><div class="grow"><div class="name">Arjun Shah</div><div class="meta">Under 11</div></div><span class="amount">£6.00</span></div>
        <div class="row"><div class="check on"></div><div class="grow"><div class="name">Maya Shah</div><div class="meta">Under 9</div></div><span class="amount">£6.00</span></div>
      </div>
      <div class="total"><span class="name">Total</span><span class="amount">£12.00</span></div>
      <div style="flex:1"></div>
      <div class="btn primary" id="t-continue">Continue to payment</div>
      <div class="lock">Secure payment by Stripe</div>
    </div>`,
  },

  checkout: {
    title: "Pay",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Step 2 of 2</div><h1>Junior winter nets</h1><div class="sub">Wed 6 Jan, 6:00pm · Sports hall</div></div>
    <div class="body"><div class="card"><div class="row"><div class="grow name">Arjun Shah</div><span class="amount">£6.00</span></div><div class="row"><div class="grow name">Maya Shah</div><span class="amount">£6.00</span></div></div></div>
    <div class="sheet-dim"></div>
    <div class="sheet">
      <div class="grab"></div>
      <div class="total"><span class="name">Ickleford Cricket Club</span><span class="amount">£12.00</span></div>
      <div class="btn dark" id="t-wallet">Pay with phone wallet</div>
      <div class="divider">or pay by card</div>
      <div class="field"><label>Card number</label><div class="value" style="color:#9aa39d">1234 1234 1234 1234</div></div>
      <div class="row" style="gap:10px"><div class="field grow"><label>Expiry</label><div class="value" style="color:#9aa39d">MM / YY</div></div><div class="field grow"><label>CVC</label><div class="value" style="color:#9aa39d">123</div></div></div>
      <div class="lock">Card details go straight to Stripe. The club never sees or stores them.</div>
    </div>`,
  },

  paid: {
    title: "Paid",
    html: `${status()}
    <div class="body center">
      <div class="tick"></div>
      <div class="big">All paid</div>
      <div class="note" style="font-size:14px">£12.00 for Junior winter nets, Wed 6 Jan</div>
      <div class="card" style="text-align:left">
        <div class="row"><div class="avatar">AS</div><div class="grow name">Arjun Shah</div><span class="chip paid">Paid</span></div>
        <div class="row"><div class="avatar alt">MS</div><div class="grow name">Maya Shah</div><span class="chip paid">Paid</span></div>
      </div>
      <div class="note">A receipt is on its way to your email. The coach can already see both names on the list.</div>
      <div class="btn primary" style="margin-top:8px">Done</div>
    </div>`,
  },

  coach: {
    title: "Coach: who has paid",
    html: (cashDone) => `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Coach view</div><h1>Junior winter nets</h1><div class="sub">Wed 6 Jan, 6:00pm · Sports hall</div></div>
    <div class="body">
      <div class="stats">
        <div class="stat paid"><b>14</b><span>Paid online</span></div>
        <div class="stat cash"><b>${cashDone ? 3 : 2}</b><span>Cash</span></div>
        <div class="stat due"><b>${cashDone ? 1 : 2}</b><span>Not yet</span></div>
      </div>
      <div class="card">
        <div class="row"><div class="avatar">AS</div><div class="grow"><div class="name">Arjun Shah</div><div class="meta">U11</div></div><span class="chip paid">Paid</span></div>
        <div class="row"><div class="avatar alt">MS</div><div class="grow"><div class="name">Maya Shah</div><div class="meta">U9</div></div><span class="chip paid">Paid</span></div>
        <div class="row"><div class="avatar">TB</div><div class="grow"><div class="name">Toby Bennett</div><div class="meta">U11</div></div><span class="chip cash">Cash</span></div>
        <div class="row"><div class="avatar alt">LO</div><div class="grow"><div class="name">Leo Okafor</div><div class="meta">U13</div></div>${
          cashDone
            ? `<span class="chip cash">Cash</span>`
            : `<div class="btn outline small" id="t-cash">Mark cash</div>`
        }</div>
        <div class="row"><div class="avatar">EH</div><div class="grow"><div class="name">Ella Hughes</div><div class="meta">U11</div></div><div class="btn outline small">Mark cash</div></div>
      </div>
      <div class="btn outline" id="t-share">Send reminder to the group</div>
    </div>
    ${coachTabs("Sessions")}`,
  },

  cash: {
    title: "Coach: mark paid in cash",
    html: (s) => `${s}
    <div class="sheet-dim"></div>
    <div class="sheet">
      <div class="grab"></div>
      <div class="big" style="font-size:20px">Mark as paid in cash?</div>
      <div class="card"><div class="row"><div class="avatar alt">LO</div><div class="grow"><div class="name">Leo Okafor</div><div class="meta">Junior winter nets, Wed 6 Jan</div></div><span class="amount">£6.00</span></div></div>
      <div class="note">Recorded under your name with today's date, and shown to the treasurer.</div>
      <div class="btn primary" id="t-confirm">Yes, £6 received in cash</div>
      <div class="btn outline">Cancel</div>
    </div>`,
  },

  board: {
    title: "Coach: all players",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Coach view</div><h1>Players</h1><div class="sub">Membership and match fees at a glance</div></div>
    <div class="body">
      <div class="seg"><span class="on">All</span><span>Juniors</span><span>1st XI</span><span>2nd XI</span><span>Owing</span></div>
      <div class="card">
        <div class="row"><div class="avatar">JR</div><div class="grow"><div class="name">Jamie Reid</div><div class="meta">1st XI · Member 2027</div></div><span class="chip paid">Up to date</span></div>
        <div class="row"><div class="avatar alt">HP</div><div class="grow"><div class="name">Hannah Patel</div><div class="meta">2nd XI · Member 2027</div></div><span class="chip due">Owes £10</span></div>
        <div class="row"><div class="avatar">OK</div><div class="grow"><div class="name">Owen Kelly</div><div class="meta">1st XI · Membership due</div></div><span class="chip due">Owes £95</span></div>
        <div class="row"><div class="avatar alt">AS</div><div class="grow"><div class="name">Arjun Shah</div><div class="meta">U11 · Junior member</div></div><span class="chip paid">Up to date</span></div>
        <div class="row"><div class="avatar">NW</div><div class="grow"><div class="name">Noah Wright</div><div class="meta">2nd XI · Member 2027</div></div><span class="chip cash">Credit £20</span></div>
      </div>
      <div class="note" style="text-align:center"><span class="chip soon">Coming for the 2027 season</span></div>
    </div>
    ${coachTabs("Players")}`,
  },

  match: {
    title: "Player: match fee",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Ickleford CC</div><h1>Hello, Hannah</h1><div class="sub">Credit on account: £20.00</div></div>
    <div class="body">
      <div class="card hero">
        <div class="meta">You played on Saturday</div>
        <div class="name" style="font-size:17px">2nd XI v Riverside CC</div>
        <div class="meta">From the Play-Cricket scorecard</div>
        <div class="row" style="margin-top:12px;border:0;padding:0">
          <div class="grow"><span class="amount" style="font-size:20px">£10</span> <span class="meta">match fee</span></div>
          <div class="btn primary small" id="t-credit">Use credit</div>
        </div>
      </div>
      <div class="h2">Coming up</div>
      <div class="card">
        <div class="row"><div class="avatar ball">17</div><div class="grow"><div class="name">2nd XI v Mill Lane CC</div><div class="meta">Sat 17 Apr · Away</div></div><div class="btn outline small">Pay early</div></div>
        <div class="row"><div class="avatar ball">24</div><div class="grow"><div class="name">2nd XI v Oakfield CC</div><div class="meta">Sat 24 Apr · Home</div></div><div class="btn outline small">Pay early</div></div>
      </div>
      <div class="btn outline">Top up credit</div>
      <div class="note" style="text-align:center"><span class="chip soon">Coming for the 2027 season</span></div>
    </div>
    ${parentTabs("Home")}`,
  },

  treasurer: {
    title: "Treasurer: money in",
    html: `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Treasurer view</div><h1>January 2027</h1><div class="sub">Everything in one place, ready to export</div></div>
    <div class="body">
      <div class="card">
        <div class="total"><span class="name">Received</span><span class="amount">£1,146.00</span></div>
        <div class="meta" style="margin:8px 0 4px">Online by card · £1,062.00</div>
        <div class="bar"><i style="width:93%"></i></div>
        <div class="meta" style="margin:10px 0 4px">Cash marked by coaches · £84.00</div>
        <div class="bar"><i class="cash" style="width:7%"></i></div>
      </div>
      <div class="h2">Cash by coach</div>
      <div class="card">
        <div class="row"><div class="avatar">DM</div><div class="grow"><div class="name">Dan Marsh</div><div class="meta">9 payments</div></div><span class="amount">£54.00</span></div>
        <div class="row"><div class="avatar alt">RT</div><div class="grow"><div class="name">Ruth Taylor</div><div class="meta">5 payments</div></div><span class="amount">£30.00</span></div>
      </div>
      <div class="btn outline">Export spreadsheet</div>
      <div class="note" style="text-align:center">Every cash entry shows who recorded it and when.</div>
    </div>
    ${tabs("Money", ["Money", "Players", "Events", "Account"])}`,
  },
};

// Pay by Bank. Fees are Stripe's published UK rates, checked 2026-12-27: card 1.5% + 20p, Pay by
// Bank 0.5% + 20p. For 100 players and 10 sessions each: 1,000 x 29p = £290 and 100 x 50p = £50.
const step = (picture, text) =>
  `<div style="flex:1;text-align:center"><svg viewBox="0 0 64 84" width="58" height="76" aria-hidden="true"><rect x="8" y="2" width="48" height="80" rx="9" fill="#fffdf8" stroke="#143d27" stroke-width="3"/>${picture}</svg><div style="font-size:12px;font-weight:600;line-height:1.25;margin-top:2px">${text}</div></div>`;
const bankSteps = `<div style="display:flex;gap:6px;margin:10px 0 12px">
  ${step('<rect x="16" y="16" width="32" height="13" rx="4" fill="#1f5a3a"/><rect x="16" y="34" width="32" height="13" rx="4" fill="#c9dfcf"/><rect x="16" y="52" width="32" height="13" rx="4" fill="#c9dfcf"/>', "Choose your bank")}
  ${step('<path d="M17 34 32 23l15 11z" fill="#1f5a3a"/><path d="M21 38v11M32 38v11M43 38v11M17 54h30" stroke="#1f5a3a" stroke-width="4"/>', "Approve in your bank's app")}
  ${step('<circle cx="32" cy="41" r="16" fill="#1f5a3a"/><path d="m24 41 6 6 11-12" fill="none" stroke="#fff" stroke-width="4"/>', "Back here, all paid")}
</div>`;
const feeBar = (label, pounds, cls) =>
  `<div class="meta" style="display:flex;justify-content:space-between;margin:7px 0 3px;color:var(--ink)"><span>${label}</span><b>£${pounds}</b></div><div class="bar"><i class="${cls}" style="width:${(pounds / 290) * 100}%"></i></div>`;
const payByBank = (hidden) => `${status("on-green")}
    <div class="appbar"><div class="eyebrow">Pay</div><h1>10 training sessions</h1><div class="sub">Arjun and Maya can both use them</div></div>
    <div class="body">
      ${
        hidden
          ? ""
          : `<div class="card hero">
        <div class="name" style="font-size:17px">Help the club keep more of your money</div>
        <div class="meta">Paying by bank, or for several sessions at once, costs the club less in fees.</div>
        ${bankSteps}
        <div class="name" style="font-size:13px">Fees if 100 players each pay for 10 sessions</div>
        ${feeBar("By card, every week", 290, "cash")}
        ${feeBar("10 at once, by bank", 50, "")}
        <div class="name" style="margin-top:10px;color:var(--green)">About £240 more for the club</div>
        <div class="meta" style="margin-top:8px;text-decoration:underline">Don't show this again</div>
      </div>`
      }
      <div class="total"><span class="name">Total</span><span class="amount">£60.00</span></div>
      <div class="btn primary" style="height:58px"><span style="text-align:center;line-height:1.2">Pay by bank<br><span style="font-size:12px;font-weight:500">Costs the club least</span></span></div>
      <div class="btn outline">Pay by card</div>
      <div class="lock">You pay the same either way. Secure payment by Stripe.</div>
      ${hidden ? '<div class="lock" style="text-decoration:underline">Why pay by bank?</div>' : ""}
    </div>`;
SCREENS.bankMessage = { title: "Pay by bank: the message", html: payByBank(false) };
SCREENS.bankHidden = { title: "Pay by bank: message hidden", html: payByBank(true) };

// Resolve screens that depend on state into plain HTML.
SCREENS.coachBefore = { title: "Coach: who has paid", html: SCREENS.coach.html(false) };
SCREENS.coachAfter = { title: "Coach: cash recorded", html: SCREENS.coach.html(true) };
SCREENS.cash = { title: "Coach: mark paid in cash", html: SCREENS.cash.html(SCREENS.coach.html(false)) };
delete SCREENS.coach;

const SUBS_BALL = BALL;
