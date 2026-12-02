// Runs the REAL .gs files in a Node vm with in-memory mocks of Apps Script services.
// This verifies our logic (auth, replay, isolation, validation). It does NOT replace testing on a real deployment.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../apps-script");
const SECRET = "test-secret-" + "x".repeat(40);
const props = { GATEWAY_SECRET: SECRET, SPREADSHEET_ID: "mock" };
const cache = new Map();
const mail = [];
<<<<<<< HEAD
=======
const stat = { propReads: 0, openById: 0 };
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
const sheets = {};

function mkSheet(h) {
  const rows = [h.slice()];
  return {
    rows,
    getLastRow: () => rows.length,
    getRange: (r, c, nr = 1, nc = 1) => ({
      getValues: () => rows.slice(r - 1, r - 1 + nr).map((x) => x.slice(c - 1, c - 1 + nc)),
      setValues: (v) => v.forEach((row, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; row.forEach((x, j) => (rows[r - 1 + i][c - 1 + j] = x)); }),
    }),
    appendRow: (a) => rows.push(a.slice()),
    deleteRow: (n) => rows.splice(n - 1, 1), deleteRows: (n, c) => rows.splice(n - 1, c),
  };
}
const ctx = vm.createContext({
  console,
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    computeHmacSha256Signature: (m, s) => Array.from(crypto.createHmac("sha256", s).update(m).digest()).map((b) => (b > 127 ? b - 256 : b)),
    formatDate: (d, tz, f) => {
      const s = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
      return f === "yyyy" ? s.slice(0, 4) : s;
    },
  },
<<<<<<< HEAD
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null }) },
=======
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => { stat.propReads++; return props[k] || null; } }) },
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
  CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) || null, put: (k, v) => cache.set(k, v), remove: (k) => cache.delete(k) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ContentService: { MimeType: { JSON: "json" }, createTextOutput: (s) => ({ s, setMimeType() { return this; } }) },
  MailApp: { getRemainingDailyQuota: () => 100, sendEmail: (to, subject, body) => mail.push({ to, subject, body }) },
<<<<<<< HEAD
  SpreadsheetApp: { openById: () => ({ getSheetByName: (n) => sheets[n] }) },
=======
  SpreadsheetApp: { openById: () => { stat.openById++; return { getSheetByName: (n) => sheets[n] }; } },
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
});
const files = ["Config", "SecurityService", "ValidationService", "DatabaseService", "AuditService", "AuthService", "CycleService", "JournalService", "ConsentService", "ReminderService", "AccountService", "AdminService", "Code"];
vm.runInContext(files.map((f) => fs.readFileSync(path.join(dir, f + ".gs"), "utf8")).join("\n"), ctx);
const HEADERS = vm.runInContext("CONFIG.HEADERS", ctx);
Object.keys(HEADERS).forEach((n) => (sheets[n] = mkSheet(HEADERS[n])));
const doPost = vm.runInContext("doPost", ctx);

const A = { sub: "100000000000000001", email: "a@example.com", name: "A" };
const B = { sub: "100000000000000002", email: "b@example.com", name: "B" };
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const nonce = () => crypto.randomBytes(16).toString("hex");
function raw(envObj, secret = SECRET) {
  const envelope = typeof envObj === "string" ? envObj : JSON.stringify(envObj);
  return { envelope, sig: crypto.createHmac("sha256", secret).update(envelope).digest("hex") };
}
const send = (body) => JSON.parse(doPost({ postData: { contents: JSON.stringify(body) } }).s);
<<<<<<< HEAD
function call(identity, action, payload = {}) {
  return send(raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action, identity, payload }));
=======
const rawCall = (identity, action, payload = {}) => send(raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action, identity, payload }));
// Data actions now need valid consent. `call` records an adult consent for a user the first time it is needed; use `rawCall` to test without it.
const POLICY = vm.runInContext("CONFIG.POLICY_VERSION", ctx), REQUIRED = JSON.parse(JSON.stringify(vm.runInContext("CONFIG.REQUIRED_CONSENTS", ctx)));
const ADULT = (over = {}) => ({ policyVersion: POLICY, consentTypes: [...REQUIRED], ageDeclaration: "adult", ...over });
const consented = new Set();
const NO_CONSENT = new Set(["user.me", "consents.list", "consents.record", "consents.withdraw", "user.exportData", "user.deleteAccount", "health.check"]);
function call(identity, action, payload = {}) {
  if (identity && !consented.has(identity.sub) && !NO_CONSENT.has(action) && !action.startsWith("admin.")) { const r = rawCall(identity, "consents.record", ADULT()); assert.ok(r.ok, "auto-consent failed: " + JSON.stringify(r)); consented.add(identity.sub); }
  const out = rawCall(identity, action, payload);
  if (action === "user.deleteAccount" && out.ok) consented.delete(identity.sub);
  return out;
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
}
const code = (r) => r.error && r.error.code;

