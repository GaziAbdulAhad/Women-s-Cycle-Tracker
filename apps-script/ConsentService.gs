<<<<<<< HEAD
// ConsentService.gs — records which policy version the user accepted (privacy, terms, medical disclaimer).
function consentOut_(r) { return { consentType: r.consentType, policyVersion: r.policyVersion, acceptedAt: r.acceptedAt, withdrawnAt: r.withdrawnAt }; }
function consentsList_(ctx) { return { items: readUserRecords_('Consents', ctx.userId).map(function (x) { return consentOut_(x.rec); }) }; }
function consentsRecord_(ctx, p) {
  requireObject_(p);
  if (typeof p.policyVersion !== 'string' || !/^[A-Za-z0-9._-]{1,32}$/.test(p.policyVersion)) throw bad_('Invalid policyVersion');
  const types = Array.isArray(p.consentTypes) ? p.consentTypes : [];
  if (!types.length || types.length > CONFIG.CONSENT_TYPES.length || types.some(function (t) { return CONFIG.CONSENT_TYPES.indexOf(t) < 0; })) throw bad_('Invalid consentTypes');
  return withLock_(function () {
    const mine = readUserRecords_('Consents', ctx.userId).map(function (x) { return x.rec; });
    types.forEach(function (t) {
      if (mine.some(function (r) { return r.consentType === t && r.policyVersion === p.policyVersion && !r.withdrawnAt; })) return;
      appendRecord_('Consents', { consentId: Utilities.getUuid(), userId: ctx.userId, consentType: t, policyVersion: p.policyVersion, acceptedAt: nowIso_(), withdrawnAt: '' });
    });
    return consentsList_(ctx);
=======
// ConsentService.gs — age declaration, explicit consents, guardian consent and withdrawal.
// The Consents sheet is the append-only EVIDENCE log (who accepted what, which version, when). The Users row keeps the CURRENT status
// (ageDeclaration, consentVersion, guardianConsent) so every request can be checked without an extra sheet read.
function consentOut_(r) { return { consentType: r.consentType, policyVersion: r.policyVersion, acceptedAt: r.acceptedAt, withdrawnAt: r.withdrawnAt }; }

function consentStatus_(u) {
  const decl = u.ageDeclaration || '';
  const guardianOk = decl === 'minor' && CONFIG.MINORS_POLICY === 'guardian_consent' && u.guardianConsent === 'yes';
  return {
    consentOk: u.consentVersion === CONFIG.POLICY_VERSION && (decl === 'adult' || guardianOk),
    ageDeclaration: decl,
    minorBlocked: decl === 'minor' && CONFIG.MINORS_POLICY !== 'guardian_consent',
    consentVersion: u.consentVersion || '',
    policyVersion: CONFIG.POLICY_VERSION
  };
}
function consentRequirements_() {
  return { policyVersion: CONFIG.POLICY_VERSION, requiredTypes: CONFIG.REQUIRED_CONSENTS, minorsPolicy: CONFIG.MINORS_POLICY, guardianRelations: CONFIG.GUARDIAN_RELATIONS };
}
function consentsList_(ctx) {
  const items = readUserRecords_('Consents', ctx.userId).map(function (x) { return consentOut_(x.rec); });
  const me = readUserRecords_('Users', ctx.userId)[0];
  return { items: items, required: consentRequirements_(), status: consentStatus_(me ? me.rec : {}) };
}

function consentsRecord_(ctx, p) {
  requireObject_(p);
  if (p.policyVersion !== CONFIG.POLICY_VERSION) throw bad_('Policy version is out of date');
  const types = Array.isArray(p.consentTypes) ? p.consentTypes : [];
  if (CONFIG.REQUIRED_CONSENTS.some(function (t) { return types.indexOf(t) < 0; }) || types.some(function (t) { return CONFIG.REQUIRED_CONSENTS.indexOf(t) < 0; })) throw bad_('All required consents are needed');
  if (p.ageDeclaration !== 'adult' && p.ageDeclaration !== 'minor') throw bad_('Invalid ageDeclaration');
  var guardian = null;
  if (p.ageDeclaration === 'minor') {
    if (CONFIG.MINORS_POLICY !== 'guardian_consent') throw bad_('Under-18 accounts are not allowed');
    requireObject_(p.guardian);
    if (p.guardianConsent !== true) throw bad_('Guardian consent is required');
    const name = cleanText_(p.guardian.name, 100, 'guardian name');
    if (name.length < 2) throw bad_('Guardian name is required');
    if (CONFIG.GUARDIAN_RELATIONS.indexOf(p.guardian.relationship) < 0) throw bad_('Invalid guardian relationship');
    guardian = { name: name, relationship: p.guardian.relationship };
  } else if (p.guardian !== undefined || p.guardianConsent === true) {
    throw bad_('Guardian details are only for under-18 accounts');
  }
  return withLock_(function () {
    const mine = readUserRecords_('Consents', ctx.userId).map(function (x) { return x.rec; });
    const now = nowIso_(), base = JSON.stringify({ ageDeclaration: p.ageDeclaration });
    const rows = CONFIG.REQUIRED_CONSENTS.map(function (t) { return { type: t, details: base }; });
    if (guardian) rows.push({ type: 'guardian_consent', details: JSON.stringify(guardian) });
    rows.forEach(function (w) {
      if (mine.some(function (r) { return r.consentType === w.type && r.policyVersion === CONFIG.POLICY_VERSION && !r.withdrawnAt && r.details === w.details; })) return;
      appendRecord_('Consents', { consentId: Utilities.getUuid(), userId: ctx.userId, consentType: w.type, policyVersion: CONFIG.POLICY_VERSION, acceptedAt: now, withdrawnAt: '', details: w.details });
    });
    const hit = findOwned_('Users', ctx.userId, 'userId', ctx.userId), u = hit.rec;
    u.ageDeclaration = p.ageDeclaration; u.consentVersion = CONFIG.POLICY_VERSION; u.guardianConsent = guardian ? 'yes' : '';
    if (p.ageDeclaration === 'minor') u.ageBand = 'u18'; else if (u.ageBand === 'u18') u.ageBand = '';
    u.updatedAt = now;
    writeRecord_('Users', hit.row, u);
    appendAudit_(ctx.userId, 'consent.record', ctx.userId, 'ok'); // no details (no guardian name) in the audit log
    return consentsList_({ userId: ctx.userId });
  });
}

// Withdrawal: all active consents get a withdrawnAt time and the account is locked (CONSENT_REQUIRED) until the user consents again.
// The data itself stays until the user deletes the account; export and deletion keep working while locked.
function consentsWithdraw_(ctx, p) {
  requireObject_(p);
  if (p.confirm !== 'WITHDRAW') throw bad_('Confirmation required');
  return withLock_(function () {
    const now = nowIso_();
    readUserRecords_('Consents', ctx.userId).forEach(function (x) { if (!x.rec.withdrawnAt) { x.rec.withdrawnAt = now; writeRecord_('Consents', x.row, x.rec); } });
    const hit = findOwned_('Users', ctx.userId, 'userId', ctx.userId);
    hit.rec.consentVersion = ''; hit.rec.guardianConsent = ''; hit.rec.updatedAt = now;
    writeRecord_('Users', hit.row, hit.rec);
    appendAudit_(ctx.userId, 'consent.withdraw', ctx.userId, 'ok');
    return consentsList_({ userId: ctx.userId });
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
  });
}
