# Security and recovery

## Access

The database checks the verified account against a private allowlist and checks the authenticated user ID on each record. The browser contains a publishable key. Never put service-role keys, passwords, access tokens, email sign-in links, journals or JSON exports in source, issues, screenshots or logs.

Only use trusted devices. Sessions, pending writes and earlier browser-only data may remain in browser storage. Sign out before leaving a shared computer. Sign-out applies to the current browser. A profile is an organizer within one account, not a security boundary.

Report security problems privately to the repository owner. Include the version, impact and reproduction steps using synthetic data. For an incident, revoke affected sessions, review Supabase Auth and database logs, and rotate any exposed privileged keys.

## Protect your history

- **Download all profiles** saves an unencrypted JSON backup. Keep it private, preferably on encrypted storage. Check the file before resetting a browser.
- Wait for **✓ Synced**. A pending local queue is vulnerable to clearing browser data. A connected session is required to open the cloud planner after a reload.
- On first login, previous browser profiles on this website are checked for migration. Other origins, the old local HTML file and SQLite require a manual JSON export.
- Use **Cloud sync → Import backup** to add a single profile or all-profiles export. Check the counts and dates under Profiles and History. Conflicting profiles may appear as additional copies. Keep your original export.
- For concurrent edits, check Profiles for **Saved copy**. Compare before manually reconciling. The database trigger retains up to 30 prior revisions per user. These can be consumed quickly and are not a long-term backup.

## Operator recovery

After confirming the affected account and obtaining approval, inspect only revision numbers and timestamps in the private SQL editor.

```sql
select revision, saved_at from planner_private.versions
where user_id = '<verified-user-uuid>'::uuid order by revision desc;
```

Export the selected revision's content privately as a JSON object. Import via the app to preserve the current version. Do not post contents to GitHub or reset the database. Archived versions must be handled separately when fulfilling an account deletion request.
