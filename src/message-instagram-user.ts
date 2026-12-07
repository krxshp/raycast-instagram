import { closeMainWindow, LaunchProps, showToast, Toast } from "@raycast/api";
import { openDirectMessage } from "./browser";
import { normalizeUsername, usernameHint } from "./instagram";

export default async function Command({
  arguments: { username: input },
}: LaunchProps<{ arguments: Arguments.MessageInstagramUser }>) {
  const username = normalizeUsername(input);
  if (!username) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Invalid Username",
      message: usernameHint,
    });
    return;
  }

  if (await openDirectMessage(username)) await closeMainWindow();
}
