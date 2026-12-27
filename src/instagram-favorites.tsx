import {
  Action,
  ActionPanel,
  Alert,
  closeMainWindow,
  confirmAlert,
  Form,
  getPreferenceValues,
  Icon,
  Keyboard,
  List,
  useNavigation,
} from "@raycast/api";
import { showFailureToast, useForm, usePromise } from "@raycast/utils";
import { openDirectMessage, openInstagramLink } from "./browser";
import {
  addFavorite,
  aliasMaxLength,
  clearRecents,
  contactSearchHaystack,
  Favorite,
  readContacts,
  removeFavorite,
  removeRecent,
  setFavoritePinned,
  tagMaxLength,
  updateFavorite,
} from "./contacts";
import {
  dmUrl,
  inboxUrl,
  normalizeUsername,
  profileUrl,
  usernameHint,
} from "./instagram";

export default function Command() {
  const { browser } = getPreferenceValues<Preferences>();
  const { data, isLoading, error, revalidate } = usePromise(readContacts);
  const favorites = data?.favorites ?? [];
  const recents = data?.recents ?? [];
  const favoriteByUsername = new Map(
    favorites.map((favorite) => [favorite.username, favorite]),
  );
  const hasContacts = favorites.length > 0 || recents.length > 0;

  const addAction = (
    <Action.Push
      title="Add Favorite"
      icon={Icon.Plus}
      shortcut={Keyboard.Shortcut.Common.New}
      target={<FavoriteForm mode="add" onSave={revalidate} />}
    />
  );

  const openInboxAction = (
    <Action
      title="Open Instagram Inbox"
      icon={Icon.Envelope}
      shortcut={{
        macOS: { modifiers: ["cmd", "shift"], key: "i" },
        Windows: { modifiers: ["ctrl", "shift"], key: "i" },
      }}
      onAction={async () => {
        if (await openInstagramLink(inboxUrl)) {
          await closeMainWindow();
        }
      }}
    />
  );

  async function runUpdate(
    update: () => Promise<void>,
    failureTitle: string,
  ): Promise<boolean> {
    try {
      await update();
    } catch (caught) {
      await showFailureToast(caught, { title: failureTitle });
      return false;
    }
    await revalidate();
    return true;
  }

  async function confirmClearRecents() {
    const confirmed = await confirmAlert({
      title: "Clear Recents?",
      message: "Remove every recent Instagram username from this extension.",
      primaryAction: {
        title: "Clear Recents",
        style: Alert.ActionStyle.Destructive,
      },
    });
    if (!confirmed) return;
    await runUpdate(clearRecents, "Could Not Clear Recents");
  }

  function contactActions(username: string, section: "favorites" | "recents") {
    const favorite = favoriteByUsername.get(username);
    const pinned = favorite?.pinned;

    return (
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
            shortcut={Keyboard.Shortcut.Common.Open}
          />
          <Action.CopyToClipboard
            title="Copy DM Link"
            content={dmUrl(username)}
            shortcut={Keyboard.Shortcut.Common.Copy}
          />
          <Action.CopyToClipboard
            title="Copy Username"
            content={`@${username}`}
            shortcut={Keyboard.Shortcut.Common.CopyName}
          />
          {openInboxAction}
        </ActionPanel.Section>
        <ActionPanel.Section>
          {favorite === undefined ? (
            <Action
              title="Save as Favorite"
              icon={Icon.Star}
              shortcut={Keyboard.Shortcut.Common.Save}
              onAction={() =>
                runUpdate(
                  () => addFavorite(username),
                  "Could Not Save Favorite",
                )
              }
            />
          ) : (
            <>
              <Action.Push
                title="Edit Favorite"
                icon={Icon.Pencil}
                shortcut={Keyboard.Shortcut.Common.Edit}
                target={
                  <FavoriteForm
                    mode="edit"
                    initial={favorite}
                    onSave={revalidate}
                  />
                }
              />
              <Action
                title={pinned ? "Unpin Favorite" : "Pin Favorite"}
                icon={pinned ? Icon.PinDisabled : Icon.Pin}
                shortcut={Keyboard.Shortcut.Common.Pin}
                onAction={() =>
                  runUpdate(
                    () => setFavoritePinned(username, !pinned),
                    "Could Not Update Favorite",
                  )
                }
              />
              <Action
                title="Remove Favorite"
                icon={Icon.Trash}
                style={Action.Style.Destructive}
                shortcut={Keyboard.Shortcut.Common.Remove}
                onAction={() =>
                  runUpdate(
                    () => removeFavorite(username),
                    "Could Not Remove Favorite",
                  )
                }
              />
            </>
          )}
          {section === "recents" && (
            <Action
              title="Remove from Recents"
              icon={Icon.Clock}
              shortcut={
                favorite === undefined
                  ? Keyboard.Shortcut.Common.Remove
                  : {
                      macOS: { modifiers: ["cmd", "shift"], key: "delete" },
                      Windows: {
                        modifiers: ["ctrl", "shift"],
                        key: "backspace",
                      },
                    }
              }
              onAction={() =>
                runUpdate(
                  () => removeRecent(username),
                  "Could Not Update Recents",
                )
              }
            />
          )}
          {addAction}
          {recents.length > 0 && (
            <Action
              title="Clear Recents"
              icon={Icon.Trash}
              style={Action.Style.Destructive}
              shortcut={Keyboard.Shortcut.Common.RemoveAll}
              onAction={confirmClearRecents}
            />
          )}
        </ActionPanel.Section>
      </ActionPanel>
    );
  }

  function contactItem(
    favoriteOrUsername: Favorite | string,
    section: "favorites" | "recents",
  ) {
    const favorite =
      typeof favoriteOrUsername === "string"
        ? favoriteByUsername.get(favoriteOrUsername)
        : favoriteOrUsername;
    const username =
      typeof favoriteOrUsername === "string"
        ? favoriteOrUsername
        : favoriteOrUsername.username;
    const alias = favorite?.alias;
    const tag = favorite?.tag;
    const pinned = favorite?.pinned;

    const accessories: List.Item.Accessory[] = [];
    if (tag) accessories.push({ tag: { value: tag } });
    if (pinned)
      accessories.push({ icon: Icon.Pin, tooltip: "Pinned Favorite" });

    return (
      <List.Item
        key={`${section}:${username}`}
        id={`${section}:${username}`}
        title={alias ?? `@${username}`}
        subtitle={alias ? `@${username}` : undefined}
        keywords={contactSearchHaystack({ username, alias, tag })}
        icon={section === "favorites" ? Icon.Person : Icon.Clock}
        accessories={accessories.length > 0 ? accessories : undefined}
        actions={contactActions(username, section)}
      />
    );
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search username, alias, or tag…"
    >
      {!isLoading && (
        <List.EmptyView
          icon={hasContacts ? Icon.MagnifyingGlass : Icon.Star}
          title={
            error
              ? "Could Not Load Contacts"
              : hasContacts
                ? "No Matching Contacts"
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
              {openInboxAction}
              {recents.length > 0 && (
                <Action
                  title="Clear Recents"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  onAction={confirmClearRecents}
                />
              )}
            </ActionPanel>
          }
        />
      )}
      {favorites.length > 0 && (
        <List.Section title="Favorites" subtitle={`${favorites.length}`}>
          {favorites.map((favorite) => contactItem(favorite, "favorites"))}
        </List.Section>
      )}
      {recents.length > 0 && (
        <List.Section title="Recents" subtitle={`${recents.length}`}>
          {recents.map(({ username }) => contactItem(username, "recents"))}
        </List.Section>
      )}
    </List>
  );
}

