# Deployment runbook

## Fresh Supabase project

1. Create a dedicated project. In the SQL editor, review and run [bootstrap.sql](../supabase/bootstrap.sql) once. It restricts new Auth signups project-wide and must not be applied to an unrelated or existing database.
2. In the private SQL editor add the approved lowercase email to `planner_private.owner_email`. Never commit the email. Use an INSERT with one text value.
3. Enable email authentication and confirmation. Set the Auth Site URL and exact allowed callback to the deployed origin with a trailing slash. For development use a separate project with the local callback. The login uses email links or an optional password. Sign-in requests do not create accounts. Invite the allowlisted email in Supabase Auth before first use. Check email delivery limits and SMTP configuration before inviting additional users.
4. Replace the two public client arguments to `window.supabase.createClient` in index.html with the new project URL and publishable key. No privileged secrets are needed by the browser.
5. Check that Row Level Security is enabled on public.planner_state and that it is in the supabase_realtime publication. Review Supabase security advisors.

## Publish

Use Vercel preset Other, root directory at repository root, Node 22, install command `npm install`, build command `npm run build`, output directory `dist`. Publish only the built site. The production alias is https://softhour-planner-beryl.vercel.app/.

Run tests before publishing. Check that both the HTML and /supabase.js load. Verify the production alias after deployment. The current release uses a direct Vercel deployment. GitHub pushes alone are not a deployment unless a Git integration is connected. If connecting later, select the existing project, private repository and main branch.

## Sync and rollback

Each signed-in account owns one versioned JSON snapshot. Writes compare the current revision before updating. Realtime notifications, window focus, reconnect and a 20-second visible-tab poll request updates. The UI delays replacing focused editors. Same-field conflicts preserve a separate profile. A device without connectivity must reconnect before pending edits are durable in the cloud.

To roll back the UI, promote the last known working deployment in Vercel and check the canonical URL. Do not downgrade the database or rerun bootstrap. See [recovery](../SECURITY.md).
