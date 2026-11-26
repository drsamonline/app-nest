#!/usr/bin/env node
/* self-tests — Nest. SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 · (c) 2026 Dr Sohil Momin
 * The spec's done-means: "A shopping item added on one device appears on a second device on the same
 * Wi-Fi within 5 seconds ... and an item added on the second appears on the first the same way. A chore
 * marked done on one device shows as done on the other rather than as still open. Neither device
 * requests any host outside the LAN." */
"use strict";
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, "..");
var N = require(path.join(ROOT, "docs", "play", "nest-core.js"));
var passed = 0, failed = [], group = "";
function section(n) { group = n; }
function ok(n, c, d) { if (c) { passed++; return; } failed.push(group + " :: " + n + (d ? " — " + d : "")); }
function eq(n, a, b) { ok(n, a === b, "expected " + JSON.stringify(b) + ", got " + JSON.stringify(a)); }
function read(f) { return fs.readFileSync(path.join(ROOT, f), "utf8"); }
function stripComments(s) { return s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""); }

section("done means — an item added on one device appears on the second, both ways");
var A = N.addMember(N.emptyState(), { name: "Sohil" }, 1000).state;
var B = N.addMember(N.emptyState(), { name: "Aaji" }, 1001).state;
A = N.addItem(A, { name: "milk", qty: "2 litres", by: "Sohil" }, 2000).state;
var s = N.sync(A, B, 2000);
eq("the sync succeeds", s.ok, true);
ok("the item is on the first device", s.a.items.length === 1 && s.a.items[0].name === "milk");
ok("and on the second", s.b.items.length === 1 && s.b.items[0].name === "milk");
ok("within five seconds of the change", (s.a.at - 2000) < 5000, s.a.at - 2000);
var second = N.addItem(s.b, { name: "bread", by: "Aaji" }, 3000).state;
var s2 = N.sync(s.a, second, 3000);
ok("an item added on the second reaches the first", s2.a.items.some(function (i) { return i.name === "bread"; }));
ok("and both devices hold both items", s2.a.items.length === 2 && s2.b.items.length === 2);

section("done means — a chore marked done on one device shows as done on the other");
var withChore = N.addChore(s2.a, { name: "clean the tank", who: "Sohil", due: "30/11/2026" }, 4000).state;
var s3 = N.sync(withChore, s2.b, 4000);
var doneOnA = N.completeChore(s3.a, s3.a.chores[0].id, 5000).state;
var s4 = N.sync(doneOnA, s3.b, 5000);
eq("the chore is done on the first device", s4.a.chores[0].done, true);
eq("and on the second, not still open", s4.b.chores[0].done, true);
eq("the second device does not report it open", N.view(s4.b, 1, 5000).openChores, 0);
/* done is monotonic: a copy that was touched LATER but is still open must not reopen a chore
 * someone has finished — the one thing that must never flip back */
var touchedLater = JSON.parse(JSON.stringify(s4.b));
touchedLater.chores[0].at = 9999;
touchedLater.chores[0].done = false;
var monotonic = N.sync(s4.a, touchedLater, 9999);
eq("a later-but-open copy does not reopen the chore", monotonic.b.chores[0].done, true);
var back = N.sync(s4.b, s4.a, 6000);
eq("syncing again does not reopen it", back.a.chores[0].done, true);

