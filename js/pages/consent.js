// Age declaration + SEPARATE explicit health-data consent (+ guardian declaration only when the server allows under-18 users).
// The server decides everything (policy version, required consents, minors policy); this page only collects and sends.
import { getSession, saveSession, safeNext } from "../auth.js";
import { api, logout } from "../api.js";
import { initShell } from "../shell.js";
import { h, $, mount, say, loading, showError } from "../dom.js";
import { download } from "../csv.js";

const REL = { mother: "মা", father: "বাবা", legal_guardian: "আইনি অভিভাবক", other: "অন্য কেউ" };
const link = (href, t) => h("a", { href, target: "_blank", rel: "noopener" }, t);

async function main() {
  initShell({ isPrivate: false });
  const s = getSession(); if (!s) { location.replace("login.html"); return; }
  const next = safeNext(new URLSearchParams(location.search).get("next")), root = $("#content"), msg = $("#msg");
  loading(root);
  let info; try { info = await api("consents.list"); } catch (e) { showError(root, e, main); return; }
  const { required, status } = info;
  if (status.consentOk) { saveSession({ ...s, consentOk: true }); location.replace(next); return; }
  const allowMinors = required.minorsPolicy === "guardian_consent";
  const radio = (v, label) => h("label", { class: "opt" }, h("input", { type: "radio", name: "age", value: v, id: "age-" + v }), h("span", {}, label));
  const blocked = h("div", { id: "blocked", class: "notice err", role: "alert", hidden: !status.minorBlocked }, "এই সেবা এখন শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য, তাই আপনি অ্যাপ ব্যবহার করতে পারবেন না। আপনার তথ্য ডাউনলোড বা মুছে ফেলতে চাইলে নিচের অংশ দেখুন।");
  const guardian = h("fieldset", { id: "guardian", class: "fs", hidden: true }, h("legend", {}, "অভিভাবকের ঘোষণা"),
    h("p", { class: "mute" }, "১৮ বছরের কম বয়সীদের জন্য অভিভাবকের সম্মতি লাগে। আমরা অভিভাবকের পরিচয় যাচাই করতে পারি না, তাই অভিভাবকের উপস্থিতিতে এই পাতা পূরণ করুন।"),
    h("label", { for: "g-name" }, "অভিভাবকের নাম"), h("input", { id: "g-name", maxlength: "100", autocomplete: "off" }),
    h("label", { for: "g-rel" }, "সম্পর্ক"), h("select", { id: "g-rel" }, h("option", { value: "" }, "বেছে নিন"), (required.guardianRelations || []).map((k) => h("option", { value: k }, REL[k] || k))),
    h("label", { class: "opt" }, h("input", { type: "checkbox", id: "g-ok" }), h("span", {}, "আমি এই ব্যবহারকারীর অভিভাবক। এখানকার সব বিষয় পড়েছি এবং তার তথ্য প্রক্রিয়ায় সম্মতি দিচ্ছি।")));
  const submit = h("button", { class: "btn auth-big", type: "button", id: "submit" }, "সম্মতি দিন ও চালিয়ে যান");
  const picked = () => { const r = document.querySelector("input[name=age]:checked"); return r ? r.value : ""; };
  const refresh = () => { const v = picked(); guardian.hidden = !(v === "minor" && allowMinors); blocked.hidden = !((v === "minor" && !allowMinors) || (!v && status.minorBlocked)); submit.disabled = v === "minor" && !allowMinors; };
  const dEl = h("input", { id: "del-confirm", autocomplete: "off" });
  mount(root,
    h("p", { class: "auth-sub" }, "অ্যাপ ব্যবহারের আগে দুটি জিনিস লাগবে: আপনার বয়সের ঘোষণা এবং স্বাস্থ্যতথ্য ব্যবহারের আলাদা সম্মতি।"),
    h("fieldset", { class: "fs", onchange: refresh }, h("legend", {}, "১. বয়সের ঘোষণা"), radio("adult", "আমার বয়স ১৮ বছর বা তার বেশি"), radio("minor", "আমার বয়স ১৮ বছরের কম")),
    blocked, guardian,
    h("fieldset", { class: "fs" }, h("legend", {}, "২. শর্তাবলি"), h("label", { class: "opt" }, h("input", { type: "checkbox", id: "c-terms" }), h("span", {}, "আমি ", link("privacy.html", "গোপনীয়তা নীতি"), ", ", link("terms.html", "শর্তাবলি"), " ও ", link("disclaimer.html", "চিকিৎসা সতর্কতা"), " পড়েছি এবং মেনে নিচ্ছি."))),
    h("fieldset", { class: "fs" }, h("legend", {}, "৩. স্বাস্থ্যতথ্যে আলাদা সম্মতি"),
      h("label", { class: "opt" }, h("input", { type: "checkbox", id: "c-health" }), h("span", {}, "আমি স্পষ্টভাবে সম্মতি দিচ্ছি যে এই সেবা আমার মাসিক, ডিম্বস্ফোটনের অনুমান, উপসর্গ, মেজাজ, ঘুম ও জার্নালের মতো স্বাস্থ্য-সংক্রান্ত (সংবেদনশীল) তথ্য সংগ্রহ, সংরক্ষণ ও প্রক্রিয়া করবে।")),
      h("ul", { class: "mute" },
        h("li", {}, "তথ্য Google-এর সার্ভারে (Google Sheets, Apps Script, সাইন-ইন) এবং Cloudflare-এর সার্ভারে (শুধু সংযোগ ও সেশন) প্রক্রিয়া হয়; এই সার্ভার বাংলাদেশের বাইরে হতে পারে।"),
        h("li", {}, "সেবার পরিচালক Google Sheet-এ প্রযুক্তিগতভাবে আমার তথ্য দেখতে পারেন। তথ্য এন্ড-টু-এন্ড এনক্রিপ্টেড নয়।"),
        h("li", {}, "আমার স্বাস্থ্যতথ্য বিজ্ঞাপন, ট্র্যাকিং বা প্রোফাইলিংয়ে ব্যবহার হয় না।"),
        h("li", {}, "আমি যেকোনো সময় অ্যাকাউন্ট পেজে সম্মতি প্রত্যাহার, তথ্য ডাউনলোড এবং অ্যাকাউন্টসহ সব তথ্য মুছে ফেলতে পারি."))),
    submit, h("div", { id: "cmsg", role: "status", "aria-live": "polite" }),
    h("details", { class: "consent-more" }, h("summary", {}, "সম্মতি না দিতে চান?"),
      h("p", {}, "সম্মতি ছাড়া অ্যাপ ব্যবহার করা যাবে না। আপনি সাইন আউট করতে, আপনার তথ্য ডাউনলোড করতে বা অ্যাকাউন্ট মুছে ফেলতে পারেন।"),
      h("div", { class: "row" },
        h("button", { class: "btn alt", type: "button", id: "signout", onclick: async () => { await logout(); location.replace("index.html"); } }, "সাইন আউট"),
        h("button", { class: "btn alt", type: "button", id: "export", onclick: async () => { try { download("cycle-my-data.json", JSON.stringify(await api("user.exportData"), null, 2), "application/json"); say($("#cmsg"), "ডাউনলোড শুরু হয়েছে।"); } catch (e) { say($("#cmsg"), e.message, "err"); } } }, "আমার তথ্য ডাউনলোড")),
      h("label", { for: "del-confirm" }, "অ্যাকাউন্ট মুছতে DELETE লিখুন"), dEl,
      h("p", {}, h("button", { class: "btn danger", type: "button", id: "delete", onclick: async (ev) => {
        if (dEl.value !== "DELETE") return say($("#cmsg"), "নিশ্চিত করতে ঠিক DELETE লিখুন।", "err");
        ev.target.disabled = true;
        try { await api("user.deleteAccount", { confirm: "DELETE" }); await logout(); location.replace("index.html"); } catch (e) { say($("#cmsg"), e.message, "err"); ev.target.disabled = false; }
      } }, "অ্যাকাউন্ট ও সব তথ্য মুছুন"))));
  refresh();
  submit.addEventListener("click", async () => {
    const m = $("#cmsg"), v = picked();
    if (!v) return say(m, "প্রথমে বয়সের ঘোষণা বেছে নিন।", "err");
    if (v === "minor" && !allowMinors) return say(m, "এই সেবা এখন শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য।", "err");
    if (!$("#c-terms").checked) return say(m, "শর্তাবলিতে সম্মতির বাক্সে টিক দিন।", "err");
    if (!$("#c-health").checked) return say(m, "স্বাস্থ্যতথ্যে সম্মতির বাক্সে আলাদা করে টিক দিন।", "err");
    const payload = { policyVersion: required.policyVersion, consentTypes: required.requiredTypes, ageDeclaration: v };
    if (v === "minor") {
      const name = $("#g-name").value.trim(), rel = $("#g-rel").value;
      if (name.length < 2) return say(m, "অভিভাবকের নাম দিন।", "err");
      if (!rel) return say(m, "অভিভাবকের সম্পর্ক বেছে নিন।", "err");
      if (!$("#g-ok").checked) return say(m, "অভিভাবকের ঘোষণার বাক্সে টিক দিন।", "err");
      payload.guardianConsent = true; payload.guardian = { name, relationship: rel };
    }
    submit.disabled = true;
    try {
      const r = await api("consents.record", payload);
      if (!r.status.consentOk) throw new Error("সম্মতি রেকর্ড হয়নি। আবার চেষ্টা করুন।");
      const me = await api("user.me"); saveSession({ ...s, user: me, consentOk: true }); location.replace(next); return;
    } catch (e) { say(m, e.message, "err"); }
    submit.disabled = false;
  });
}
export const ready = main();