test("signed health.check works without identity", () => assert.equal(call(undefined, "health.check").ok, true));
test("unsigned / garbage requests rejected", () => {
  assert.equal(code(send({})), "UNAUTHENTICATED");
  assert.equal(code(send({ envelope: "{}", sig: "00" })), "UNAUTHENTICATED");
  assert.equal(code(JSON.parse(doPost({ postData: { contents: "not json" } }).s)), "BAD_REQUEST");
});
test("wrong secret rejected", () => {
  assert.equal(code(send(raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action: "health.check" }, "other"))), "UNAUTHENTICATED");
});
test("tampered envelope rejected", () => {
  const b = raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action: "user.me", identity: A });
  b.envelope = b.envelope.replace(A.sub, B.sub);
  assert.equal(code(send(b)), "UNAUTHENTICATED");
});
test("expired timestamp rejected", () => {
  assert.equal(code(send(raw({ v: 1, ts: Math.floor(Date.now() / 1000) - 3600, nonce: nonce(), action: "health.check" }))), "UNAUTHENTICATED");
});
test("replayed request rejected", () => {
  const b = raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action: "health.check" });
  assert.equal(send(b).ok, true);
  assert.equal(code(send(b)), "UNAUTHENTICATED");
});
test("missing/invalid identity and unknown actions rejected", () => {
  assert.equal(code(call(undefined, "user.me")), "UNAUTHENTICATED");
  assert.equal(code(call({ sub: "abc" }, "user.me")), "UNAUTHENTICATED");
  for (const a of ["admin.nope", "__proto__", "constructor", "toString"]) assert.equal(code(call(A, a)), "UNKNOWN_ACTION");
});
test("user created once; role/status cannot be set from client", () => {
  assert.equal(call(A, "user.me").data.email, "a@example.com");
  call(A, "user.me");
  assert.equal(sheets.Users.rows.filter((r) => r[0] === A.sub).length, 1);
  const r = call(A, "user.updateProfile", { language: "en", status: "admin", role: "admin", userId: B.sub });
  assert.equal(r.data.language, "en");
  assert.equal(sheets.Users.rows.find((r) => r[0] === A.sub)[4], "active");
  assert.equal(code(call(A, "user.updateProfile", { language: "xx" })), "VALIDATION_ERROR");
  assert.equal(code(call(A, "user.updateProfile", { timezone: "Mars/Base" })), "VALIDATION_ERROR");
});
test("client-supplied userId in payload is ignored", () => {
  const r = call(A, "cycles.create", { actualStartDate: day(-60), userId: B.sub });
  assert.equal(r.ok, true);
  assert.equal(sheets.Cycles.rows.at(-1)[1], A.sub);
  assert.equal(call(B, "cycles.list").data.total, 0);
});
test("cycle validation", () => {
  const bad = (p) => code(call(A, "cycles.create", p));
  assert.equal(bad({ actualStartDate: day(5) }), "VALIDATION_ERROR");
  assert.equal(bad({ actualStartDate: "2026-02-30" }), "VALIDATION_ERROR");
  assert.equal(bad({ actualStartDate: day(-10), actualEndDate: day(-12) }), "VALIDATION_ERROR");
  assert.equal(bad({ actualStartDate: day(-200), actualEndDate: day(-150) }), "VALIDATION_ERROR");
  assert.equal(bad({ actualStartDate: day(-60) }), "CONFLICT");
  assert.equal(bad({ actualStartDate: day(-50) }), "CONFLICT");
  assert.equal(bad({ actualStartDate: day(-100), notes: 5 }), "VALIDATION_ERROR");
  assert.equal(call(A, "cycles.create", { actualStartDate: day(-30), notes: "=HYPERLINK(\"x\")" }).ok, true);
});
test("USER ISOLATION: B cannot read, update or delete A's records", () => {
  const list = call(A, "cycles.list").data;
  assert.equal(list.total, 2);
  const id = list.items[0].cycleId;
  assert.equal(call(B, "cycles.list").data.total, 0);
  assert.equal(code(call(B, "cycles.update", { cycleId: id, actualStartDate: day(-3) })), "NOT_FOUND");
  assert.equal(code(call(B, "cycles.delete", { cycleId: id })), "NOT_FOUND");
  assert.equal(call(A, "cycles.list").data.total, 2);
  assert.equal(call(A, "cycles.update", { cycleId: id, actualStartDate: day(-29), actualEndDate: day(-25) }).data.actualEndDate, day(-25));
  assert.equal(call(A, "cycles.delete", { cycleId: id }).ok, true);
  assert.equal(call(A, "cycles.list").data.total, 1);
});
test("daily logs: CRUD, one per date, validation, isolation", () => {
  const ok = call(A, "dailyLogs.create", { date: day(-1), flowLevel: "light", symptoms: ["cramps"], mood: "good", sleepHours: 7.5, notes: "ok" });
  assert.equal(ok.ok, true); assert.deepEqual(ok.data.symptoms, ["cramps"]);
  assert.equal(code(call(A, "dailyLogs.create", { date: day(-1) })), "CONFLICT");
  for (const p of [{ date: day(-2), sleepHours: 30 }, { date: day(-2), flowLevel: "x" }, { date: day(-2), symptoms: "no" }, { date: day(3) }]) assert.equal(code(call(A, "dailyLogs.create", p)), "VALIDATION_ERROR");
  const id = ok.data.logId;
  assert.equal(code(call(B, "dailyLogs.update", { logId: id, date: day(-1) })), "NOT_FOUND");
  assert.equal(code(call(B, "dailyLogs.delete", { logId: id })), "NOT_FOUND");
  assert.equal(call(B, "dailyLogs.list").data.total, 0);
  assert.equal(call(A, "dailyLogs.update", { logId: id, date: day(-1), mood: "low" }).data.mood, "low");
  assert.equal(call(A, "dailyLogs.delete", { logId: id }).ok, true);
});
test("pagination validated", () => {
  assert.equal(code(call(A, "cycles.list", { limit: 1000 })), "VALIDATION_ERROR");
  assert.equal(code(call(A, "cycles.list", { offset: -1 })), "VALIDATION_ERROR");
});
test("disabled account rejected", () => {
  call(B, "user.me");
  sheets.Users.rows.find((r) => r[0] === B.sub)[4] = "suspended";
  assert.equal(code(call(B, "cycles.list")), "ACCOUNT_DISABLED");
});

