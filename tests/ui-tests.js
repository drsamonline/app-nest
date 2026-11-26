#!/usr/bin/env node
/* ui-tests — the Nest page in a real DOM (jsdom). SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 · (c) 2026 Dr Sohil Momin */
"use strict";
var fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
var ROOT = path.join(__dirname, ".."), PLAY = path.join(ROOT, "docs", "play");
var passed = 0, failed = [];
function ok(n, c, d) { if (c) { passed++; return; } failed.push(n + (d ? " — " + d : "")); }
function eq(n, a, b) { ok(n, a === b, "expected " + JSON.stringify(b) + ", got " + JSON.stringify(a)); }
function build(seed) {
  var dom = new JSDOM(fs.readFileSync(path.join(PLAY, "index.html"), "utf8"), { url: "https://example.test/play/index.html", runScripts: "outside-only", pretendToBeVisual: true });
  var w = dom.window;
  if (seed) Object.keys(seed).forEach(function (k) { w.localStorage.setItem(k, seed[k]); });
  w.URL.createObjectURL = function () { return "blob:x"; }; w.URL.revokeObjectURL = function () {};
  w.HTMLAnchorElement.prototype.click = function () {};
  ["web-kit.js", "export-kit.js", "nest-core.js", "app.js"].forEach(function (f) { w.eval(fs.readFileSync(path.join(PLAY, f), "utf8")); });
  return dom;
}
var dom = build(null), w = dom.window, d = w.document, $ = function (id) { return d.getElementById(id); };
ok("the engine loaded", !!w.NestCore);
ok("the transport gap is stated", /The LAN transport is not built/.test(d.body.textContent));

$("memberName").value = "Sohil"; $("memberBtn").click();
ok("a member is added", /is in the house/.test($("status").textContent), $("status").textContent);
ok("and listed", /Sohil/.test($("memberList").textContent));

$("itemName").value = "milk"; $("itemBtn").click();
ok("an item is added", /added to the list/.test($("status").textContent), $("status").textContent);
eq("one item on the list", d.querySelectorAll("#itemList li").length, 1);

$("choreName").value = "clean the tank"; $("choreBtn").click();
ok("a chore with no assignee and no due date is refused", /wish, not a chore/.test($("status").textContent), $("status").textContent);
$("choreWho").value = "Sohil"; $("choreBtn").click();
ok("still refused without a due date", /due date/.test($("status").textContent), $("status").textContent);
$("choreDue").value = "30/11/2026"; $("choreBtn").click();
ok("a complete chore is added", /due 30\/11\/2026/.test($("status").textContent), $("status").textContent);
eq("one chore listed", d.querySelectorAll("#choreList li").length, 1);

$("billName").value = "water bill"; $("billAmount").value = "twelve"; $("billWho").value = "Sohil";
$("billBtn").click();
ok("a non-numeric amount is refused with the value", /twelve/.test($("status").textContent), $("status").textContent);
$("billAmount").value = "1,240.50"; $("billDue").value = "05/12/2026"; $("billBtn").click();
ok("a proper bill is added", /1,240\.50/.test($("status").textContent), $("status").textContent);

var payBtn = Array.prototype.filter.call(d.querySelectorAll("#billList button"), function (b) { return /Paid/.test(b.textContent); })[0];
ok("a pay button is offered", !!payBtn);
payBtn.click();
ok("a payment with no peers is refused", /pays twice/.test($("status").textContent), $("status").textContent);
ok("and the bill is still unpaid on screen", !/— paid/.test($("billList").textContent), $("billList").textContent);

$("syncBtn").click();
ok("a sync runs", /same on both devices/.test($("status").textContent), $("status").textContent);
ok("and says the link is not built", /not built/.test($("status").textContent));
var payBtn2 = Array.prototype.filter.call(d.querySelectorAll("#billList button"), function (b) { return /Paid/.test(b.textContent); })[0];
payBtn2.click();
ok("with a peer the payment goes through", /Marked paid/.test($("status").textContent), $("status").textContent);
ok("and the bill reads paid", /paid/.test($("billList").textContent));

var doneBtn = Array.prototype.filter.call(d.querySelectorAll("#choreList button"), function (b) { return /Done/.test(b.textContent); })[0];
doneBtn.click();
ok("the chore is marked done", /done/.test($("choreList").textContent), $("choreList").textContent);

$("exportBtn").click();
ok("the house exports", /Wrote nest-house-\d{4}-\d\d-\d\d\.json/.test($("ioNote").textContent), $("ioNote").textContent);
var saved = w.localStorage.getItem("nest:house");
ok("the house was saved", !!saved);
var dom2 = build({ "nest:house": saved });
var d2 = dom2.window.document;
eq("the reload keeps the item", d2.querySelectorAll("#itemList li").length, 1);
ok("and the chore reads done", /done/.test(d2.getElementById("choreList").textContent));

var dom3 = build({ "nest:house": "{ broken house" });
var d3 = dom3.window.document;
ok("a broken house is reported", /cannot be read/.test(d3.getElementById("status").textContent));
ok("and not replaced", /NOT replaced with an empty one/.test(d3.getElementById("status").textContent));

var dom4 = build(null), w4 = dom4.window, d4 = dom4.window.document;
Object.defineProperty(w4, "localStorage", { configurable: true, get: function () {
  return { getItem: function () { return null; }, setItem: function () { var e = new Error("q"); e.name = "QuotaExceededError"; throw e; }, removeItem: function () {}, clear: function () {} }; } });
d4.getElementById("memberName").value = "X"; d4.getElementById("memberBtn").click();
ok("a failed save says NOT SAVED", /NOT SAVED:/.test(d4.getElementById("status").textContent), d4.getElementById("status").textContent);

var total = passed + failed.length;
if (!total) { console.error("ui-tests: 0 assertions ran."); process.exit(1); }
if (failed.length) { console.error("ui-tests: " + passed + "/" + total + " passed, " + failed.length + " FAILED"); failed.forEach(function (f) { console.error("  FAIL " + f); }); process.exit(1); }
console.log("ui-tests: " + passed + "/" + total + " assertions passed");
