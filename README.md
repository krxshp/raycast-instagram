# Instagram DMs

Open the Instagram inbox, jump to a conversation, and keep favorite contacts in Raycast for macOS.

## Commands

| Command                        | What it does                                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Open Instagram DMs**         | Opens the Instagram inbox in your browser.                                                                                             |
| **Message Instagram User**     | Opens a DM link for the username or Instagram URL you enter (with or without `@`) and adds it to Recents.                              |
| **Manage Instagram Favorites** | Saves, removes, and pins usernames. Search Favorites and Recents, then open a DM or profile or copy the DM link from the Action Panel. |

Press `⌘N` in **Manage Instagram Favorites** to add a username, or use **Save as Favorite** on a recent contact. Pinned favorites appear first. Recents shows the last ten distinct usernames you opened a DM for through the extension.

## Browser and privacy

Under **Raycast Settings → Extensions → Instagram DMs**, optionally select a **Browser**. Leaving it blank uses the system default. Instagram handles your session in the browser.

The extension opens public Instagram deep links on demand. It stores favorite usernames, pin states, and the last time each recent username was opened in Raycast LocalStorage.

## Development

On a Mac with Raycast and Node.js 22.22.2 or newer, run `npm ci` and `npm run dev` from the repository root.

Open the extension's commands in Raycast. Run `npm run lint` and `npm run build` to validate changes. See the [Store submission guide](STORE_SUBMIT.md) for the publishing steps.

Licensed under the [MIT License](LICENSE).
