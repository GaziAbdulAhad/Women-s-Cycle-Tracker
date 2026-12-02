// Config.gs — constants shared by all services. No secrets here (secrets live in Script Properties).
const CONFIG = {
  HEADERS: {
<<<<<<< HEAD
    Users: ['userId','email','displayName','photoURL','status','createdAt','updatedAt','timezone','language'],
    Cycles: ['cycleId','userId','actualStartDate','actualEndDate','createdAt','updatedAt','notes'],
    DailyLogs: ['logId','userId','date','flowLevel','symptomsJson','mood','sleepHours','notes','updatedAt'],
    Reminders: ['reminderId','userId','type','enabled','daysBefore','channel','updatedAt'],
    Consents: ['consentId','userId','consentType','policyVersion','acceptedAt','withdrawnAt'],
=======
    Users: ['userId','email','displayName','photoURL','status','createdAt','updatedAt','timezone','language','cycleLengthDefault','lutealLength','ageBand','ageDeclaration','consentVersion','guardianConsent'],
    Cycles: ['cycleId','userId','actualStartDate','actualEndDate','createdAt','updatedAt','notes'],
    DailyLogs: ['logId','userId','date','flowLevel','symptomsJson','mood','sleepHours','notes','updatedAt'],
    Reminders: ['reminderId','userId','type','enabled','daysBefore','channel','updatedAt'],
    Consents: ['consentId','userId','consentType','policyVersion','acceptedAt','withdrawnAt','details'],
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
    AdminRoles: ['userId','role','active','createdAt','updatedAt'],
    AuditLogs: ['eventId','actorUserId','action','targetUserId','timestamp','result'],
    AppSettings: ['settingKey','settingValue','updatedAt']
  },
  MAX_BODY_BYTES: 40000,
  CLOCK_SKEW_SEC: 300,   // accepted gateway clock difference
  NONCE_TTL_SEC: 600,    // must be > 2 * CLOCK_SKEW_SEC / 2 so a nonce outlives its timestamp window
  MAX_PAGE: 100,
  DEFAULT_TZ: 'Asia/Dhaka',
  LANGS: ['bn', 'en'],
<<<<<<< HEAD
=======
  AGE_BANDS: ['', 'u18', '18_25', '26_41', '42_45', '46_plus'],
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
  FLOW: ['', 'none', 'light', 'medium', 'heavy'],
  MOOD: ['', 'good', 'neutral', 'irritable', 'low'],
  LIMITS: { minCycle: 15, maxPeriodDays: 14 },
  REMINDER_TYPES: ['period_upcoming', 'daily_log'],
  CHANNELS: ['in_app', 'email'],
<<<<<<< HEAD
  CONSENT_TYPES: ['privacy_policy', 'terms', 'medical_disclaimer'],
=======
  // ---- LEGAL SETTINGS (decisions for the owner / a lawyer; see docs/legal-decisions.md) ----
  // Changing POLICY_VERSION makes every user accept again. It is the single source of truth (the browser asks the server).
  POLICY_VERSION: '2026-11-draft',
  // health_data_processing is the separate, explicit consent for sensitive health data (not bundled with the terms).
  REQUIRED_CONSENTS: ['privacy_policy', 'terms', 'medical_disclaimer', 'health_data_processing'],
  // 'block'            = under-18 users are refused (default: the law summaries ask for VERIFIABLE guardian consent, which this app cannot do).
  // 'guardian_consent' = under-18 users may continue after a self-declared guardian consent (NOT verified). Enable only on legal advice.
  MINORS_POLICY: 'block',
  GUARDIAN_RELATIONS: ['mother', 'father', 'legal_guardian', 'other'],
  AUDIT_RETENTION_DAYS: 365,
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
  ROLES: ['super_admin', 'support_admin', 'content_editor'],
  ARTICLE: { maxTitle: 120, maxBody: 6000 }
};

class ApiError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

<<<<<<< HEAD
function getProp_(key) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  if (!v) throw new ApiError('SERVER_MISCONFIGURED', 'Server is not configured');
  return v;
}
=======
// Apps Script quotas (consumer account): 50,000 Properties reads/writes per day, 30 simultaneous executions, 6 min per execution.
// Globals live for ONE execution only, so this memo is per request. resetRuntime_() is called at the start of every entry point.
var RT_ = { props: {}, ss: null, sheets: {} };
function resetRuntime_() { RT_ = { props: {}, ss: null, sheets: {} }; }

function getProp_(key) {
  if (RT_.props[key] !== undefined) return RT_.props[key];
  const v = PropertiesService.getScriptProperties().getProperty(key);
  if (!v) throw new ApiError('SERVER_MISCONFIGURED', 'Server is not configured');
  RT_.props[key] = v;
  return v;
}
// The spreadsheet id is not a secret, so it is also cached across executions for an hour (CacheService does not use the
// Properties quota). initializeDatabase() clears this cache. GATEWAY_SECRET is deliberately NOT cached across executions,
// so rotating it in Script Properties takes effect immediately.
function getSpreadsheetId_() {
  const cache = CacheService.getScriptCache();
  var id = cache.get('cfg:ssid');
  if (!id) { id = getProp_('SPREADSHEET_ID'); cache.put('cfg:ssid', id, 3600); }
  return id;
}
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
