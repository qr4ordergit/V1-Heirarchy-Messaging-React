import { useState, useEffect } from "react";
import type { ChangeEvent } from "react";
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Group,
  Menu,
  Paper,
  Pill,
  Stack,
  Tabs,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconCheck,
  IconDoorExit,
  IconDotsVertical,
  IconEdit,
  IconLink,
  IconMailCheck,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUser,
  IconUsersGroup,
  IconX,
} from "@tabler/icons-react";
import ContactModal from "../../component/modal/ContactModal";
import CreateGroupModal from "../../component/modal/CreateGroupModal";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuthStore } from "../../store/auth/auth.store";
import { useConversationTypeStore } from "../../store/conversation/conversation.type.store";
import {
  getContactsApi,
  getGroupsApi,
  getContactDetailsApi,
  saveContactApi,
  deleteContactApi,
  deleteGroupApi,
  leaveGroupApi,
  startConversationApi,
  createInviteLinkApi,
  saveGroupPayloadApi,
  getPendingInviteApi,
  acceptInviteApi,
  rejectInviteApi,
  type InviteInformation,
  copyToClipboardSafely,
} from "../../api/contactApi";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "../../store/language/language.store";
import "./contact.css";

export interface Contact {
  id: string;
  username: string;
  name: string;
  phone: string;
  email: string;
  color: string;
  profile_picture?: string;
}

export interface GroupItem {
  _id: string;
  group_name: string;
  group_description?: string;
  admins: string[];
  members: string[];
  group_image?: string;
  profile_url?: string;
  created_by: string;
  member_count: number;
  only_admins_can_message: boolean;
  invites?: string[];
  soft_deleted?: boolean;
}

export type ContactFormValues = Omit<Contact, "id" | "color"> & {
  color?: string;
  passKey?: string;
};