// ================= Phase 5: consents, reminders, export/delete, admin, CMS =================
const mk = (n) => ({ sub: "1000000000000001" + n, email: "u" + n + "@example.com", name: "U" + n });
const [D, E, F, G, H] = [4, 5, 6, 7, 8].map(mk); // D,E ordinary; F super_admin; G support_admin; H content_editor
const grant = (u, role, active = "true") => sheets.AdminRoles.rows.push([u.sub, role, active, "", ""]);
const dhaka = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(Date.now() + n * 864e5));
const runFn = (n) => vm.runInContext(n, ctx);
[D, E, F, G, H].forEach((u) => call(u, "user.me"));
grant(F, "super_admin"); grant(G, "support_admin"); grant(H, "content_editor");

<<<<<<< HEAD
test("consents: record, list, idempotent, validated", () => {
  const v = { policyVersion: "2026-10-draft", consentTypes: ["privacy_policy", "terms", "medical_disclaimer"] };
  assert.equal(call(D, "consents.record", v).data.items.length, 3);
  assert.equal(call(D, "consents.record", v).data.items.length, 3);
  assert.equal(call(E, "consents.list").data.items.length, 0);
  for (const p of [{ policyVersion: "x y", consentTypes: ["terms"] }, { policyVersion: "1", consentTypes: [] }, { policyVersion: "1", consentTypes: ["ads"] }]) assert.equal(code(call(D, "consents.record", p)), "VALIDATION_ERROR");
});
=======
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
test("reminders: defaults, update, validation, isolation", () => {
  assert.equal(call(D, "reminders.list").data.items.length, 2);
  assert.equal(call(D, "reminders.list").data.items[0].enabled, false);
  const r = call(D, "reminders.update", { type: "period_upcoming", enabled: true, daysBefore: 3, channel: "email" }).data.items[0];
  assert.deepEqual([r.enabled, r.daysBefore, r.channel], [true, 3, "email"]);
  call(D, "reminders.update", { type: "period_upcoming", enabled: false, daysBefore: 1, channel: "in_app" });
  assert.equal(sheets.Reminders.rows.filter((x) => x[1] === D.sub).length, 1);
  assert.equal(call(E, "reminders.list").data.items[0].enabled, false);
  for (const p of [{ type: "x", enabled: true, daysBefore: 1, channel: "email" }, { type: "daily_log", enabled: "yes", daysBefore: 0, channel: "email" }, { type: "daily_log", enabled: true, daysBefore: 0, channel: "sms" }, { type: "period_upcoming", enabled: true, daysBefore: 9, channel: "email" }]) assert.equal(code(call(D, "reminders.update", p)), "VALIDATION_ERROR");
});
test("reminder e-mails: only when due, generic text, only for e-mail channel", () => {
  call(E, "cycles.create", { actualStartDate: dhaka(-26) }); // default 28-day cycle -> next period in 2 days
  call(E, "reminders.update", { type: "period_upcoming", enabled: true, daysBefore: 2, channel: "email" });
  mail.length = 0; assert.equal(runFn("sendReminderEmails")().sent, 1);
  assert.equal(mail[0].to, E.email); assert.ok(!/\d{4}-\d{2}-\d{2}|মাসিক/.test(mail[0].subject + mail[0].body), "no cycle details in e-mail");
  call(E, "reminders.update", { type: "period_upcoming", enabled: true, daysBefore: 5, channel: "email" });
  mail.length = 0; assert.equal(runFn("sendReminderEmails")().sent, 0);
  call(E, "reminders.update", { type: "period_upcoming", enabled: true, daysBefore: 2, channel: "in_app" });
  assert.equal(runFn("sendReminderEmails")().sent, 0);
  call(E, "reminders.update", { type: "daily_log", enabled: true, daysBefore: 0, channel: "email" });
  assert.equal(runFn("sendReminderEmails")().sent, 1);
  call(E, "dailyLogs.create", { date: dhaka(0) });
  assert.equal(runFn("sendReminderEmails")().sent, 0);
});
test("admin endpoints: ordinary users are FORBIDDEN, whoami shows null", () => {
  assert.equal(call(D, "admin.whoami").data.role, null);
  for (const a of ["admin.getSummary", "admin.listUsers", "admin.getAuditLogs", "admin.getSettings", "admin.listArticles"]) assert.equal(code(call(D, a)), "FORBIDDEN", a);
  for (const [a, p] of [["admin.updateUserStatus", { userId: E.sub, status: "suspended" }], ["admin.updateSettings", { maintenanceMode: true }], ["admin.saveArticle", { title: "t", body: "b", status: "published" }]]) assert.equal(code(call(D, a, p)), "FORBIDDEN", a);
  assert.equal(call(E, "user.updateProfile", { role: "super_admin" }).ok, true);
  assert.equal(call(E, "admin.whoami").data.role, null);
});
test("admin role matrix", () => {
  assert.equal(call(F, "admin.whoami").data.role, "super_admin");
  assert.equal(call(G, "admin.getSummary").ok, true); assert.equal(call(G, "admin.listUsers").ok, true);
  for (const a of ["admin.getAuditLogs", "admin.getSettings", "admin.listArticles"]) assert.equal(code(call(G, a)), "FORBIDDEN", a);
  assert.equal(call(H, "admin.listArticles").ok, true);
  for (const a of ["admin.getSummary", "admin.listUsers", "admin.getAuditLogs"]) assert.equal(code(call(H, a)), "FORBIDDEN", a);
  for (const a of ["admin.getSummary", "admin.listUsers", "admin.getAuditLogs", "admin.getSettings", "admin.listArticles"]) assert.equal(call(F, a).ok, true, a);
});
test("inactive admin role grants nothing", () => {
  const X = mk(9); call(X, "user.me"); grant(X, "super_admin", "false");
  assert.equal(call(X, "admin.whoami").data.role, null); assert.equal(code(call(X, "admin.getSummary")), "FORBIDDEN");
});
test("admin data is account-level only: no health data anywhere", () => {
  call(D, "cycles.create", { actualStartDate: dhaka(-40), notes: "SECRET-NOTE" });
  call(D, "dailyLogs.create", { date: dhaka(-1), symptoms: ["cramps"], notes: "SECRET-LOG" });
  const out = JSON.stringify([call(F, "admin.getSummary").data, call(F, "admin.listUsers", { limit: 100 }).data, call(F, "admin.getAuditLogs", { limit: 100 }).data, call(G, "admin.listUsers", { limit: 100 }).data]);
  assert.ok(!/SECRET|cramps|actualStartDate|symptom/.test(out));
  assert.deepEqual(Object.keys(call(F, "admin.listUsers").data.items[0]).sort(), ["createdAt", "displayName", "email", "status", "userId"]);
  assert.ok(call(F, "admin.getSummary").data.usage.cycleRecords >= 1);
});
test("suspend / reactivate; cannot touch self or admins; audited", () => {
  assert.equal(call(G, "admin.updateUserStatus", { userId: D.sub, status: "suspended" }).ok, true);
  assert.equal(code(call(D, "cycles.list")), "ACCOUNT_DISABLED");
  assert.equal(call(G, "admin.updateUserStatus", { userId: D.sub, status: "active" }).ok, true);
  assert.equal(call(D, "cycles.list").ok, true);
  assert.equal(code(call(G, "admin.updateUserStatus", { userId: G.sub, status: "suspended" })), "VALIDATION_ERROR");
  assert.equal(code(call(G, "admin.updateUserStatus", { userId: F.sub, status: "suspended" })), "FORBIDDEN");
  assert.equal(code(call(G, "admin.updateUserStatus", { userId: "123456", status: "suspended" })), "NOT_FOUND");
  assert.equal(code(call(G, "admin.updateUserStatus", { userId: D.sub, status: "banned" })), "VALIDATION_ERROR");
  const log = call(F, "admin.getAuditLogs", { limit: 100 }).data.items.map((x) => x.action);
  assert.ok(log.includes("admin.updateUserStatus:suspended") && log.includes("admin.listUsers"));
});
test("maintenance mode blocks users, not admins", () => {
  assert.equal(call(F, "admin.updateSettings", { maintenanceMode: true }).data.maintenanceMode, true);
  assert.equal(code(call(D, "cycles.list")), "MAINTENANCE");
  assert.equal(call(F, "admin.getSettings").data.maintenanceMode, true);
  assert.equal(call(F, "admin.updateSettings", { maintenanceMode: false }).ok, true);
  assert.equal(call(D, "cycles.list").ok, true);
  assert.equal(code(call(F, "admin.updateSettings", { maintenanceMode: "yes" })), "VALIDATION_ERROR");
});
test("CMS: editor writes, users only see published", () => {
  const a = call(H, "admin.saveArticle", { title: "শিরোনাম", body: "লেখা", status: "draft" }).data;
  assert.equal(call(D, "content.list").data.items.length, 0);
  call(H, "admin.saveArticle", { id: a.id, title: "শিরোনাম", body: "লেখা ২", status: "published" });
  const pub = call(D, "content.list").data.items; assert.equal(pub.length, 1); assert.equal(pub[0].body, "লেখা ২");
  assert.equal(call(F, "admin.listArticles").data.items.length, 1);
  assert.equal(code(call(H, "admin.saveArticle", { title: "", body: "x", status: "draft" })), "VALIDATION_ERROR");
  assert.equal(code(call(H, "admin.saveArticle", { title: "t", body: "x".repeat(7000), status: "draft" })), "VALIDATION_ERROR");
  assert.equal(code(call(H, "admin.saveArticle", { id: "00000000-0000-0000-0000-000000000000", title: "t", body: "b", status: "draft" })), "NOT_FOUND");
  assert.equal(call(H, "admin.deleteArticle", { id: a.id }).ok, true);
  assert.equal(call(D, "content.list").data.items.length, 0);
});
test("export contains only my data", () => {
  const out = call(D, "user.exportData").data;
  assert.equal(out.profile.userId, D.sub); assert.ok(out.cycles.length >= 1 && out.dailyLogs.length >= 1);
  assert.ok(!JSON.stringify(out).includes(E.sub)); assert.ok(!JSON.stringify(out).includes('"userId":"' + E.sub));
  assert.ok(call(F, "admin.getAuditLogs", { limit: 100 }).data.items.some((x) => x.action === "user.export"));
});
test("delete account: needs confirmation, removes all of MY rows only, audited", () => {
  for (let i = 0; i < 3; i++) call(D, "dailyLogs.create", { date: dhaka(-5 - i) });
  assert.equal(code(call(D, "user.deleteAccount", {})), "VALIDATION_ERROR");
  assert.equal(code(call(D, "user.deleteAccount", { confirm: "delete" })), "VALIDATION_ERROR");
  const before = (n) => sheets[n].rows.filter((r, i) => i > 0 && r[1] === E.sub).length;
  const eRows = { Cycles: before("Cycles"), DailyLogs: before("DailyLogs"), Reminders: before("Reminders") };
  assert.equal(call(D, "user.deleteAccount", { confirm: "DELETE" }).data.deleted, true);
  for (const n of ["Cycles", "DailyLogs", "Reminders", "Consents"]) assert.equal(sheets[n].rows.filter((r, i) => i > 0 && r[1] === D.sub).length, 0, n);
  assert.equal(sheets.Users.rows.filter((r) => r[0] === D.sub).length, 0);
  assert.deepEqual({ Cycles: before("Cycles"), DailyLogs: before("DailyLogs"), Reminders: before("Reminders") }, eRows);
  assert.ok(call(F, "admin.getAuditLogs", { limit: 100 }).data.items.some((x) => x.action === "user.delete" && x.actorUserId === D.sub));
  assert.equal(call(D, "cycles.list").data.total, 0); // signing in again starts a brand-new empty account
});

