// AuthService.gs — account records. userId = verified Google `sub` supplied by the gateway.
function upsertUser_(identity) {
  validateIdentity_(identity);
  return withLock_(function () {
    const found = readUserRecords_('Users', identity.sub)[0];
    if (found) {
      if (found.rec.status !== 'active') throw new ApiError('ACCOUNT_DISABLED', 'This account is not active');
      return found.rec;
    }
    const photo = typeof identity.picture === 'string' && /^https:\/\//.test(identity.picture) ? identity.picture.slice(0, 500) : '';
    const now = nowIso_();
    const rec = {
      userId: identity.sub, email: cleanText_(identity.email, 254, 'email'), displayName: cleanText_(identity.name, 100, 'name'),
<<<<<<< HEAD
      photoURL: photo, status: 'active', createdAt: now, updatedAt: now, timezone: CONFIG.DEFAULT_TZ, language: 'bn'
=======
      photoURL: photo, status: 'active', createdAt: now, updatedAt: now, timezone: CONFIG.DEFAULT_TZ, language: 'bn',
      cycleLengthDefault: '', lutealLength: '', ageBand: '', ageDeclaration: '', consentVersion: '', guardianConsent: ''
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
    };
    appendRecord_('Users', rec);
    appendAudit_(rec.userId, 'user.create', rec.userId, 'ok');
    return rec;
  });
}
<<<<<<< HEAD
function publicUser_(u) {
  return { userId: u.userId, email: u.email, displayName: u.displayName, photoURL: u.photoURL, timezone: u.timezone, language: u.language, createdAt: u.createdAt };
}
function userMe_(ctx) { return publicUser_(ctx.user); }
=======
const numOrNull_ = function (x) { return x === '' || x === undefined || x === null ? null : Number(x); };
function publicUser_(u) {
  return { userId: u.userId, email: u.email, displayName: u.displayName, photoURL: u.photoURL, timezone: u.timezone, language: u.language, createdAt: u.createdAt,
    cycleLengthDefault: numOrNull_(u.cycleLengthDefault), lutealLength: numOrNull_(u.lutealLength), ageBand: u.ageBand || '', ageDeclaration: u.ageDeclaration || '' };
}
function userMe_(ctx) { return Object.assign(publicUser_(ctx.user), { consent: consentStatus_(ctx.user) }); }
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
function userUpdateProfile_(ctx, p) {
  requireObject_(p);
  return withLock_(function () {
    const hit = findOwned_('Users', ctx.userId, 'userId', ctx.userId);
    const rec = hit.rec;
    if (p.timezone !== undefined) rec.timezone = validateTimezone_(p.timezone);
    if (p.language !== undefined) { if (CONFIG.LANGS.indexOf(p.language) < 0) throw bad_('Invalid language'); rec.language = p.language; }
    if (p.displayName !== undefined) rec.displayName = cleanText_(p.displayName, 100, 'displayName');
<<<<<<< HEAD
=======
    if (p.cycleLengthDefault !== undefined) rec.cycleLengthDefault = optInt_(p.cycleLengthDefault, 15, 90, 'cycleLengthDefault');
    if (p.lutealLength !== undefined) rec.lutealLength = optInt_(p.lutealLength, 8, 18, 'lutealLength');
    if (p.ageBand !== undefined) {
      rec.ageBand = validateAgeBand_(p.ageBand);
      if ((rec.ageDeclaration === 'adult' && rec.ageBand === 'u18') || (rec.ageDeclaration === 'minor' && rec.ageBand !== 'u18')) throw bad_('Age band does not match your age declaration');
    }
    if (rec.cycleLengthDefault !== '' && rec.lutealLength !== '' && Number(rec.cycleLengthDefault) - Number(rec.lutealLength) < 6) throw bad_('Cycle length and luteal length are inconsistent');
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
    rec.updatedAt = nowIso_();
    writeRecord_('Users', hit.row, rec); // status/userId/email are never taken from the client
    return publicUser_(rec);
  });
}
