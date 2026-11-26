BUILD PROMPT — Nest   (plan row #23 of 37)

## Inputs

```
APP:        Nest
SPEC:       QUEUE/app-nest.md
REPO:       https://github.com/drsamonline/app-nest   (empty)
            the plan also matches: household, nest, app-nest
PLAN_ROW:   #23
MERGED:     nest, paper-trail, wardrobe, family-medicine
```

This build absorbs 4 specs into one app. Their must-nots still bind, and all of them are quoted below.

Needs before it can ship: LAN transport (room-kit)

**Note before starting:** Cap at three modules; the largest merge in the queue.

---

## What you are building

One app, from its spec, into that repo. Nothing else. Not a second app, not a kit unless the
spec needs one, not a refactor of a neighbour.

### The house rules (they are not preferences)

- **Offline-first, always.** No server, no account, no telemetry, no network call at runtime.
  If the app needs a model, it ships in the app or the app says what it cannot do.
- **Single-file where possible.** One `docs/play/index.html` with its kits beside it. The
  build kit (`app-builder`) turns that into a Windows EXE and an Android APK — so the same
  bytes must work as a file:// page, an installed PWA and an APK.
- **The spec's "what it must NOT do" are test assertions, not prose.** Each one becomes a
  named test that fails if the app ever does it.
- **The spec's "what it does when things go wrong" is four cases**, and all four ship:
  bad input, no network, storage full or unavailable, corrupt saved state. An app that
  silently treats "no data" as "no matches" is not done.
- **Nothing is fabricated.** No invented data, no placeholder screenshot presented as a live
  capture, no badge nobody measures, no sample corpus passed off as the real thing. If an
  asset must be supplied by the owner, say so and leave the slot visibly empty.
- **India is the default audience**: ₹, lakh/crore, metric, dd/mm/yyyy, IST, and the local
  examples before the international ones.
- **Licence:** PolyForm Noncommercial 1.0.0 unless the spec says otherwise; SPDX headers on
  every source file; `data/SOURCE.md` recording the source, the licence of the **data**, and
  the fetch date for anything not written by us.

### Step 0 — Preflight (before you claim anything is missing)

1. Read the spec. Read its master-list row. Read its `PLAN.json` row, including `members` —
   a merged build's other specs are in `QUEUE/archive/` and their must-nots still apply.
2. **Rule 0: check the estate first.** Search the org for an app that already does this job.
   If one does, stop and report the collision with the repo name. Building the second version
   of a shipped app is the most expensive mistake available here.
3. Ask which credential you are holding. A `gh` 404 is a wrong credential, never proof of
   absence. Any finding of "impossible" must name the credential it was attempted with.
4. **You cannot create repositories.** If the repo does not exist, that is the owner's step —
   say so and stop. An empty repo that exists is yours to fill.

### Step 1 — Scope it in writing, before code

Produce a short block and keep it for the final report:

- the job, in one sentence;
- the mechanic that makes it not-generic, in one sentence;
- every **must-not**, as a test name;
- the four failure cases, as behaviour;
- the kits it needs (from the spec) and whether each already exists;
- what the app will **not** do in v1, explicitly.

If the app needs a capability no kit has: create the kit first, with its own test, and say so.

### Step 2 — Scaffold, do not hand-roll

`python3 scripts/new-app.py <app-id>` writes the shape:

```
docs/index.html          landing page (what it is, honest status, how to run it)
docs/play/index.html     the app itself
docs/play/*.js           the kits it vendors, next to the page that loads them
tests/self-tests.js      assertions, no framework
PAGES.json               the page manifest
README.md                what it does, how to run, what is not built
```

**Then prove the shape before you fill it:** every `<script src>` in the page must resolve to
a file that exists beside it. A scaffold has shipped here before with the kits in the wrong
folder, and the page 404'd its own runtime while the build stayed green.

If the repo is empty and `scripts/` is not available to you, build the same shape by hand —
the file list above is the contract, not the script.

### Step 3 — Build to the spec

Work the spec top to bottom. Where the spec is silent, choose the smaller behaviour and say
so in the report. Where the spec and the master-list one-liner disagree, **the spec body
wins** and the disagreement goes in the report (five such contradictions are already known).

### Step 4 — Tests that could fail

- `node tests/self-tests.js` — every must-not is an assertion; every failure case is a case.
- Print the count. A suite of 0 assertions is a failure, not a pass.
- **Mutation-test it**: break three things on purpose (remove a guard, make a refused input
  succeed, report a failed save as saved) and confirm the suite goes red each time. Restore.
- If the suite cannot go red, it is documentation, not a test.

### Step 5 — Deliver

- Pages on, demo live at `https://drsamonline.github.io/<repo>/`, and the demo **is** the app
  (no separate build of the page).
- A release with the EXE and APK from `app-builder`, built from the same source.
- Topics set (they are the discovery surface), licence headers, `CHANGELOG.md`, `NOTICE`.
- README states the real status: what works, what does not, what is untested.

### Step 6 — Record it

- Append one line to `PROGRESS.log`: what was built, the test counts, the demo URL, what was
  **not** built and why.
- **Do not edit `QUEUE/PLAN.json`.** `tools/queue-sync.py` flips the row to `built` when the
  repo and its Pages answer. Writing `built` by hand is how a plan starts lying.
- Do not edit `ACTIONS.md` — its build order is generated.

### Step 7 — Report in this shape

```
APP      <name>  (plan row #<order>, <n> specs merged)
REPO     <url>   commit <sha>
DEMO     <url>
TESTS    <n>/<n> assertions, mutation-tested <n> ways
BUILT    <the features that exist>
NOT BUILT <the features the spec asks for that do not, and why>
MUST-NOT <each one, and the test that holds it>
NEEDS    <what only the owner can supply: assets, keys, data, a decision>
NEXT     <the smallest honest next step for this app, or "done">
```

Never write "done" for a feature you did not prove. `unverified` with the reason is a better
line than a green claim.

---

## Definition of done (the owner's, not yours)

> A working app, with a working release, a landing page, and a live demo where the app is a
> web app — and the tests that prove the must-nots, run in CI.

Anything less is `partial`, and the report says which of the three is missing.

---

## When you are blocked

Say which of these it is, in one line, and stop:

- **no spec** → the spec is the next step, not the code;
- **the app already exists** → name the repo and the overlapping features;
- **the repo does not exist** → the owner creates it; you cannot;
- **a capability no kit has** → the kit is the next step;
- **an asset only the owner has** (a photo, a UPI ID, a licensed corpus, a key) → build the
  slot, leave it visibly empty, name what is needed;
- **a credential that cannot see the thing** → name the credential, not a verdict.

---

## The five ways this has gone wrong before

1. **Built the second version of a shipped app** — Rule 0 exists because of it.
2. **Shipped a scaffold whose page could not load its own kits** — prove every `src` resolves.
3. **Claimed a badge or a status nobody measures** — a green shield that lies is worse than none.
4. **Logged "done" from an exit code** — the verdict is the artifact on the branch, not git's
   exit status.
5. **Reported the system blocked on the strength of the wrong credential** — a 404 is a
   credential, not a fact.

---

# THE SPEC — Nest (`app-nest`)

# Nest

- **id:** app-nest
- **category:** Life-management apps
- **tier:** Legendary
- **source:** the app master list, #67
- **status:** READY - spec written (the earlier one was a tagline, not a spec)

## Pitch

A household operating system: chores, bills, groceries, repairs, shared over the LAN.

## The job

- Run a household over the LAN: shopping, chores, who is home.

## The mechanic

- It works from the HOUSE, not a server: every device sees the same state because they exchange it directly, so it works when the internet does not.

## What it must NOT do

- become a social app or require accounts. The house is the network.

## What it does when things go wrong

- **Bad input** — a chore or bill with no assignee and no due date is refused, and an amount that is not
  a number is refused with the value shown.
- **No network** — the LAN is the network: with no peers the house state opens as last known, marked
  "as of <time>", and the app refuses to record a payment it cannot share, because a bill marked paid
  on one device only is a bill someone pays twice.
- **Storage full or unavailable** — the change is not written and the app says so; it is never shown as
  shared with the household.
- **Corrupt saved state** — an unreadable house state is quarantined and reported, and never merged into
  a live one, which would corrupt every device's copy at once.

## Kits it will need

- `web-kit` for the shell, storage and the PWA
- `web-kit`, `lan-kit`

## The data

- the house's state, held by the devices on the local network.

## Done means


- A shopping item added on one device appears on a second device **on the same Wi-Fi within 5 seconds**, with the internet disconnected on both — and an item added on the second appears on the first the same way. A chore marked done on one device shows as done on the other rather than as still open. Neither device requests any host outside the LAN.

---

# SPECS THIS BUILD ABSORBS (3)

## `app-paper-trail` — Paper Trail

**Pitch**

A vault for every document — insurance, IDs, warranties — with expiry reminders.

**The job**

- Keep the documents that matter, and find them when you need them.

**The mechanic**

- It stores by EVENT, not by folder: 'the house', 'the car', 'the insurance' - so a document is found by what it is for.

**What it must NOT do**

- be a filing cabinet with a tree. The events are the folders.

**What it does when things go wrong**

- **Bad input** — a document with neither an expiry date nor an explicit *no expiry* cannot be saved, and
  a file the browser cannot read is refused by name.
- **No network** — nothing changes. The documents never leave the device.
- **Storage full or unavailable** — the upload fails loudly and the document is not listed. A document on
  the list is one that was actually stored.
- **Corrupt saved state** — an unreadable vault is reported and never replaced with an empty one, because
  an empty vault reads as "no documents". The raw store is offered for export as the only safe recovery.

**Kits it will need**

- `web-kit` for the shell, storage and the PWA
- web-kit, search-kit, export-kit

## `app-wardrobe` — Wardrobe

**Pitch**

Digitise your clothes once; get outfits and a "you already own this" check before buying.

**The job**

- Know what you own, what you wear, and what you never do.

**The mechanic**

- It measures WEAR: an item you have not worn in a year is visible, so the wardrobe tells you something about yourself.

**What it must NOT do**

- be a fashion app. It counts what you wear.

**What it does when things go wrong**

- **Bad input** — an item with no category is filed as unsorted and named as such, rather than guessed
  into a category that would skew the outfits. A photo that will not load is kept as an item without
  one, marked as such.
- **No network** — nothing changes. The wardrobe is on the device.
- **Storage full or unavailable** — the item is not saved and the app says so; it does not appear in
  the wardrobe and then vanish, which would make "you already own this" wrong.
- **Corrupt saved state** — an unreadable wardrobe is reported and offered for export; wear counts are
  computed only over what reads cleanly, and the app says how many items were excluded.

**Kits it will need**

- `web-kit` for the shell, storage and the PWA
- web-kit, export-kit

## `app-family-medicine` — Family Medicine

**Pitch**

Shared medicine schedule for a household, with a basic interaction warning.

**The job**

- Keep the family's medicines, allergies and doses in one place.

**The mechanic**

- It is built around the HOUSEHOLD: one record per person, and a shared 'what do we have' that the whole family can read.

**What it must NOT do**

- give medical advice. It records what the family takes and is allergic to.

**What it does when things go wrong**

- **Bad input** — a medicine with no person, or a dose with no unit, is refused with the field named. An
  allergy is stored against the PERSON who has it, so it can never raise a warning on someone else's
  medicine — the done-means already tests that direction, and this is the same rule for a missing person.
- **No network** — nothing changes. The interaction table is bundled and the records are on the device.
- **Storage full or unavailable** — the medicine is not saved and **no warning is computed from a record
  that was not stored**. The app says the entry was not kept.
- **Corrupt saved state** — an unreadable encrypted store is reported as unreadable and is **never opened
  as an empty household**. An empty household reads as "no allergies recorded", and a missing allergy
  warning is the failure that harms someone.

**Kits it will need**

- `web-kit` for the shell, storage and the PWA
- web-kit, crypto-kit, export-kit

---

## After the build

- Append one line to `PROGRESS.log`. Do **not** edit `QUEUE/PLAN.json` — `tools/queue-sync.py` moves row #23 to `built` when the repo and its Pages answer.
- Report in the shape the brief asks for. Anything you did not prove is `unverified`, not done.
