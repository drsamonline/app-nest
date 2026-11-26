# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Dates: dd/mm/yyyy.

## [Unreleased]

## [1.0.0] — 26/11/2026

### Added
- **The house**: members as names and nothing else — no accounts, no passwords, no logins.
- A **shopping list**; **chores** that need both an assignee and a due date (an unassigned, undated chore is refused as a wish, not a chore); **bills** with exact rupee amounts in integer paise.
- **`merge`/`sync`**: two copies of the house come to the same state. An item added on either side is on both, and a chore done on either side reads done on both — **done is monotonic**, so a later-but-open copy cannot reopen it.
- A **payment is refused when it cannot be shared**: a bill marked paid on one device only is a bill someone pays twice.
- With no peers the house opens **as last known**, marked "as of <date time>".
- Refusals: no chore name, no assignee, no due date, an impossible date, a non-numeric amount (with the value shown).
- An unreadable house is reported and offered for export, never replaced with an empty one.
- A failed save says **NOT SAVED** and leaves the house on screen as it is.
- A **same-device bus**, with the LAN transport named as **not built** on the page, in the README and in NOTICE.
- PWA shell, CI (51 engine assertions + 27 in jsdom + page smoke), and the app-builder pipeline pinned to the canonical SHA for the EXE/APK/Linux release.

### Not built
- The LAN transport, and therefore real multi-device sync; also "who is home", which needs the presence that transport would carry.
