# Verification

Run `npm test` in Node.js. The test executes the page script with two isolated JS contexts and a simulated Supabase API. It checks the sign-in callback, debounced writes, deferred refresh, independent edits, recovery after a failed save, conflicting journal edits and legacy migration. It does not prove real email delivery, physical device behavior or production permissions.

## Live smoke test

Use the same authorized account, profile and date on two devices. Avoid real journal entries during testing.

1. Check that a signed-out browser shows only login. Open an email link in the requesting browser. On another device test password sign-in after setting a password in Cloud sync. Reload and confirm the session survives.
2. Record the original value of an energy slider. Change it on device A. Wait for **✓ Synced** and check device B without refreshing. Allow at least one 20-second poll with both pages visible and no open editors.
3. Restore the original value from B and verify A. Reload both. Confirm the value persisted and no unexpected profile appeared.
4. On a test profile, disconnect one device after loading, make a change, and confirm it is not marked synced. Restore connectivity and wait for confirmation before closing.
5. Check that sign-out returns the browser to the login screen. Never paste sign-in links into reports.

For database checks use the SQL editor to inspect only row counts, revision numbers and timestamps. Verify anonymous access is revoked. Never run write or failure-injection tests against personal records without a recovery plan.