section("done means — neither device requests a host outside the LAN");
var core = read("docs/play/nest-core.js");
ok("no fetch, XHR, WebSocket or beacon in the code", !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(stripComments(core + read("docs/play/app.js"))));
ok("no URL anywhere in the engine", !/https?:\/\//.test(core));
ok("the page forbids connections", /connect-src 'none'/.test(read("docs/play/index.html")));
eq("the demo bus is a same-device bus", N.makeBus().kind, "same-device");
ok("the engine says the transport is not built", /TRANSPORT IS NOT BUILT/.test(core));

section("must-not — a chore or bill with no assignee and no due date is refused");
var noBoth = N.addChore(N.emptyState(), { name: "something" }, 1);
eq("it is refused", noBoth.ok, false);
ok("and says it would be a wish", /would be a wish, not a chore/.test(noBoth.reason), noBoth.reason);
eq("a chore with no assignee is refused", N.addChore(N.emptyState(), { name: "x", due: "30/11/2026" }, 1).field, "who");
eq("a chore with no due date is refused", N.addChore(N.emptyState(), { name: "x", who: "Sohil" }, 1).field, "due");
eq("a bill with no amount is refused", N.addBill(N.emptyState(), { name: "x", who: "Sohil" }, 1).field, "amount");
var badAmount = N.addBill(N.emptyState(), { name: "x", amount: "twelve", who: "Sohil" }, 1);
eq("an amount that is not a number is refused", badAmount.ok, false);
eq("with the value shown", badAmount.shown, "twelve");
ok("and quoted in the reason", /twelve/.test(badAmount.reason), badAmount.reason);
eq("an impossible date is refused", N.addChore(N.emptyState(), { name: "x", who: "S", due: "31/02/2026" }, 1).field, "due");

section("must-not — with no peers it opens as last known and refuses a payment it cannot share");
var bill = N.addBill(A, { name: "water bill", amount: "1,240.50", who: "Sohil", due: "05/12/2026" }, 7000);
eq("the bill is added", bill.ok, true);
eq("and the amount is exact", bill.state.bills[0].paise, 124050);
ok("the money reads in rupees", N.money(124050) === "\u20b91,240.50", N.money(124050));
var noPeers = N.view(bill.state, 0, 8000);
eq("the view is marked stale with no peers", noPeers.stale, true);
ok("and says as of when", /as of \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(noPeers.says), noPeers.says);
var refused = N.payBill(bill.state, bill.state.bills[0].id, 0, 9000);
eq("a payment with no peers is refused", refused.ok, false);
ok("and says why a bill paid on one device is a problem", /pays twice/.test(refused.reason), refused.reason);
eq("the bill is still unpaid", N.payBill(bill.state, bill.state.bills[0].id, 0, 9000).state, undefined);
eq("with a peer it goes through", N.payBill(bill.state, bill.state.bills[0].id, 1, 9000).ok, true);

section("must-not — no accounts, no logins, no social feed");
var code = stripComments(core);
ok("no password, login or account field", !/\b(password|passwd|login|signIn|accountId|token)\s*[:=]/i.test(code));
ok("no social feed or follower model", !/\b(follow|feed|post|like|comment)\w*\s*[:=]/i.test(code));
eq("a member is a name and nothing else", Object.keys(N.addMember(N.emptyState(), { name: "X" }, 1).state.members).length, 1);

section("storage");
var bad = N.parseState("{ broken house");
eq("a broken house is reported", bad.ok, false);
eq("it is marked unreadable", bad.unreadable, true);
ok("it was not replaced", /NOT replaced with an empty one/.test(bad.reason), bad.reason);
eq("nothing saved yet is distinguished", N.parseState("").empty, true);
eq("a house round-trips", N.parseState(N.serialize(s4.a)).state.chores.length, 1);
var thrown = N.exportFile("house", { state: s4.a }, { when: "26/11/2026" }, function () { var e = new Error("q"); e.name = "QuotaExceededError"; throw e; });
eq("a failed write is reported", thrown.ok, false);
ok("it says the file was not written", /not written/.test(thrown.reason));

section("shape — every script the page loads exists beside it");
var page = read("docs/play/index.html");
var srcs = (page.match(/<script[^>]+src="([^"]+)"/g) || []).map(function (t) { return t.replace(/.*src="([^"]+)"/, "$1"); });
srcs.forEach(function (x) { ok("script src resolves: " + x, fs.existsSync(path.join(ROOT, "docs", "play", x.replace(/^\.\//, "")))); });
ok("the landing page exists", fs.existsSync(path.join(ROOT, "docs", "index.html")));
ok("the page manifest exists", fs.existsSync(path.join(ROOT, "PAGES.json")));
ok("the web manifest exists", fs.existsSync(path.join(ROOT, "docs", "play", "manifest.webmanifest")));

var total = passed + failed.length;
if (!total) { console.error("self-tests: 0 assertions ran."); process.exit(1); }
if (failed.length) { console.error("self-tests: " + passed + "/" + total + " passed, " + failed.length + " FAILED"); failed.slice(0, 12).forEach(function (f) { console.error("  FAIL " + f); }); process.exit(1); }
console.log("self-tests: " + passed + "/" + total + " assertions passed");
