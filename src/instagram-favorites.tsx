import {
  Action,
  ActionPanel,
  closeMainWindow,
  Form,
  getPreferenceValues,
  Icon,
  Keyboard,
  List,
  useNavigation,
} from "@raycast/api";
import { showFailureToast, useForm, usePromise } from "@raycast/utils";
import { openDirectMessage } from "./browser";
import {
  addFavorite,
  readContacts,
  removeFavorite,
  setFavoritePinned,
} from "./contacts";
import {
  dmUrl,
  normalizeUsername,
  profileUrl,
  usernameHint,
} from "./instagram";

export default function Command() {
  const { browser } = getPreferenceValues<Preferences>();
  const { data, isLoading, error, revalidate } = usePromise(readContacts);
  const favorites = data?.favorites ?? [];
  const recents = data?.recents ?? [];
  const pinnedByUsername = new Map(
    favorites.map(({ username, pinned }) => [username, pinned]),
  );
  const hasContacts = favorites.length > 0 || recents.length > 0;

  const addAction = (
    <Action.Push
      title="Add Favorite"
      icon={Icon.Plus}
      shortcut={Keyboard.Shortcut.Common.New}
      target={<AddFavoriteForm onAdd={revalidate} />}
    />
  );

  async function updateFavorite(
    update: () => Promise<void>,
    failureTitle: string,
  ) {
    try {
      await update();
    } catch (error) {
      await showFailureToast(error, { title: failureTitle });
      return;
    }
    await revalidate();
  }

  function contactItem(username: string, section: "favorites" | "recents") {
    const pinned = pinnedByUsername.get(username);

    return (
      <List.Item
        key={`${section}:${username}`}
        id={`${section}:${username}`}
        title={`@${username}`}
        icon={section === "favorites" ? Icon.Person : Icon.Clock}
        accessories={
          pinned ? [{ icon: Icon.Pin, tooltip: "Pinned Favorite" }] : undefined
        }
        actions={
          <ActionPanel>
            <ActionPanel.Section>
              <Action
                title="Open DM"
                icon={Icon.Message}
                onAction={async () => {
                  if (await openDirectMessage(username)) {
                    await revalidate();
                    await closeMainWindow();
                  }
                }}
              />
              <Action.Open
                title="Open Profile"
                icon={Icon.Person}
                target={profileUrl(username)}
                application={browser}
              />
              <Action.CopyToClipboard
                title="Copy DM Link"
                content={dmUrl(username)}
                shortcut={Keyboard.Shortcut.Common.Copy}
              />
            </ActionPanel.Section>
            <ActionPanel.Section>
              {pinned === undefined ? (
                <Action
                  title="Save as Favorite"
                  icon={Icon.Star}
                  onAction={() =>
                    updateFavorite(
                      () => addFavorite(username),
                      "Could Not Save Favorite",
                    )
                  }
                />
              ) : (
                <>
                  <Action
                    title={pinned ? "Unpin Favorite" : "Pin Favorite"}
                    icon={pinned ? Icon.PinDisabled : Icon.Pin}
                    onAction={() =>
                      updateFavorite(
                        () => setFavoritePinned(username, !pinned),
                        "Could Not Update Favorite",
                      )
                    }
                  />
                  <Action
                    title="Remove Favorite"
                    icon={Icon.Minus}
                    onAction={() =>
                      updateFavorite(
                        () => removeFavorite(username),
                        "Could Not Remove Favorite",
                      )
                    }
                  />
                </>
              )}
              {addAction}
            </ActionPanel.Section>
          </ActionPanel>
        }
      />
    );
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search usernames…">
      {!isLoading && (
        <List.EmptyView
          icon={hasContacts ? Icon.MagnifyingGlass : Icon.Star}
          title={
            error
              ? "Could Not Load Contacts"
              : hasContacts
                ? "No Matching Usernames"
                : "No Favorites or Recents"
          }
          description={
            hasContacts || error
              ? undefined
              : "Add a favorite or open a DM to see it here."
          }
          actions={
            <ActionPanel>
              {error && (
                <Action
                  title="Retry"
                  icon={Icon.ArrowClockwise}
                  onAction={() => revalidate()}
                />
              )}
              {addAction}
            </ActionPanel>
          }
        />
      )}
      {favorites.length > 0 && (
        <List.Section title="Favorites">
          {favorites.map(({ username }) => contactItem(username, "favorites"))}
        </List.Section>
      )}
      {recents.length > 0 && (
        <List.Section title="Recents">
          {recents.map(({ username }) => contactItem(username, "recents"))}
        </List.Section>
      )}
    </List>
  );
}

function AddFavoriteForm({ onAdd }: { onAdd: () => Promise<unknown> }) {
  const { pop } = useNavigation();
  const { handleSubmit, itemProps } = useForm<{ username: string }>({
    validation: {
      username: (value) =>
        normalizeUsername(value) ? undefined : usernameHint,
    },
    async onSubmit({ username: input }) {
      const username = normalizeUsername(input);
      if (!username) return false;

      try {
        await addFavorite(username);
      } catch (error) {
        await showFailureToast(error, { title: "Could Not Save Favorite" });
        return false;
      }

      await onAdd();
      pop();
    },
  });

  return (
    <Form
      navigationTitle="Add Favorite"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Add Favorite"
            icon={Icon.Plus}
            onSubmit={handleSubmit}
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        title="Username"
        placeholder="@username or Instagram URL"
        {...itemProps.username}
      />
    </Form>
  );
}
