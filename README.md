# Nest

<!-- visual:start -->
<p align="center">
  <img src="assets/readme/card.svg" alt="app-nest: Run a household over the LAN - shopping, chores, who is home." width="100%">
</p>
<!-- visual:end -->

Shopping, chores and bills for one house, exchanged directly between its devices. **No accounts, no
server — the house is the network.**

- **Demo:** https://drsamonline.github.io/app-nest/play/index.html
- **Landing page:** https://drsamonline.github.io/app-nest/
- **Release:** https://github.com/drsamonline/app-nest/releases/tag/app-latest
- **Plan row:** #23 of 37 in `drsamonline/forge` → `QUEUE/PLAN.json`
- **Specs absorbed:** `app-nest` (lead)
- **Licence:** PolyForm Noncommercial 1.0.0
- **Sponsor:** [GitHub Sponsors](https://github.com/sponsors/drsamonline) · [Ko-fi](https://ko-fi.com/matneo) · [PayPal](https://paypal.me/drsohilmomin?locale.x=en_GB&country.x=IN) · [books](https://www.amazon.com/stores/author/B08ZT331LY/allbooks) · UPI `drsohilboi@ybl` — free, offline, no account

## Status

| | |
|---|---|
| **Built** | Members as names; shopping list; chores needing an assignee and a date; bills in integer paise; `merge`/`sync` with monotonic done; payment refused when unshareable; "as of" when no peers; same-device bus. |
| **Release** | Windows EXE, Android APK and Linux binary, built from this source by `app-builder` in CI. |
| **Not built** | **The LAN transport**, so no real multi-device sync; and **"who is home"**, which needs the presence that transport would carry. Both named on the page. |
| **Untested** | Two phones in a real house. The merge is exact and tested; whether last-write-wins per record is the right rule for a family is a judgement, not a test. |

## The spec's "done means", counted

| The spec says | The test |
|---|---|
| an item added on one device appears on the second | added on A, `sync` → present on B, with `at − change < 5000` |
| and an item added on the second appears on the first | added on B, `sync` → present on A; both hold both items |
| a chore marked done on one shows as done on the other | done on A, `sync` → `done === true` on B, and B's open count is 0 |
| neither device requests a host outside the LAN | no fetch/XHR/WebSocket/beacon in the code, no URL in the engine, CSP `connect-src 'none'` |

## The transport gap, stated plainly

The engine takes a bus with `send`/`on` and ships with a **same-device** bus. The demo holds two copies of
the house on one device and syncs them, which is exactly the call a peer link would make. The link itself
is **not built** — a runtime network call is out of scope for this fleet — and the page says so above the
fold rather than pretending.

## Done is monotonic, and that is the whole merge

Newest write wins per record, **except** a chore that is done anywhere stays done. A chore someone has
finished must never flip back to open because another device touched the record later. There is a test
that constructs exactly that case.

## What it will not do

- **Require an account** — a member is a name.
- **Become a social app** — no feed, no follows, no comments.
- **Reopen a finished chore.**
- **Guess an amount** — a non-number is refused with the value shown.
- **Use the internet.**

## When things go wrong

| Case | Behaviour |
|---|---|
| **Bad input** | No assignee and no due date → refused as a wish; a non-numeric amount → refused with the value; an impossible date → refused. |
| **No network** | The house opens as last known, marked "as of <date time>", and a payment is **refused** rather than recorded on one device only. |
| **Storage full or unavailable** | **NOT SAVED**, and the house on screen is unchanged. |
| **Corrupt saved state** | Reported and offered for export, never replaced with an empty house. |

## Tests

```bash
npm test                      # all three suites
node tests/self-tests.js      # engine — 51 assertions
node tests/ui-tests.js        # the page in jsdom — 27 assertions
node tests/page-smoke.js      # every local src/href resolves, nothing off-origin
```

`node test-node.js` runs all 5 suites in one go and prints the total, which is the number this section states:

```
87 passed, 0 failed
```

Mutation-tested six ways on 26/11/2026. Five failed: a one-way sync (crash), a payment with no peers
going through (3 failures), a chore with no assignee accepted (1), a bad amount guessed at (3), no-peers
not marked stale (1). **One survived on the first run** — dropping the done-wins rule — because my fixture
already had the done copy carrying the later timestamp, so newest-wins kept it done anyway. The rule only
matters when an *open* copy is newer, so there is now a test that constructs that case, and the mutation
fails against it.

## Layout

```
docs/index.html            landing page
docs/play/index.html       the app — the house, the list, chores, bills, sync
docs/play/app.js           DOM wiring: add, complete, pay, sync, export, save guard
docs/play/nest-core.js     the engine — items, chores, bills, merge, sync, view, bus, storage
docs/play/web-kit.js       vendored kit (unmodified)
docs/play/export-kit.js    vendored kit (unmodified)
tests/self-tests.js        engine suite (51)
tests/ui-tests.js          page suite (27, jsdom)
tests/page-smoke.js        shape on disk
PAGES.json                 landing = docs/index.html, app = docs/play/index.html
```

## Where the spec was silent, and what was chosen

- **Newest write wins per record, with done monotonic.** A family will edit the same list from two phones; the rule has to be one sentence and one exception.
- **A chore needs both an assignee and a date** — the spec's own wording, and it makes an unassigned chore impossible rather than merely discouraged.
- **A payment needs a peer.** This is the one place the app refuses work it could do locally, and the reason is the spec's: a bill marked paid in one place is a bill someone pays twice.
- **Money is integer paise**, as everywhere else in this fleet.
- **The bus is injected**, so the LAN transport can be added without touching the merge.

## What is not built, and why

**The LAN transport, and "who is home".** Both need a runtime network call, which this fleet does not
make. What ships is the state, the merge and the refusals that would run over that transport — tested,
with the gap stated on the page.