// ================= Step 1: personal cycle settings in the profile =================
const P1 = mk(10); call(P1, "user.me");
test("profile: personal cycle settings saved, cleared, validated; defaults are null", () => {
  const me = call(P1, "user.me").data;
  assert.deepEqual([me.cycleLengthDefault, me.lutealLength, me.ageBand], [null, null, ""]);
  const r = call(P1, "user.updateProfile", { cycleLengthDefault: 32, lutealLength: 12, ageBand: "26_41" }).data;
  assert.deepEqual([r.cycleLengthDefault, r.lutealLength, r.ageBand], [32, 12, "26_41"]);
  assert.equal(call(P1, "user.me").data.cycleLengthDefault, 32);
  const cleared = call(P1, "user.updateProfile", { cycleLengthDefault: null, lutealLength: "" }).data;
  assert.deepEqual([cleared.cycleLengthDefault, cleared.lutealLength, cleared.ageBand], [null, null, "26_41"]);
  for (const p of [{ cycleLengthDefault: 10 }, { cycleLengthDefault: 91 }, { cycleLengthDefault: 28.5 }, { cycleLengthDefault: "28" }, { lutealLength: 7 }, { lutealLength: 19 }, { ageBand: "teen" }, { ageBand: 5 }]) assert.equal(code(call(P1, "user.updateProfile", p)), "VALIDATION_ERROR", JSON.stringify(p));
  call(P1, "user.updateProfile", { cycleLengthDefault: 21, lutealLength: null });
  assert.equal(code(call(P1, "user.updateProfile", { lutealLength: 16 })), "VALIDATION_ERROR"); // 21 - 16 < 6
});
test("profile settings are private to the user and included in the export", () => {
  call(P1, "user.updateProfile", { cycleLengthDefault: 30, lutealLength: 13, ageBand: "42_45" });
  assert.equal(call(E, "user.me").data.cycleLengthDefault, null);
  const ex = call(P1, "user.exportData").data.profile; assert.deepEqual([ex.cycleLengthDefault, ex.lutealLength, ex.ageBand], [30, 13, "42_45"]);
  assert.ok(!JSON.stringify(call(F, "admin.listUsers", { limit: 100 }).data).includes("42_45")); // admin lists show no health-related profile data
});
<<<<<<< HEAD
=======

