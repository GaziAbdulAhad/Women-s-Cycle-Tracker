// AuditService.gs — account/admin events only. Never put health data or tokens here.
// Unauthenticated rejections are NOT written to the sheet (would let anyone fill it); they only reach console logs.
<<<<<<< HEAD
=======
// Deletes audit rows older than CONFIG.AUDIT_RETENTION_DAYS. Run daily by a trigger (installMaintenanceTrigger in Setup.gs).
function purgeOldAuditLogs() {
  resetRuntime_();
  const cutoff = Date.now() - CONFIG.AUDIT_RETENTION_DAYS * 86400000;
  const rows = readAll_('AuditLogs').filter(function (x) { const t = Date.parse(x.rec.timestamp); return t && t < cutoff; }).map(function (x) { return x.row; });
  if (rows.length) deleteRows_('AuditLogs', rows);
  return { purged: rows.length };
}
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
function appendAudit_(actorUserId, action, targetUserId, result) {
  appendRecord_('AuditLogs', { eventId: Utilities.getUuid(), actorUserId: actorUserId, action: action, targetUserId: targetUserId || '', timestamp: nowIso_(), result: result });
}
