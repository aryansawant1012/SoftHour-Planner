# SoftHour Planner

[Open the planner](https://softhour-planner-beryl.vercel.app/) · [Testing](docs/TESTING.md) · [Security and recovery](SECURITY.md)

A private daily planner with an animated garden, six time-of-day themes, habit tracking, energy and mood, priorities, a weekly calendar, books, finances, breathing sessions and a journal.

## Use it on two devices

1. Open the production URL on each device. Use the same approved email address.
2. Open each sign-in link in the browser you intend to use. A link opened on a phone signs in that phone. Alternatively, on a signed-in device select **Cloud sync → Set password**. On the other device enter the same email and password. Password sign-in is the default. Choose **Use email link** if you need a link. The built-in provider limits this project to two emails per hour. The one-minute timer prevents rapid retries and cannot reset the provider quota.
3. Pick the same profile and date on both devices. Wait for **✓ Synced** after an edit.
4. Finish typing and close editors to receive deferred changes. **Cloud sync → Sync now** requests an immediate check.

The website is public. Planner records require the approved Supabase account. Profiles inside that account share access. The standalone Windows planner and SQLite file are separate from this hosted version.

## Header clock

Tap the clock in the animated header to switch between 12-hour and 24-hour local time. Open your profile for Settings and the time-of-day selector. Existing focus sessions remain available until saved or discarded. Saved sessions stay in History.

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


## Install and widgets

Open the production site over HTTPS. Install from Chrome’s app menu or Safari Share → Add to Home Screen. Open online and sign in before trying offline. The service worker caches static assets only. A signed-in device stores a local planner snapshot and pending edits in browser storage. Use only on trusted devices. Sign out online to remove the offline snapshot. Sign-in and synchronization require internet. Wait for Synced before clearing data.

### Windows
Launch Chrome with `--app=https://softhour-planner-beryl.vercel.app/?widget=1 --window-size=395,510` or use Profiles → Apps & widgets → Open desktop widget. This is a compact browser window with live updates, priorities and water controls. It is not registered with the Windows Widgets board.

### iPhone
Install Scriptable. Under Profiles → Apps & widgets copy the script into a new script named SoftHour. Create a key in the planner and paste it into the script's secure prompt on first run. Add the medium Scriptable widget and select SoftHour. The refresh time depends on iOS. Tap Refresh to reload the Home Screen widget in place. Widget contents can be visible to others. Revoke the key in the planner and remove the widget to disconnect.

Deploy the widget SQL migration after planner_state. The key grants read-only summaries for one profile for UTC yesterday, today and tomorrow to accommodate time zones. One key per account. Treat it like a secret. The database stores its digest, Scriptable saves the original in Keychain. Changing Supabase projects requires updating SoftHour.js and index.html. Run `node tests/widget.cjs` alongside npm test. Test iPhone delivery on-device.

### Sign-in persistence and widget updates

Remember me is checked by default per browser. Clear it for a tab session. Temporary offline edits must sync before closing the tab. A separate browser or iPhone Home Screen app may need its own sign-in.

Existing Scriptable users can replace the code in their SoftHour script from Apps & widgets without rotating the pairing key. Run the script to preview or choose a locally stored wallpaper crop. The illustration is redrawn on refresh. It simulates translucent glass and changes with the time of day. Scriptable requests a new snapshot after five minutes. iOS decides the actual schedule. With iOS 17 or later and a compatible Scriptable version, tap Refresh to run the widget render in place. Automatic refresh timing is managed separately by iOS. The displayed time is the last refresh attempt.

## Scenery and daily progress

Use the scenery selector beside the clock to choose Coral reef, Alpine lake or Garden. The default is Coral reef. The selection is part of the profile, independent of the six time-of-day palettes. The browser dashboard and Windows widget use the same landscape. For iPhone, install the latest SoftHour.js once. The widget reads the selected scenery from the paired profile on each render. It draws glowing shells, flowers or water lilies, with lighting based on the profile theme or the phone’s local time. Artwork changes on refresh. The Home Screen does not play continuous animations. Tap ↻ Refresh to fetch a new snapshot sooner.

The first 20 habits appear in the landscape. Reaching a goal reveals a pearl on Coral reef, opens a luminous flower in Garden or lights a floating lily on Alpine lake. Garden features drifting fireflies, butterflies and a balloon. Alpine lake features a moving aurora, water reflections and a sailboat. The glow intensifies after sunset. Tap XP for the selected date’s progress. The glass and the Pour a glass button both add one serving. Use the minus button to undo a serving. Reduced motion follows the operating system setting.

The artwork is drawn locally with SVG and CSS. No reference video or audio is distributed. Use Settings → Check all six modes to exercise the current scene with sample data.

## Privacy & Connecting Your Own Supabase Project

No Supabase credentials are stored in this repository. To connect your own instance:

1. Copy `config.example.js` to `config.js` (already listed in `.gitignore`).
2. Replace `supabaseUrl` and `supabaseKey` with **your own** Supabase project URL and browser-safe publishable key (never use a `service_role` key).
3. In `SoftHour.js` (for the Scriptable widget), replace `YOUR_PROJECT_REF` and `sb_publishable_YOUR_KEY_HERE` locally on your device.