// ================= Step 2: Apps Script quota hygiene =================
test("quota hygiene: once the cache is warm a request costs 1 property read and 1 spreadsheet open", () => {
  call(A, "cycles.list"); // warm the cross-execution cache
  for (const [action, payload] of [["cycles.list", {}], ["dailyLogs.list", {}], ["reminders.list", {}], ["cycles.create", { actualStartDate: day(-400) }], ["user.updateProfile", { language: "bn" }]]) {
    stat.propReads = 0; stat.openById = 0;
    const r = call(A, action, payload); assert.ok(r.ok || r.error, action);
    assert.equal(stat.propReads, 1, action + ": property reads"); // GATEWAY_SECRET only
    assert.equal(stat.openById, 1, action + ": SpreadsheetApp.openById calls");
  }
});
test("spreadsheet id is cached across executions; GATEWAY_SECRET is not (rotation works at once)", () => {
  assert.equal(cache.get("cfg:ssid"), "mock");
  const old = props.GATEWAY_SECRET, rotated = "rotated-secret-" + "r".repeat(40);
  props.GATEWAY_SECRET = rotated;
  try {
    assert.equal(code(send(raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action: "health.check" }, SECRET))), "UNAUTHENTICATED");
    assert.equal(send(raw({ v: 1, ts: Math.floor(Date.now() / 1000), nonce: nonce(), action: "health.check" }, rotated)).ok, true);
  } finally { props.GATEWAY_SECRET = old; }
});

