/* nest-core — the engine behind Nest.
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * (c) 2026 Dr Sohil Momin
 *
 * ONE JOB: run a household — shopping, chores, bills, who is home — from the HOUSE, not a server.
 * Every device holds the whole state and they exchange it directly, so it works when the internet
 * does not.
 *
 * THE TRANSPORT IS NOT BUILT. This engine takes a bus with send/on and ships with a same-device bus so
 * the sync can be seen and tested. A peer link over the house Wi-Fi would be a runtime network call,
 * which this fleet does not make.
 *
 * No accounts, no passwords, no logins: a member is a name and nothing else. The house is the network.
 *
 * Pure functions plus one small stateful bus: no DOM, no network, no storage.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.NestCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VERSION = "1.0.0";
  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function hhmm(ms) { var d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function ddmm(ms) { var d = new Date(ms); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function stamp(when) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(when || "")); return m ? m[3] + "-" + m[2] + "-" + m[1] : "undated"; }

  function emptyState() { return { items: [], chores: [], bills: [], members: [], at: 0 }; }

  function parseAmount(text) {
    var raw = clean(text);
    if (!raw) return { ok: false, field: "amount", shown: raw, reason: "an amount is required" };
    var s = raw.replace(/[\u20b9,\s]/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false, field: "amount", shown: raw, reason: "\u201c" + raw + "\u201d is not an amount: it was refused rather than guessed at" };
    var parts = s.split(".");
    return { ok: true, paise: Number(parts[0]) * 100 + (parts[1] ? Number((parts[1] + "00").slice(0, 2)) : 0), shown: raw };
  }
  function money(paise) {
    var p = Math.round(Math.abs(paise || 0)), r = Math.floor(p / 100), rest = pad(p % 100);
    var s = String(r), out;
    if (s.length > 3) { out = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + s.slice(-3); } else out = s;
    return (paise < 0 ? "\u2212\u20b9" : "\u20b9") + out + "." + rest;
  }
  function parseDate(text) {
    var raw = clean(text);
    if (!raw) return { ok: false, field: "due" };
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
    if (!m) return { ok: false, field: "due", shown: raw, reason: "\u201c" + raw + "\u201d is not a date (use dd/mm/yyyy)" };
    var d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    var probe = new Date(y, mo - 1, d);
    if (probe.getFullYear() !== y || probe.getMonth() !== mo - 1 || probe.getDate() !== d) return { ok: false, field: "due", shown: raw, reason: "\u201c" + raw + "\u201d is not a real date" };
    return { ok: true, text: pad(d) + "/" + pad(mo) + "/" + y };
  }

  function addMember(state, input, now) {
    var name = clean(input && input.name);
    if (!name) return { ok: false, field: "name", reason: "a member needs a name \u2014 and only a name: this app has no accounts" };
    var s = clone(state);
    if (s.members.indexOf(name) >= 0) return { ok: false, field: "name", reason: "\u201c" + name + "\u201d is already in the house" };
    s.members.push(name); s.at = now || Date.now();
    return { ok: true, state: s, says: name + " is in the house." };
  }

  /* ---------------------------------------------------------------- shopping */

  function addItem(state, input, now) {
    var name = clean(input && input.name);
    if (!name) return { ok: false, field: "name", reason: "an item with no name is refused" };
    var s = clone(state), at = now || Date.now();
    s.items.push({ id: "i" + (s.items.length + 1) + "-" + at, name: name, qty: clean(input && input.qty) || "1", done: false, at: at, by: clean(input && input.by) });
    s.at = at;
    return { ok: true, state: s, says: name + " added to the list." };
  }

  function tickItem(state, id, now) {
    var s = clone(state), at = now || Date.now();
    s.items = s.items.map(function (i) { return i.id === id ? { id: i.id, name: i.name, qty: i.qty, done: !i.done, at: at, by: i.by } : i; });
    s.at = at;
    return { ok: true, state: s };
  }

  /* ------------------------------------------------------------------ chores */

  /* A chore needs BOTH an assignee and a due date: an unassigned, undated chore is a wish. */
  function addChore(state, input, now) {
    var name = clean(input && input.name);
    if (!name) return { ok: false, field: "name", reason: "a chore with no name is refused" };
    var who = clean(input && input.who);
    var due = parseDate(input && input.due);
    if (!who && !due.ok) return { ok: false, field: "who", reason: "a chore with no assignee AND no due date is refused: it would be a wish, not a chore" };
    if (!who) return { ok: false, field: "who", reason: "a chore needs an assignee" };
    if (!due.ok) return { ok: false, field: "due", reason: due.reason || "a chore needs a due date (dd/mm/yyyy)" };
    var s = clone(state), at = now || Date.now();
    s.chores.push({ id: "c" + (s.chores.length + 1) + "-" + at, name: name, who: who, due: due.text, done: false, at: at, doneAt: 0 });
    s.at = at;
    return { ok: true, state: s, says: name + " for " + who + ", due " + due.text + "." };
  }

  function completeChore(state, id, now) {
    var s = clone(state), at = now || Date.now();
    s.chores = s.chores.map(function (c) { return c.id === id ? { id: c.id, name: c.name, who: c.who, due: c.due, done: true, at: at, doneAt: at } : c; });
    s.at = at;
    return { ok: true, state: s };
  }

  /* ------------------------------------------------------------------- bills */

  function addBill(state, input, now) {
    var name = clean(input && input.name);
    if (!name) return { ok: false, field: "name", reason: "a bill with no name is refused" };
    var amt = parseAmount(input && input.amount);
    if (!amt.ok) return amt;
    var due = parseDate(input && input.due);
    var who = clean(input && input.who);
    if (!who && !due.ok) return { ok: false, field: "who", reason: "a bill with no assignee AND no due date is refused" };
    var s = clone(state), at = now || Date.now();
    s.bills.push({ id: "b" + (s.bills.length + 1) + "-" + at, name: name, paise: amt.paise, who: who, due: due.ok ? due.text : "", paid: false, paidAt: 0, at: at });
    s.at = at;
    return { ok: true, state: s, says: name + " for " + money(amt.paise) + "." };
  }

  /* A payment that cannot be shared is refused: a bill marked paid on one device only is a bill
   * someone pays twice. */
  function payBill(state, id, peers, now) {
    if (!peers) return { ok: false, field: "peers", reason: "refused: with no peers on the house network a payment cannot be shared, and a bill marked paid on one device only is a bill someone pays twice" };
    var s = clone(state), at = now || Date.now();
    s.bills = s.bills.map(function (b) { return b.id === id ? { id: b.id, name: b.name, paise: b.paise, who: b.who, due: b.due, paid: true, paidAt: at, at: at } : b; });
    s.at = at;
    return { ok: true, state: s, says: "Marked paid, and shared with the house." };
  }

  /* -------------------------------------------------------------------- sync */

  /* Merge two copies of the house. Newest write wins per record, and a chore that is done anywhere
   * stays done — the one thing that must not flip back is a chore someone has already finished. */
  function merge(a, b) {
    function byId(list) { var m = {}; (list || []).forEach(function (x) { m[x.id] = x; }); return m; }
    function combine(x, y, doneWins) {
      var one = byId(x), two = byId(y), out = [];
      Object.keys(one).forEach(function (k) {
        var A = one[k], B = two[k];
        if (!B) { out.push(A); return; }
        var newer = (A.at || 0) >= (B.at || 0) ? A : B;
        if (doneWins && (A.done || B.done)) {
          var src = A.done ? A : B;
          out.push({ id: newer.id, name: newer.name, qty: newer.qty, who: newer.who, due: newer.due, paise: newer.paise, paid: newer.paid || src.paid, done: true, at: Math.max(A.at || 0, B.at || 0), doneAt: src.doneAt || 0, by: newer.by, paidAt: newer.paidAt || 0 });
          return;
        }
        out.push(newer);
      });
      Object.keys(two).forEach(function (k) { if (!one[k]) out.push(two[k]); });
      return out;
    }
    var members = [];
    ((a && a.members) || []).concat((b && b.members) || []).forEach(function (m) { if (members.indexOf(m) < 0) members.push(m); });
    return {
      items: combine(a && a.items, b && b.items, false),
      chores: combine(a && a.chores, b && b.chores, true),
      bills: combine(a && a.bills, b && b.bills, true),
      members: members,
      at: Math.max((a && a.at) || 0, (b && b.at) || 0)
    };
  }

  /* The exchange: both devices end up with the same house. */
  function sync(a, b, now) {
    var merged = merge(a, b);
    merged.at = Math.max(merged.at, now || Date.now());
    return { ok: true, a: clone(merged), b: clone(merged), says: "The house is the same on both devices: " + merged.items.length + " item(s), " + merged.chores.length + " chore(s), " + merged.bills.length + " bill(s)." };
  }

  function view(state, peers, now) {
    var s = state || emptyState();
    var at = now || Date.now();
    var openChores = s.chores.filter(function (c) { return !c.done; }).length;
    var unpaid = s.bills.filter(function (b) { return !b.paid; }).length;
    return {
      items: s.items.filter(function (i) { return !i.done; }),
      chores: s.chores, bills: s.bills, members: s.members,
      openChores: openChores, unpaid: unpaid,
      peers: peers || 0,
      asOf: s.at ? ddmm(s.at) + " " + hhmm(s.at) : "",
      stale: !peers,
      says: (peers ? "" : "No peers on the house network, so this is the house as of " + (s.at ? ddmm(s.at) + " " + hhmm(s.at) : "the last change") + ". ") +
        s.items.filter(function (i) { return !i.done; }).length + " item(s) to buy, " + openChores + " chore(s) open, " + unpaid + " bill(s) unpaid."
    };
  }

  function clone(s) {
    var x = s || emptyState();
    return {
      items: (x.items || []).map(function (i) { return { id: i.id, name: i.name, qty: i.qty, done: !!i.done, at: i.at || 0, by: i.by || "" }; }),
      chores: (x.chores || []).map(function (c) { return { id: c.id, name: c.name, who: c.who, due: c.due, done: !!c.done, at: c.at || 0, doneAt: c.doneAt || 0 }; }),
      bills: (x.bills || []).map(function (b) { return { id: b.id, name: b.name, paise: b.paise, who: b.who, due: b.due, paid: !!b.paid, paidAt: b.paidAt || 0, at: b.at || 0 }; }),
      members: (x.members || []).slice(),
      at: x.at || 0
    };
  }

  function makeBus() {
    var handlers = [], log = [];
    return {
      kind: "same-device",
      send: function (msg) { var m = { payload: msg, at: (msg && msg.at) || Date.now() }; log.push(m); handlers.forEach(function (h) { h(m.payload); }); return m; },
      on: function (h) { handlers.push(h); return function () { handlers = handlers.filter(function (x) { return x !== h; }); }; },
      log: function () { return log.slice(); }
    };
  }

  function serialize(state) { return JSON.stringify({ version: VERSION, format: "nest-1", state: clone(state) }, null, 2); }
  function parseState(text) {
    var raw = String(text == null ? "" : text);
    if (!raw.trim()) return { ok: false, empty: true, reason: "there is no house on this device yet", raw: raw };
    var data;
    try { data = JSON.parse(raw); }
    catch (e) { return { ok: false, unreadable: true, reason: "The saved house cannot be read. It was NOT replaced with an empty one; export it to keep it.", raw: raw }; }
    if (!data || !data.state || !Array.isArray(data.state.items)) return { ok: false, unreadable: true, reason: "The saved file holds no house. Nothing was started over it; export it to keep it.", raw: raw };
    return { ok: true, state: clone(data.state), raw: raw };
  }
  function exportFile(what, payload, meta, writer) {
    meta = meta || {};
    if (typeof writer !== "function") return { ok: false, reason: "the file was not written: no writer is available in this browser" };
    var name, body, mime = "application/json";
    if (what === "house") { name = "nest-house-" + stamp(meta.when) + ".json"; body = serialize(payload.state); }
    else if (what === "raw") { name = "nest-unreadable-" + stamp(meta.when) + ".txt"; body = String(payload.raw || ""); mime = "text/plain;charset=utf-8"; }
    else return { ok: false, reason: "nothing was written: unknown export \u201c" + what + "\u201d" };
    try {
      var wrote = writer(name, body, mime);
      if (wrote === false) return { ok: false, filename: name, reason: "the file was not written: the browser refused the save" };
      return { ok: true, filename: name, bytes: body.length };
    } catch (e) {
      var why = e && e.name === "QuotaExceededError" ? "storage is full" : (e && e.message ? e.message : "storage is unavailable");
      return { ok: false, filename: name, reason: "the file was not written: " + why };
    }
  }

  return {
    version: VERSION,
    parseAmount: parseAmount, money: money, parseDate: parseDate,
    emptyState: emptyState, addMember: addMember,
    addItem: addItem, tickItem: tickItem,
    addChore: addChore, completeChore: completeChore,
    addBill: addBill, payBill: payBill,
    merge: merge, sync: sync, view: view,
    makeBus: makeBus, serialize: serialize, parseState: parseState, exportFile: exportFile
  };
});
