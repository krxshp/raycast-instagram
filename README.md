# Instagram DMs

Open the Instagram inbox, jump to a conversation, and keep favorite contacts in Raycast on macOS and Windows.

## Commands

| Command                        | What it does                                                                                                                                                    |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Open Instagram DMs**         | Opens the Instagram inbox in your browser.                                                                                                                      |
| **Message Instagram User**     | Opens a DM link for the username or Instagram profile URL you enter (with or without `@`) and adds it to Recents.                                               |
| **Manage Instagram Favorites** | Saves, edits, pins, and tags favorites. Search Favorites and Recents by username, alias, or tag, then open a DM or profile or copy links from the Action Panel. |

Press `⌘N` / `Ctrl+N` in **Manage Instagram Favorites** to add a username. Favorites support an optional **alias** (display name) and **tag** (group label). Pinned favorites appear first. Recents shows the last ten distinct usernames you opened a DM for through the extension; clear them anytime from the Action Panel.

Accepted input for usernames includes `@username`, `instagram.com/username/`, `ig.me/m/username`, and URLs with query strings or trailing slashes. Instagram thread URLs (`/direct/t/...`) are not supported because they do not contain a public username.

## Browser and privacy

Under **Raycast Settings → Extensions → Instagram DMs**, optionally select a **Browser**. Leaving it blank uses the system default. Instagram handles your session in the browser.

The extension opens public Instagram deep links on demand. It stores favorite usernames, aliases, tags, pin states, and the last time each recent username was opened in Raycast LocalStorage. It does not use Instagram’s private API, cookies, or scraping.

## Development

On a machine with Raycast and Node.js 22.22.2 or newer, run `npm ci` and `npm run dev` from the repository root.

Open the extension's commands in Raycast. Validate changes with:

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

See the [Store submission guide](STORE_SUBMIT.md) for the publishing steps.

Licensed under the [MIT License](LICENSE).
