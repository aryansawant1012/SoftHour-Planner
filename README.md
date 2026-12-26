# SoftHour Planner

[Open the planner](https://softhour-planner-beryl.vercel.app/) · [Testing](docs/TESTING.md) · [Security and recovery](SECURITY.md)

A private daily planner with an animated garden, six time-of-day themes, habit tracking, energy and mood, priorities, a weekly calendar, books, finances, breathing sessions and a journal.

## Use it on two devices

1. Open the production URL on each device. Use the same approved email address.
2. Open each sign-in link in the browser you intend to use. A link opened on a phone signs in that phone. Alternatively, on a signed-in device select **Cloud sync → Set password**. On the other device enter the same email and password. Password sign-in is the default. Choose **Use email link** if you need a link. The built-in provider limits this project to two emails per hour. The one-minute timer prevents rapid retries and cannot reset the provider quota.
3. Pick the same profile and date on both devices. Wait for **✓ Synced** after an edit.
4. Finish typing and close editors to receive deferred changes. **Cloud sync → Sync now** requests an immediate check.

The website is public. Planner records require the approved Supabase account. Profiles inside that account share access. The standalone Windows planner and SQLite file are separate from this hosted version.

## Dashboard watch

The analog and digital clock shows local device time. Use 24h or Use 12h changes the display format for your profile.

## Focus timer

Press Start to count up or open Timer options to start a 1–1440 minute countdown. Pause and resume across devices with the same profile. The clock uses device timestamps, so keep automatic time enabled. Use Save session to add the time to History under the start date. Reset discards only the current session.

## Run locally

Use Node.js 22 and npm. Run these from the repository root.

```sh
npm install
npm test
npm run build
npx --yes serve@14 dist -l 3000
```

Use a separate Supabase project for development. The checked-in browser configuration points at production. Configure a development URL, publishable key and allowed redirect before logging in locally. Automated tests use no real account or network.

## How it works

- `index.html` contains the UI, Supabase Auth, local migration and synchronization code.
- `build.cjs` bundles the Supabase browser SDK with esbuild and copies the page to `dist/`.
- `supabase/bootstrap.sql` describes the database for a **new dedicated project**. Never run the bootstrap on the live project.
- `tests/sync.cjs` runs the application logic in isolated browser simulations.

See [deployment and database setup](docs/DEPLOYMENT.md) for provisioning, verification and rollback. The private license is in [LICENSE](LICENSE).
