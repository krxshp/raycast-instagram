import { closeMainWindow, LaunchProps, showToast, Toast } from "@raycast/api";
import { resolveLaunchQuery } from "./bindings";
import { openLaunchTarget } from "./browser";
import { launchHint } from "./instagram";

export default async function Command({
  arguments: { query },
}: LaunchProps<{ arguments: Arguments.OpenChat }>) {
  const target = await resolveLaunchQuery(query);
  if (!target) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Nothing to Open",
      message: launchHint,
    });
    return;
  }

  if (await openLaunchTarget(target)) await closeMainWindow();
}
