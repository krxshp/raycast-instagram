# Instagram DMs

Launch Instagram DMs and group chats from Raycast on macOS and Windows using public deep links only.

## Commands

| Command                        | What it does                                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Instagram**                  | Opens a chat from a **nickname**, `@username`, profile URL, or group thread URL/ID (`instagram.com/direct/t/…`).                       |
| **Open Instagram Inbox**       | Opens the Instagram DM inbox.                                                                                                          |
| **Open Instagram Explore**     | Opens Instagram Explore.                                                                                                               |
| **Open Instagram Reels**       | Opens Instagram Reels.                                                                                                                 |
| **Manage Instagram Shortcuts** | Add/edit/pin/remove nicknames for 1:1 DMs and group chats (GCS), search everything, manage favorites/recents, and jump to quick links. |

### Nicknames

In **Manage Instagram Shortcuts**, save a short nickname such as `mom` or `design-gcs`:

- **DM** → maps to an Instagram username (opens `https://ig.me/m/<username>`)
- **Group chat / GCS** → maps to a thread ID or `instagram.com/direct/t/<id>/` URL (opens that thread in the browser)

Then run **Instagram** with that nickname to open the chat directly. No clipboard draft workaround — only clean public URLs.

Pinned nicknames sort first. Recents keep the last ten chats opened through the extension.

## Browser and privacy

Under **Raycast Settings → Extensions → Instagram DMs**, optionally select a **Browser**. Leaving it blank uses the system default. Instagram handles your session in the browser (needed for group threads).

The extension stores nicknames, favorites, pins, tags, and recents in Raycast LocalStorage. It does not use Instagram’s private API, cookies, or scraping.

## Development

Requires Node.js 22.22.2 or newer and Raycast.

```sh
npm ci
npm run dev
```

Validate changes with:

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

See [STORE_SUBMIT.md](STORE_SUBMIT.md) for Store publishing steps.

Licensed under the [MIT License](LICENSE).
