import { initShell } from "../shell.js";
<<<<<<< HEAD
export const ready = Promise.resolve(initShell({ isPrivate: false }));
=======
import { h } from "../dom.js";
import { CONTACT_EMAIL } from "../policy.js";

function fillContact() {
  const ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(CONTACT_EMAIL);
  document.querySelectorAll("[data-contact]").forEach((el) => el.replaceChildren(ok ? h("a", { href: "mailto:" + CONTACT_EMAIL }, CONTACT_EMAIL) : h("strong", {}, "যোগাযোগের ঠিকানা এখনো দেওয়া হয়নি (প্রকাশের আগে js/policy.js-এ CONTACT_EMAIL দিন)")));
}
initShell({ isPrivate: false });
fillContact();
export const ready = Promise.resolve();
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
