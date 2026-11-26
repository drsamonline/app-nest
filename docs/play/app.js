/* app — the Nest page. SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 · (c) 2026 Dr Sohil Momin
 * Wiring only: the house, the merge and the sync live in nest-core.js.
 * The LAN transport is NOT built; this page holds two copies of the house and syncs them, which is the
 * same call a peer link would make. */
(function () {
  "use strict";
  var N = window.NestCore;
  var $ = function (id) { return document.getElementById(id); };
  var K = "nest:house";
  var state = { a: N.emptyState(), b: N.emptyState(), peers: 0, unreadable: null, bus: N.makeBus() };

  var els = {
    status: $("status"), memberName: $("memberName"), memberBtn: $("memberBtn"), syncBtn: $("syncBtn"),
    houseSays: $("houseSays"), memberList: $("memberList"),
    itemName: $("itemName"), itemBtn: $("itemBtn"), itemList: $("itemList"),
    choreName: $("choreName"), choreWho: $("choreWho"), choreDue: $("choreDue"), choreBtn: $("choreBtn"), choreList: $("choreList"),
    billName: $("billName"), billAmount: $("billAmount"), billWho: $("billWho"), billDue: $("billDue"), billBtn: $("billBtn"), billList: $("billList"),
    exportBtn: $("exportBtn"), ioNote: $("ioNote")
  };

  function today() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function setStatus(k, m) { els.status.className = "status show " + k; els.status.textContent = m; }
  function node(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }

  function persist() {
    try { window.localStorage.setItem(K, N.serialize(state.a)); return true; }
    catch (e) { setStatus("bad", "NOT SAVED: " + (e && e.name === "QuotaExceededError" ? "storage is full" : "storage is unavailable") + ". The change is not written, and the house on screen is what you have."); return false; }
  }

  function render() {
    var v = N.view(state.a, state.peers, Date.now());
    els.houseSays.textContent = v.says;
    els.memberList.textContent = v.members.length ? "In the house: " + v.members.join(", ") : "Nobody added yet.";

    els.itemList.textContent = "";
    if (!v.items.length) els.itemList.appendChild(node("li", null, "Nothing to buy."));
    v.items.forEach(function (i) {
      var li = node("li");
      var left = node("div", null, i.name + (i.qty && i.qty !== "1" ? "  (" + i.qty + ")" : ""));
      left.appendChild(node("span", "meta", "added by " + (i.by || "someone")));
      li.appendChild(left);
      var b = node("button", "small", "Got it");
      b.addEventListener("click", function () { apply(N.tickItem(state.a, i.id, Date.now())); });
      li.appendChild(b);
      els.itemList.appendChild(li);
    });

    els.choreList.textContent = "";
    if (!v.chores.length) els.choreList.appendChild(node("li", null, "No chores."));
    v.chores.forEach(function (c) {
      var li = node("li", c.done ? "done" : "");
      var left = node("div", null, c.name + (c.done ? "  \u2014 done" : ""));
      left.appendChild(node("span", "meta", c.who + " \u00b7 due " + c.due));
      li.appendChild(left);
      if (!c.done) {
        var b = node("button", "small", "Done");
        b.addEventListener("click", function () { apply(N.completeChore(state.a, c.id, Date.now())); });
        li.appendChild(b);
      }
      els.choreList.appendChild(li);
    });

    els.billList.textContent = "";
    if (!v.bills.length) els.billList.appendChild(node("li", null, "No bills."));
    v.bills.forEach(function (b) {
      var li = node("li", b.paid ? "done" : "");
      var left = node("div", null, b.name + "  \u2014  " + N.money(b.paise) + (b.paid ? "  \u2014 paid" : ""));
      left.appendChild(node("span", "meta", (b.who || "anyone") + (b.due ? " \u00b7 due " + b.due : "")));
      li.appendChild(left);
      if (!b.paid) {
        var pay = node("button", "small", "Paid");
        pay.addEventListener("click", function () {
          var out = N.payBill(state.a, b.id, state.peers, Date.now());
          if (!out.ok) { setStatus("bad", out.reason); return; }
          apply(out);
        });
        li.appendChild(pay);
      }
      els.billList.appendChild(li);
    });
  }

  function apply(out) {
    if (!out.ok) { setStatus("bad", out.reason); return; }
    state.a = out.state;
    var saved = persist();
    render();
    if (saved) setStatus("ok", out.says || "Saved.");
  }

  function syncNow() {
    var out = N.sync(state.a, state.b, Date.now());
    state.a = out.a; state.b = out.b;
    state.peers = 1;
    state.bus.send({ type: "sync", at: Date.now() });
    var saved = persist();
    render();
    if (saved) setStatus("ok", out.says + " (Two copies on one device: the link between them is not built.)");
  }

  function addMember() {
    var out = N.addMember(state.a, { name: els.memberName.value }, Date.now());
    if (!out.ok) { setStatus("bad", out.reason); return; }
    state.a = out.state; state.b = N.addMember(state.b, { name: els.memberName.value }, Date.now()).state || state.b;
    var saved = persist();
    els.memberName.value = "";
    render();
    if (saved) setStatus("ok", out.says);
  }

  function addItem() {
    var out = N.addItem(state.a, { name: els.itemName.value, by: (state.a.members[0] || "") }, Date.now());
    if (!out.ok) { setStatus("bad", out.reason); return; }
    state.a = out.state;
    var saved = persist();
    els.itemName.value = "";
    render();
    if (saved) setStatus("ok", out.says);
  }

  function addChore() {
    var out = N.addChore(state.a, { name: els.choreName.value, who: els.choreWho.value, due: els.choreDue.value }, Date.now());
    if (!out.ok) { setStatus("bad", out.reason); return; }
    state.a = out.state;
    var saved = persist();
    render();
    if (saved) setStatus("ok", out.says);
  }

  function addBill() {
    var out = N.addBill(state.a, { name: els.billName.value, amount: els.billAmount.value, who: els.billWho.value, due: els.billDue.value }, Date.now());
    if (!out.ok) { setStatus("bad", out.reason); return; }
    state.a = out.state;
    var saved = persist();
    render();
    if (saved) setStatus("ok", out.says);
  }

  function doExport() {
    var out = N.exportFile("house", { state: state.a }, { when: today() }, function (name, text, mime) {
      if (!window.Export || typeof window.Export.save !== "function") throw new Error("the export kit did not load");
      window.Export.save(name, text, mime); return true;
    });
    if (out.ok) { els.ioNote.textContent = "Wrote " + out.filename + "."; setStatus("ok", "Exported."); }
    else setStatus("bad", out.reason + ".");
  }

  els.memberBtn.addEventListener("click", addMember);
  els.itemBtn.addEventListener("click", addItem);
  els.choreBtn.addEventListener("click", addChore);
  els.billBtn.addEventListener("click", addBill);
  els.syncBtn.addEventListener("click", syncNow);
  els.exportBtn.addEventListener("click", doExport);

  var raw = null;
  try { raw = window.localStorage.getItem(K); } catch (e) { raw = null; }
  if (raw) {
    var parsed = N.parseState(raw);
    if (parsed.ok) { state.a = parsed.state; state.b = parsed.state; }
    else {
      state.unreadable = parsed;
      setStatus("bad", parsed.reason);
      var keep = node("button", "small", "Export the unreadable house");
      keep.addEventListener("click", function () {
        var out = N.exportFile("raw", parsed, { when: today() }, function (name, text, mime) {
          if (!window.Export || typeof window.Export.save !== "function") throw new Error("the export kit did not load");
          window.Export.save(name, text, mime); return true;
        });
        setStatus(out.ok ? "ok" : "bad", out.ok ? "Wrote " + out.filename + "." : out.reason);
      });
      els.ioNote.parentNode.insertBefore(keep, els.ioNote);
    }
  }

  render();
  if (window.Loom && window.Loom.pwa) window.Loom.pwa.register("sw.js");
})();
