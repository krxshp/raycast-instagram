import { getPreferenceValues, open } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { recordRecent } from "./contacts";
import { dmUrl } from "./instagram";

export async function openInstagramLink(url: string): Promise<boolean> {
  try {
    await open(url, getPreferenceValues<Preferences>().browser);
    return true;
  } catch (error) {
    await showFailureToast(error, { title: "Could Not Open Instagram" });
    return false;
  }
}

export async function openDirectMessage(username: string): Promise<boolean> {
  if (!(await openInstagramLink(dmUrl(username)))) return false;

  try {
    await recordRecent(username);
  } catch (error) {
    await showFailureToast(error, { title: "Could Not Update Recents" });
  }
  return true;
}
