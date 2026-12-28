# Submit Instagram DMs to the Raycast Store

## Verify the extension locally

1. Sign in to Raycast. In your Raycast account's **Profile** settings, ensure your Raycast username is set to `krxshp`. The Store and `npm run lint` validate the `author` field online against `https://www.raycast.com/api/v1/users/krxshp` (`ray lint` will fail with a 404 until the `krxshp` Raycast account exists). [Raycast account settings](https://www.raycast.com/settings) · [Account management](https://manual.raycast.com/account-management)
2. Open a checkout of `krxshp/raycast-instagram` with Node.js 22.22.2 or newer and run `npm ci` from the repository root. On a fresh checkout, run `npm run dev` to attach the extension to Raycast, then stop the watcher with `Ctrl+C`. Run the checks below and open the commands in Raycast after the distribution build. [Store preparation guide](https://developers.raycast.com/basics/prepare-an-extension-for-store)

   ```sh
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```

3. Manual checks:
   - **Instagram** with a nickname, `@username`, profile URL, and a group thread URL — each should open the matching public deep link (no clipboard draft).
   - **Manage Instagram Shortcuts**: add DM and GCS nicknames, pin/edit/remove, search, open Inbox/Explore/Reels, save favorites from recents, clear recents.
   - Try a blank **Browser** preference and a specific installed browser.

## Capture the screenshots yourself

1. In the checkout, run `npm run dev`. In Raycast, find the built-in **Capture Window** command and assign it a hotkey such as `⌘⇧⌥M`. [Raycast screenshot instructions](https://developers.raycast.com/basics/prepare-an-extension-for-store#adding-screenshots)
2. Capture 3 to 6 screenshots: Manage Shortcuts (nicknames + GCS + pinned), Add Nickname form, and the **Instagram** argument in Root Search. Use demo data and the same wallpaper/theme.
3. Use 2000 × 1250 PNGs. Strip personal data before committing. Save in `metadata/` and remove `metadata/README.md`.

## Fork and submit

1. While signed into GitHub as `krxshp`, fork [raycast/extensions](https://github.com/raycast/extensions) (reuse `krxshp/extensions` if it exists).
2. From this checkout:

   ```sh
   npm test
   npm run typecheck
   npm run lint
   npm run build
   git add -A -- metadata
   git commit -m "Add Raycast Store screenshots"
   git push origin main
   npm run publish
   ```

3. Complete GitHub authorization as `krxshp`. Confirm the PR targets `raycast/extensions:main` and includes `extensions/instagram-dms/`. [Publishing guide](https://developers.raycast.com/basics/publish-an-extension)
4. Respond to Raycast review feedback and rerun `npm run publish` as needed. [Extension guidelines](https://manual.raycast.com/extensions-guidelines)