type FavoriteFormValues = {
  username: string;
  alias: string;
  tag: string;
};

function FavoriteForm({
  mode,
  initial,
  onSave,
}: {
  mode: "add" | "edit";
  initial?: Favorite;
  onSave: () => Promise<unknown>;
}) {
  const { pop } = useNavigation();
  const { handleSubmit, itemProps } = useForm<FavoriteFormValues>({
    initialValues: {
      username: initial ? `@${initial.username}` : "",
      alias: initial?.alias ?? "",
      tag: initial?.tag ?? "",
    },
    validation: {
      username: (value) =>
        mode === "edit" || normalizeUsername(value) ? undefined : usernameHint,
      alias: (value) =>
        !value?.trim() || value.trim().length <= aliasMaxLength
          ? undefined
          : `Keep aliases to ${aliasMaxLength} characters or fewer.`,
      tag: (value) =>
        !value?.trim() || value.trim().length <= tagMaxLength
          ? undefined
          : `Keep tags to ${tagMaxLength} characters or fewer.`,
    },
    async onSubmit(values) {
      const username =
        mode === "edit"
          ? initial!.username
          : normalizeUsername(values.username);
      if (!username) return false;

      try {
        if (mode === "add") {
          await addFavorite(username, {
            alias: values.alias,
            tag: values.tag,
          });
        } else {
          await updateFavorite(username, {
            alias: values.alias,
            tag: values.tag,
          });
        }
      } catch (caught) {
        await showFailureToast(caught, {
          title:
            mode === "add"
              ? "Could Not Save Favorite"
              : "Could Not Update Favorite",
        });
        return false;
      }

      await onSave();
      pop();
    },
  });

  return (
    <Form
      navigationTitle={mode === "add" ? "Add Favorite" : "Edit Favorite"}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={mode === "add" ? "Add Favorite" : "Save Favorite"}
            icon={mode === "add" ? Icon.Plus : Icon.Check}
            onSubmit={handleSubmit}
          />
        </ActionPanel>
      }
    >
      {mode === "add" ? (
        <Form.TextField
          title="Username"
          placeholder="@username or Instagram URL"
          {...itemProps.username}
        />
      ) : (
        <Form.Description
          title="Username"
          text={`@${initial!.username} (remove and re-add to change)`}
        />
      )}
      <Form.TextField
        title="Alias"
        placeholder="Optional display name"
        info={`Shown instead of @username. Max ${aliasMaxLength} characters.`}
        {...itemProps.alias}
      />
      <Form.TextField
        title="Tag"
        placeholder="Optional group or label"
        info={`Searchable label such as Work or Family. Max ${tagMaxLength} characters.`}
        {...itemProps.tag}
      />
    </Form>
  );
}