type ActionType = "open" | "edit" | "delete" | "invite" | "leave";

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const Contact = () => {
  const setType = useConversationTypeStore((state) => state.setType);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<GroupItem | null>(null);
  const [pendingInvite, setPendingInvite] = useState<InviteInformation | null>(
    null,
  );
  const [inviteActionLoading, setInviteActionLoading] = useState(false);

  const [activeAction, setActiveAction] = useState<{
    id: string;
    type: ActionType;
  } | null>(null);
  const startAction = (id: string, type: ActionType) =>
    setActiveAction({ id, type });
  const endAction = () => setActiveAction(null);
  // any action running on this row (dims the row / wait cursor)
  const isBusy = (id: string) => activeAction?.id === id;
  // THIS specific action running on this row (spinner on that one icon only)
  const isLoading = (id: string, type: ActionType) =>
    activeAction?.id === id && activeAction.type === type;
  const [creatingGroupLoading, setCreatingGroupLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<string | null>("contacts");
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [selectedGroupContacts, setSelectedGroupContacts] = useState<Contact[]>(
    [],
  );
  const [groupModalOpened, setGroupModalOpened] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { translation } = useTranslation();
  const isDetailActive = location.pathname.split("/").length > 3;

  const userDetails = useAuthStore((state) => state.userDetails);
  const target_user = useAuthStore((state) => state.target_user);
  const currentUsername = target_user || userDetails?.username || "";

  const fetchContacts = async () => {
    setLoading(true);
    const data = await getContactsApi();
    if (data) setContacts(data);
    setLoading(false);
  };

  const fetchGroups = async () => {
    setGroupsLoading(true);
    const data = await getGroupsApi();
    if (data) setGroups(data);

    const storedInviteCode = localStorage.getItem("group_invite_code");
    if (storedInviteCode && currentUsername) {
      const inviteData = await getPendingInviteApi(storedInviteCode);
      setPendingInvite(inviteData);
    } else {
      setPendingInvite(null);
    }
    setGroupsLoading(false);
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleTabChange = (value: string | null) => {
    setActiveTab(value);
    if (value === "groups") fetchGroups();
    else fetchContacts();
  };

  const handleInviteAction = async (accept: boolean) => {
    const inviteCode = localStorage.getItem("group_invite_code");
    if (!inviteCode) return;

    setInviteActionLoading(true);
    const ok = accept
      ? await acceptInviteApi(inviteCode, currentUsername)
      : await rejectInviteApi(inviteCode);
    setInviteActionLoading(false);

    if (ok) {
      localStorage.removeItem("group_invite_code");
      setPendingInvite(null);
      if (accept) await fetchGroups();
    }
  };

  const handleShareGroup = async (group: GroupItem) => {
    startAction(group._id, "invite");
    try {
      let inviteUrl = group.invites?.[0]
        ? `${window.location.origin}/#/invites/${group.invites[0]}`
        : "";

      if (!inviteUrl) {
        const generated = await createInviteLinkApi(
          group._id,
          group.created_by,
        );
        if (generated) {
          inviteUrl = `${window.location.origin}/#/invites/${generated}`;
        }
      }

      if (!inviteUrl) return;

      const copied = await copyToClipboardSafely(inviteUrl);

      if (navigator.share) {
        try {
          await navigator.share({
            title:
              `${translation("contact.shareLinkTitle", "Join")}` +
              ` ${group.group_name}`,
            text: `${translation("contact.shareLinkText1", "Join our group")} "${group.group_name}" ${translation("contact.shareLinkText2", "on Chat Hub:")}`,
            url: inviteUrl,
          });
          return;
        } catch (err: any) {
          if (err.name === "AbortError") return;
        }
      }

      if (copied) {
        notifications.show({
          title: "",
          message: translation(
            "contact.shareLinkMsg",
            "Invite link copied to clipboard!",
          ),
          color: "green",
          icon: <IconCheck size={18} />,
        });
      }
    } finally {
      endAction();
    }
  };

  const handleLeaveGroup = async (group: GroupItem) => {
    if (
      !window.confirm(
        `${translation("contact.txtLeaveGroupAlert", "Are you sure you want to leave")} "${group.group_name}"?`,
      )
    )
      return;
    startAction(group._id, "leave");
    const ok = await leaveGroupApi(group._id);
    if (ok) await fetchGroups();
    endAction();
  };

  const handleDeleteGroup = async (group: GroupItem) => {
    if (
      !window.confirm(
        `${translation("contact.txtDeleteGroupAlert", "Are you sure you want to delete group")} "${group.group_name}"?`,
      )
    )
      return;
    startAction(group._id, "delete");
    const ok = await deleteGroupApi(group._id);
    if (ok) await fetchGroups();
    endAction();
  };

  const handleContactClick = async (contact: Contact) => {
    if (isCreatingGroup) {
      setSelectedGroupContacts((prev) =>
        prev.some((c) => c.id === contact.id)
          ? prev.filter((c) => c.id !== contact.id)
          : [...prev, contact],
      );
      return;
    }
    const targetUserId = contact.id.split("#")[1];
    if (!targetUserId) return;

    startAction(contact.id, "open");
    const res = await startConversationApi(targetUserId);
    endAction();

    if (res?.success && res.conversation_id) {
      setType("dm");
      navigate(`/chats/${encodeURIComponent(res.conversation_id)}`);
    }
  };

  const handleDeleteContact = async (contact: Contact) => {
    const contactUserId = contact.username || contact.id.split("#")[1];
    if (
      !contactUserId ||
      !window.confirm(
        `${translation("contact.txtDeleteContactAlert", "Are you sure you want to delete")} ${contact.name}?`,
      )
    )
      return;

    startAction(contact.id, "delete");
    const ok = await deleteContactApi(contactUserId, currentUsername);
    if (ok) await fetchContacts();
    endAction();
  };

  const handleEditContact = async (contact: Contact) => {
    const contactUserId = contact.username || contact.id.split("#")[1];
    if (!contactUserId) return;

    startAction(contact.id, "edit");
    const fetched = await getContactDetailsApi(contactUserId);
    endAction();

    if (fetched) {
      setSelectedContact({
        id: fetched._id || contact.id,
        username: fetched.contact_user_id || "",
        name: fetched.display_name || "",
        phone: fetched.phone || "",
        email: fetched.email || "",
        color: contact.color || "indigo",
      });
      setOpened(true);
    }
  };

  const handleSaveContact = async (
    values: ContactFormValues,
    passNeeded: boolean,
  ) => {
    setSavingContact(true);
    try {
      const ok = await saveContactApi(
        values,
        passNeeded,
        Boolean(selectedContact),
        currentUsername,
      );
      if (ok) {
        await fetchContacts();
        setOpened(false);
      }
    } finally {
      setSavingContact(false);
    }
  };

  const handleSaveGroupPayload = async (
    payload: Record<string, any>,
    isEdit: boolean,
  ) => {
    setCreatingGroupLoading(true);
    const ok = await saveGroupPayloadApi(payload, isEdit, selectedGroup?._id);
    setCreatingGroupLoading(false);

    if (ok) {
      setGroupModalOpened(false);
      setIsCreatingGroup(false);
      setSelectedGroupContacts([]);
      setSelectedGroup(null);
      fetchGroups();
    }
  };

  const query = search.toLowerCase();
  const filteredContacts = contacts.filter((c) =>
    [c.name, c.username, c.phone, c.email].some((v) =>
      v.toLowerCase().includes(query),
    ),
  );
  const filteredGroups = groups.filter((g) =>
    [g.group_name, g.group_description || ""].some((v) =>
      v.toLowerCase().includes(query),
    ),
  );

  const searchClassNames = {
    input: "glass-search-input",
    section: "glass-search-section",
  };

  return (
    <div className="w-full h-full px-1">
      <div className="flex flex-col md:flex-row h-full overflow-hidden gap-3">
        <div
          className={`contact-panel w-full md:w-7/12 ${isDetailActive ? "hidden md:flex" : "flex"}`}
        >
          <Stack className="contact-panel-inner" gap="xs">
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              variant="unstyled"
              classNames={{ list: "pill-list", tab: "pill-tab" }}
              className="w-full"
              styles={{
                tab: { paddingInline: 10 },
                tabSection: { marginInline: 4 },
              }}
            >
              <Tabs.List>
                <Tabs.Tab
                  value="contacts"
                  leftSection={<IconUser size={14} />}
                  rightSection={
                    <ActionIcon
                      component="div"
                      role="button"
                      tabIndex={0}
                      size="xs"
                      variant="subtle"
                      color="white"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedContact(null);
                        setOpened(true);
                      }}
                    >
                      <IconPlus size={12} />
                    </ActionIcon>
                  }
                >
                  {translation("contact.tabContactList", "Contact List")}
                </Tabs.Tab>

                <Tabs.Tab
                  value="groups"
                  leftSection={<IconUsersGroup size={14} />}
                  rightSection={
                    <ActionIcon
                      component="div"
                      role="button"
                      tabIndex={0}
                      size="xs"
                      variant="subtle"
                      color="white"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTab("contacts");
                        setIsCreatingGroup(true);
                      }}
                    >
                      <IconPlus size={12} />
                    </ActionIcon>
                  }
                >
                  {translation("contact.tabGroupList", "Group List")}
                </Tabs.Tab>
              </Tabs.List>
            </Tabs>

            {activeTab === "contacts" && (
              <>
                <Stack gap="xs">
                  {isCreatingGroup && (
                    <Group justify="space-between">
                      <Text size="xs" fw={600} c="white">
                        {translation(
                          "contact.txtSelectMembersGroup",
                          "Select members for group",
                        )}
                      </Text>
                      <Group gap="xs">
                        <Button
                          size="xs"
                          color="indigo"
                          onClick={() => {
                            if (!selectedGroupContacts.length) return;
                            setSelectedGroup(null);
                            setGroupModalOpened(true);
                          }}
                        >
                          {translation(
                            "contact.txtCreateGroup",
                            "Create Group",
                          )}{" "}
                          ({selectedGroupContacts.length})
                        </Button>
                        <ActionIcon
                          variant="subtle"
                          color="white"
                          size="sm"
                          onClick={() => {
                            setIsCreatingGroup(false);
                            setSelectedGroupContacts([]);
                          }}
                        >
                          <IconX size={16} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  )}

                  {isCreatingGroup && selectedGroupContacts.length > 0 && (
                    <div className="selected-members flex flex-wrap gap-1 p-2 max-h-24 overflow-y-auto">
                      {selectedGroupContacts.map((c) => (
                        <Pill
                          key={c.id}
                          withRemoveButton
                          onRemove={() =>
                            setSelectedGroupContacts((prev) =>
                              prev.filter((item) => item.id !== c.id),
                            )
                          }
                        >
                          {c.name}
                        </Pill>
                      ))}
                    </div>
                  )}

                  <TextInput
                    radius="md"
                    size="sm"
                    classNames={searchClassNames}
                    leftSection={<IconSearch size={16} />}
                    placeholder={translation(
                      "contact.placeholderSearchContact",
                      "Search contacts",
                    )}
                    value={search}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setSearch(e.target.value)
                    }
                  />
                </Stack>

                <div className="chat-list">
                  {loading ? (
                    <Text className="chat-empty">
                      {translation(
                        "contact.txtLoadingContacts",
                        "Loading contacts...",
                      )}
                    </Text>
                  ) : filteredContacts.length > 0 ? (
                    filteredContacts.map((contact) => (
                      <Group
                        key={contact.id}
                        justify="space-between"
                        wrap="nowrap"
                        className="chat-card"
                        style={{
                          cursor: isBusy(contact.id) ? "wait" : "pointer",
                          opacity: isBusy(contact.id) ? 0.6 : 1,
                        }}
                        onClick={() => handleContactClick(contact)}
                      >
                        <Group gap="md" wrap="nowrap">
                          {isCreatingGroup && (
                            <Checkbox
                              checked={selectedGroupContacts.some(
                                (c) => c.id === contact.id,
                              )}
                              onChange={() => {}}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedGroupContacts((prev) =>
                                  prev.some((c) => c.id === contact.id)
                                    ? prev.filter((c) => c.id !== contact.id)
                                    : [...prev, contact],
                                );
                              }}
                            />
                          )}

                          <Avatar
                            src={
                              contact.profile_picture &&
                              contact.profile_picture !== "NA"
                                ? contact.profile_picture
                                : null
                            }
                            radius="md"
                            size={44}
                          >
                            {contact.name ? getInitials(contact.name) : "U"}
                          </Avatar>

                          <div>
                            <Text fw={700} size="sm">
                              {contact.name}
                            </Text>
                            <Text size="xs" className="chat-card-sub">
                              {contact.username ? `@${contact.username}` : ""}
                            </Text>
                          </div>
                        </Group>

                        {!isCreatingGroup && (
                          <>
                            <Group gap="xs" visibleFrom="sm" wrap="nowrap">
                              <Tooltip
                                label={translation(
                                  "contact.tooltipEditContact",
                                  "Edit Contact",
                                )}
                                withArrow
                              >
                                <ActionIcon
                                  variant="subtle"
                                  color="white"
                                  size="md"
                                  radius="md"
                                  loading={isLoading(contact.id, "edit")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditContact(contact);
                                  }}
                                >
                                  <IconEdit size={18} />
                                </ActionIcon>
                              </Tooltip>

                              <Tooltip
                                label={translation(
                                  "contact.tooltipDeleteContact",
                                  "Delete Contact",
                                )}
                                withArrow
                              >
                                <ActionIcon
                                  variant="subtle"
                                  color="red.3"
                                  size="md"
                                  radius="md"
                                  loading={isLoading(contact.id, "delete")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteContact(contact);
                                  }}
                                >
                                  <IconTrash size={18} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>

                            <Menu
                              shadow="md"
                              width={160}
                              position="bottom-end"
                              withinPortal
                            >
                              <Menu.Target>
                                <ActionIcon
                                  variant="subtle"
                                  color="white"
                                  size="md"
                                  radius="md"
                                  hiddenFrom="sm"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <IconDotsVertical size={18} />
                                </ActionIcon>
                              </Menu.Target>
                              <Menu.Dropdown
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Menu.Item
                                  leftSection={<IconEdit size={16} />}
                                  onClick={() => handleEditContact(contact)}
                                >
                                  {translation("contact.txtEdit", "Edit")}
                                </Menu.Item>
                                <Menu.Item
                                  color="red"
                                  leftSection={<IconTrash size={16} />}
                                  onClick={() => handleDeleteContact(contact)}
                                >
                                  {translation("contact.txtDelete", "Delete")}
                                </Menu.Item>
                              </Menu.Dropdown>
                            </Menu>
                          </>
                        )}
                      </Group>
                    ))
                  ) : (
                    <Text className="chat-empty">
                      {translation(
                        "contact.txtNoContactsFound",
                        "No contacts found",
                      )}
                    </Text>
                  )}
                </div>
              </>
            )}

            {activeTab === "groups" && (
              <>
                <TextInput
                  radius="md"
                  size="sm"
                  classNames={searchClassNames}
                  leftSection={<IconSearch size={16} />}
                  placeholder={translation(
                    "contact.placeholderSearchGroup",
                    "Search groups",
                  )}
                  value={search}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setSearch(e.target.value)
                  }
                />

                {pendingInvite?.resource_information && (
                  <Paper p="xs" radius="md" className="invite-card">
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap="sm" wrap="nowrap">
                        <Avatar color="indigo" radius="md" size={38}>
                          <IconMailCheck size={20} />
                        </Avatar>
                        <div>
                          <Group gap={6} align="center">
                            <Text size="sm" fw={700} c="white">
                              {pendingInvite.resource_information.name ||
                                (pendingInvite.resource_information as any)
                                  .group_name}
                            </Text>
                            <Badge size="xs" variant="light" color="indigo">
                              {translation("contact.txtInviteBadge", "Invite")}
                            </Badge>
                          </Group>
                          <Text size="xs" c="var(--app-text-secondary)">
                            {translation(
                              "contact.txtInvitedToJoin",
                              "You were invited to join this group",
                            )}
                          </Text>
                        </div>
                      </Group>

                      <Group gap={6} wrap="nowrap">
                        <Tooltip
                          label={translation(
                            "contact.tooltipAcceptInvite",
                            "Accept Invite",
                          )}
                          withArrow
                        >
                          <ActionIcon
                            variant="filled"
                            color="green"
                            radius="xl"
                            size="md"
                            loading={inviteActionLoading}
                            onClick={() => handleInviteAction(true)}
                          >
                            <IconCheck size={16} />
                          </ActionIcon>
                        </Tooltip>

                        <Tooltip
                          label={translation(
                            "contact.tooltipDeclineInvite",
                            "Decline Invite",
                          )}
                          withArrow
                        >
                          <ActionIcon
                            variant="light"
                            color="red"
                            radius="xl"
                            size="md"
                            loading={inviteActionLoading}
                            onClick={() => handleInviteAction(false)}
                          >
                            <IconX size={16} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Group>
                  </Paper>
                )}

                <div className="chat-list">
                  {groupsLoading ? (
                    <Text className="chat-empty">
                      {translation(
                        "contact.txtLoadingGroups",
                        "Loading groups...",
                      )}
                    </Text>
                  ) : filteredGroups.length > 0 ? (
                    filteredGroups.map((group) => {
                      const isCreator = group.created_by === currentUsername;
                      const isAdmin =
                        Array.isArray(group.admins) &&
                        group.admins.includes(currentUsername);

                      return (
                        <Group
                          key={group._id}
                          justify="space-between"
                          wrap="nowrap"
                          className="chat-card"
                          style={{
                            cursor: isBusy(group._id) ? "wait" : "pointer",
                            opacity: isBusy(group._id) ? 0.6 : 1,
                          }}
                          onClick={() => {
                            setType("groups");
                            navigate(`/chats/${encodeURIComponent(group._id)}`);
                          }}
                        >
                          <Group gap="md" wrap="nowrap">
                            <Avatar
                              src={group.profile_url || null}
                              radius="md"
                              size={44}
                            >
                              {getInitials(group.group_name)}
                            </Avatar>

                            <div>
                              <Text fw={700} size="sm">
                                {group.group_name}
                              </Text>
                              <Text size="xs" className="chat-card-sub">
                                {group.member_count}{" "}
                                {group.member_count === 1
                                  ? translation("contact.txtMember", "member")
                                  : translation(
                                      "contact.txtMembers",
                                      "members",
                                    )}
                              </Text>
                            </div>
                          </Group>

                          <Group gap="xs" visibleFrom="sm" wrap="nowrap">
                            {isAdmin && (
                              <Tooltip
                                label={translation(
                                  "contact.tooltipEditGroup",
                                  "Edit Group",
                                )}
                                withArrow
                              >
                                <ActionIcon
                                  variant="subtle"
                                  color="white"
                                  size="md"
                                  radius="md"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedGroup(group);
                                    setGroupModalOpened(true);
                                  }}
                                >
                                  <IconEdit size={18} />
                                </ActionIcon>
                              </Tooltip>
                            )}

                            {isCreator && (
                              <Tooltip
                                label={translation(
                                  "contact.tooltipDeleteGroup",
                                  "Delete Group",
                                )}
                                withArrow
                              >
                                <ActionIcon
                                  variant="subtle"
                                  color="red.3"
                                  size="md"
                                  radius="md"
                                  loading={isLoading(group._id, "delete")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteGroup(group);
                                  }}
                                >
                                  <IconTrash size={18} />
                                </ActionIcon>
                              </Tooltip>
                            )}

                            {isAdmin && (
                              <Tooltip
                                label={translation(
                                  "contact.tooltipInviteLink",
                                  "Invite Link",
                                )}
                                withArrow
                              >
                                <ActionIcon
                                  variant="subtle"
                                  color="blue.3"
                                  size="md"
                                  radius="md"
                                  loading={isLoading(group._id, "invite")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleShareGroup(group);
                                  }}
                                >
                                  <IconLink size={18} />
                                </ActionIcon>
                              </Tooltip>
                            )}

                            <Tooltip
                              label={translation(
                                "contact.tooltipLeaveGroup",
                                "Leave Group",
                              )}
                              withArrow
                            >
                              <ActionIcon
                                variant="subtle"
                                color="orange.3"
                                size="md"
                                radius="md"
                                loading={isLoading(group._id, "leave")}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLeaveGroup(group);
                                }}
                              >
                                <IconDoorExit size={18} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>

                          <Menu
                            shadow="md"
                            width={170}
                            position="bottom-end"
                            withinPortal
                          >
                            <Menu.Target>
                              <ActionIcon
                                variant="subtle"
                                color="white"
                                size="md"
                                radius="md"
                                hiddenFrom="sm"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <IconDotsVertical size={18} />
                              </ActionIcon>
                            </Menu.Target>

                            <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
                              {isAdmin && (
                                <Menu.Item
                                  leftSection={<IconEdit size={16} />}
                                  onClick={() => {
                                    setSelectedGroup(group);
                                    setGroupModalOpened(true);
                                  }}
                                >
                                  {translation(
                                    "contact.txtEditGroup",
                                    "Edit Group",
                                  )}
                                </Menu.Item>
                              )}

                              <Menu.Item
                                leftSection={<IconLink size={16} />}
                                onClick={() => handleShareGroup(group)}
                              >
                                {translation(
                                  "contact.txtInviteLink",
                                  "Invite Link",
                                )}
                              </Menu.Item>

                              <Menu.Item
                                color="orange"
                                leftSection={<IconDoorExit size={16} />}
                                onClick={() => handleLeaveGroup(group)}
                              >
                                {translation(
                                  "contact.txtLeaveGroup",
                                  "Leave Group",
                                )}
                              </Menu.Item>

                              {isCreator && (
                                <Menu.Item
                                  color="red"
                                  leftSection={<IconTrash size={16} />}
                                  onClick={() => handleDeleteGroup(group)}
                                >
                                  {translation(
                                    "contact.txtDeleteGroup",
                                    "Delete Group",
                                  )}
                                </Menu.Item>
                              )}
                            </Menu.Dropdown>
                          </Menu>
                        </Group>
                      );
                    })
                  ) : (
                    <Text className="chat-empty">
                      {translation(
                        "contact.txtNoGroupsFound",
                        "No groups found",
                      )}
                    </Text>
                  )}
                </div>
              </>
            )}
          </Stack>
        </div>

        <div
          className={`w-full md:w-5/12 flex flex-col justify-center items-center ${isDetailActive ? "block" : "hidden md:flex"}`}
        >
          <Outlet />
        </div>
      </div>

      <ContactModal
        opened={opened}
        onClose={() => setOpened(false)}
        contact={selectedContact}
        loading={savingContact}
        onSave={handleSaveContact}
      />

      <CreateGroupModal
        opened={groupModalOpened}
        onClose={() => {
          setGroupModalOpened(false);
          setSelectedGroup(null);
        }}
        selectedContacts={selectedGroup ? contacts : selectedGroupContacts}
        initialGroup={selectedGroup}
        onSaveGroup={handleSaveGroupPayload}
        onGroupUpdated={fetchGroups}
        loading={creatingGroupLoading}
      />
    </div>
  );
};

export default Contact;