// ================= Step 3: age declaration, explicit consent, guardian, withdrawal =================
const [X, Y, M] = [11, 12, 13].map(mk);
const setPolicy = (k, v) => vm.runInContext("CONFIG." + k + " = " + JSON.stringify(v), ctx);
const usersRow = (u) => sheets.Users.rows.find((r) => r[0] === u.sub);
const col = (name) => HEADERS.Users.indexOf(name);
const consentRows = (u) => sheets.Consents.rows.filter((r, i) => i > 0 && r[1] === u.sub);
[X, Y, M].forEach((u) => rawCall(u, "user.me"));

test("enforcement: without consent data actions are refused; sign-in, consent, export and deletion still work", () => {
  assert.equal(rawCall(X, "user.me").data.consent.consentOk, false);
  for (const a of ["cycles.list", "dailyLogs.list", "reminders.list", "content.list", "user.updateProfile"]) assert.equal(code(rawCall(X, a, {})), "CONSENT_REQUIRED", a);
  assert.equal(rawCall(X, "consents.list").ok, true); assert.equal(rawCall(X, "user.exportData").ok, true);
  assert.equal(rawCall(X, "consents.list").data.required.policyVersion, POLICY);
  assert.equal(rawCall(F, "admin.getSummary").ok, true); // admin actions never touch health data and are not blocked by consent
});
test("legacy users (new columns blank) must consent before using the app", () => {
  rawCall(Y, "consents.record", ADULT()); assert.equal(rawCall(Y, "cycles.list").ok, true);
  usersRow(Y)[col("consentVersion")] = ""; usersRow(Y)[col("ageDeclaration")] = "";
  assert.equal(code(rawCall(Y, "cycles.list")), "CONSENT_REQUIRED");
  rawCall(Y, "consents.record", ADULT()); assert.equal(rawCall(Y, "cycles.list").ok, true);
});
test("adult consent: evidence rows, idempotent, status, audit without details", () => {
  const r = rawCall(X, "consents.record", ADULT());
  assert.equal(r.ok, true); assert.equal(r.data.status.consentOk, true); assert.equal(r.data.status.ageDeclaration, "adult");
  assert.equal(consentRows(X).length, 4); assert.deepEqual(consentRows(X).map((x) => x[2]).sort(), [...REQUIRED].sort());
  rawCall(X, "consents.record", ADULT()); assert.equal(consentRows(X).length, 4);
  assert.equal(rawCall(X, "cycles.list").ok, true);
  const audit = call(F, "admin.getAuditLogs", { limit: 100 }).data.items;
  assert.ok(audit.some((a) => a.action === "consent.record" && a.actorUserId === X.sub)); assert.ok(!JSON.stringify(audit).includes("ageDeclaration"));
});
test("consent validation: version, required types, age declaration, under-18 under the default 'block' policy", () => {
  const bad = (over) => code(rawCall(M, "consents.record", ADULT(over)));
  assert.equal(bad({ policyVersion: "1999-old" }), "VALIDATION_ERROR");
  assert.equal(bad({ consentTypes: REQUIRED.slice(0, 3) }), "VALIDATION_ERROR");                       // health consent missing
  assert.equal(bad({ consentTypes: [...REQUIRED, "ads"] }), "VALIDATION_ERROR");
  assert.equal(bad({ consentTypes: REQUIRED.filter((t) => t !== "health_data_processing") }), "VALIDATION_ERROR");
  assert.equal(bad({ ageDeclaration: "teen" }), "VALIDATION_ERROR"); assert.equal(bad({ ageDeclaration: undefined }), "VALIDATION_ERROR");
  assert.equal(bad({ guardian: { name: "x" } }), "VALIDATION_ERROR");                                 // adults must not send guardian data
  assert.equal(bad({ ageDeclaration: "minor", guardianConsent: true, guardian: { name: "Rahela", relationship: "mother" } }), "VALIDATION_ERROR"); // block policy
  assert.equal(code(rawCall(M, "cycles.list")), "CONSENT_REQUIRED"); assert.equal(consentRows(M).length, 0);
});
test("guardian policy (only when the owner enables it): needs guardian name, relation and explicit ticks; status follows policy", () => {
  setPolicy("MINORS_POLICY", "guardian_consent");
  try {
    const minor = (over = {}) => ADULT({ ageDeclaration: "minor", guardianConsent: true, guardian: { name: "Rahela Begum", relationship: "mother" }, ...over });
    const bad = (over) => code(rawCall(M, "consents.record", minor(over)));
    assert.equal(bad({ guardian: undefined }), "VALIDATION_ERROR"); assert.equal(bad({ guardianConsent: false }), "VALIDATION_ERROR");
    assert.equal(bad({ guardian: { name: "R", relationship: "mother" } }), "VALIDATION_ERROR"); assert.equal(bad({ guardian: { name: "Rahela", relationship: "neighbour" } }), "VALIDATION_ERROR");
    assert.equal(bad({ guardian: { name: "x".repeat(101), relationship: "mother" } }), "VALIDATION_ERROR");
    const ok = rawCall(M, "consents.record", minor()); assert.equal(ok.ok, true); assert.equal(ok.data.status.consentOk, true);
    assert.equal(usersRow(M)[col("ageBand")], "u18"); assert.equal(usersRow(M)[col("guardianConsent")], "yes");
    assert.ok(consentRows(M).some((r) => r[2] === "guardian_consent" && JSON.parse(r[6]).name === "Rahela Begum"));
    assert.ok(!JSON.stringify(call(F, "admin.getAuditLogs", { limit: 100 }).data).includes("Rahela"));      // no guardian name in the audit log
    assert.equal(code(rawCall(M, "user.updateProfile", { ageBand: "26_41" })), "VALIDATION_ERROR"); assert.equal(rawCall(M, "cycles.list").ok, true);
    assert.equal(rawCall(X, "user.updateProfile", { ageBand: "u18" }).error.code, "VALIDATION_ERROR"); // adult cannot pick the under-18 band
    const ex = rawCall(M, "user.exportData").data.consents; assert.ok(ex.some((c) => c.consentType === "guardian_consent" && c.details.name === "Rahela Begum"));
    setPolicy("MINORS_POLICY", "block"); // owner switches the policy off again: the minor is locked but can still export / delete
    assert.equal(code(rawCall(M, "cycles.list")), "CONSENT_REQUIRED"); assert.equal(rawCall(M, "user.me").data.consent.minorBlocked, true);
    assert.equal(rawCall(M, "user.exportData").ok, true);
  } finally { setPolicy("MINORS_POLICY", "block"); }
});
test("withdrawal: needs confirmation, locks data actions, marks evidence, export still works, re-consent restores", () => {
  assert.equal(code(rawCall(X, "consents.withdraw", {})), "VALIDATION_ERROR"); assert.equal(rawCall(X, "cycles.list").ok, true);
  const w = rawCall(X, "consents.withdraw", { confirm: "WITHDRAW" }); assert.equal(w.ok, true); assert.equal(w.data.status.consentOk, false);
  assert.ok(consentRows(X).every((r) => r[5]));                                                  // every row has withdrawnAt
  assert.equal(code(rawCall(X, "cycles.list")), "CONSENT_REQUIRED"); assert.equal(rawCall(X, "user.exportData").ok, true);
  rawCall(X, "consents.record", ADULT()); assert.equal(rawCall(X, "cycles.list").ok, true); assert.ok(consentRows(X).length >= 8);
  assert.ok(call(F, "admin.getAuditLogs", { limit: 100 }).data.items.some((a) => a.action === "consent.withdraw"));
});
test("changing the policy version forces everybody to consent again; the server is the single source of the version", () => {
  rawCall(Y, "consents.record", ADULT()); assert.equal(rawCall(Y, "cycles.list").ok, true);
  setPolicy("POLICY_VERSION", "2099-test");
  try {
    assert.equal(code(rawCall(Y, "cycles.list")), "CONSENT_REQUIRED"); assert.equal(rawCall(Y, "consents.list").data.required.policyVersion, "2099-test");
    assert.equal(code(rawCall(Y, "consents.record", ADULT())), "VALIDATION_ERROR");                  // stale version from an old page
    assert.equal(rawCall(Y, "consents.record", ADULT({ policyVersion: "2099-test" })).ok, true); assert.equal(rawCall(Y, "cycles.list").ok, true);
  } finally { setPolicy("POLICY_VERSION", POLICY); }
  assert.equal(code(rawCall(Y, "cycles.list")), "CONSENT_REQUIRED"); rawCall(Y, "consents.record", ADULT()); assert.equal(rawCall(Y, "cycles.list").ok, true);
});
test("deleting the account removes consent evidence too", () => {
  rawCall(Y, "consents.record", ADULT()); assert.ok(consentRows(Y).length > 0);
  assert.equal(rawCall(Y, "user.deleteAccount", { confirm: "DELETE" }).ok, true); assert.equal(consentRows(Y).length, 0);
});
test("audit-log retention: rows older than AUDIT_RETENTION_DAYS are purged, recent ones stay", () => {
  const days = vm.runInContext("CONFIG.AUDIT_RETENTION_DAYS", ctx), iso = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const before = sheets.AuditLogs.rows.length;
  sheets.AuditLogs.rows.push(["old1", "100000000000000001", "user.delete", "", iso(days + 5), "ok"], ["old2", "100000000000000001", "user.export", "", iso(days + 400), "ok"], ["new1", "100000000000000001", "user.export", "", iso(days - 5), "ok"]);
  const out = JSON.parse(JSON.stringify(vm.runInContext("purgeOldAuditLogs", ctx)()));
  assert.equal(out.purged, 2); assert.equal(sheets.AuditLogs.rows.length, before + 1); assert.ok(sheets.AuditLogs.rows.some((r) => r[0] === "new1")); assert.ok(!sheets.AuditLogs.rows.some((r) => r[0] === "old1"));
});
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
