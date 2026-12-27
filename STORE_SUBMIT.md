# Submit Instagram DMs to the Raycast Store

## Verify the extension locally

1. Sign in to Raycast. In your Raycast account's **Profile** settings, ensure your Raycast username is set to `krxshp`. The Store and `npm run lint` validate the `author` field online against `https://www.raycast.com/api/v1/users/krxshp` (`ray lint` will fail with a 404 until the `krxshp` Raycast account exists). [Raycast account settings](https://www.raycast.com/settings) · [Account management](https://manual.raycast.com/account-management)
2. Open a checkout of `krxshp/raycast-instagram` with Node.js 22.22.2 or newer and run `npm ci` from the repository root. On a fresh checkout, run `npm run dev` to attach the extension to Raycast, then stop the watcher with `Ctrl+C`. Run the checks below and open all three commands in Raycast after the distribution build. [Store preparation guide](https://developers.raycast.com/basics/prepare-an-extension-for-store)

   ```sh
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```

3. Verify that **Open Instagram DMs** opens the inbox. Use **Message Instagram User** with an accessible test account and paste forms such as `@username`, `https://www.instagram.com/<username>/`, and an invalid thread URL (`/direct/t/...`) to confirm parsing and Recents. In **Manage Instagram Favorites**, add an account with an alias and tag, pin and unpin it, edit it, open its DM and profile, copy its DM link and username, remove a recent, clear recents, and remove the favorite. Reopen the command to verify persistence. Try a blank **Browser** preference and a specific installed browser on both macOS and Windows if available.

## Capture the screenshots yourself

1. In the checkout, run `npm run dev`. In Raycast, find the built-in **Capture Window** command and assign it a hotkey such as `⌘⇧⌥M`. Older versions expose Window Capture in Advanced settings. [Raycast screenshot instructions](https://developers.raycast.com/basics/prepare-an-extension-for-store#adding-screenshots)
2. Open **Manage Instagram Favorites** in development mode with demo favorites (including an alias/tag and a pinned account) and demo recents. Press the capture hotkey and enable **Save to Metadata**. Repeat for the **Add Favorite** / **Edit Favorite** form and the **Message Instagram User** argument in Root Search (Raycast Store expects 3 to 6 screenshots).
3. Review all images yourself. Use 2000 × 1250 PNGs and keep the wallpaper and theme consistent. Check for personal usernames, messages, and other private data before committing. Save the captures in `metadata/` and remove `metadata/README.md`.

## Fork and submit

1. While signed into GitHub as `krxshp`, open the community extensions repository and click **Fork → Create fork**. Reuse `krxshp/extensions` if you already have the fork. [raycast/extensions](https://github.com/raycast/extensions)
2. From the standalone extension checkout, stop the development process and run the following commands. Commit the captured screenshots and leave the `{PR_MERGE_DATE}` placeholders in `CHANGELOG.md` for Raycast to replace on merge.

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

3. Complete the GitHub authorization prompt as `krxshp`. The Raycast CLI opens the pull request against `raycast/extensions` and squashes the extension's changes for submission. Verify that the PR targets `raycast/extensions:main` and includes `extensions/instagram-dms/`, the screenshots, and the changelog. [Raycast publishing guide](https://developers.raycast.com/basics/publish-an-extension)
4. Review the pull request and checklist yourself, respond to Raycast reviewers, and rerun `npm run publish` to send requested changes. Raycast publishes the extension after the maintainers approve and merge the PR. [Raycast extension guidelines](https://manual.raycast.com/extensions-guidelines)
