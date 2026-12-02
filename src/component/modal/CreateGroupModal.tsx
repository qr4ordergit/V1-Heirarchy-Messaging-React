import { useState, useEffect } from "react";
import type { ChangeEvent } from "react";
import {
  ActionIcon,
  Avatar,
  Button,
  Checkbox,
  FileInput,
  Group,
  Loader,
  Modal,
  MultiSelect,
  Pill,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import {
  IconPlus,
  IconTag,
  IconUpload,
  IconUserPlus,
  IconUserShield,
  IconX,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import type { Contact, GroupItem } from "../../pages/contact/Contact";
import {
  manageGroupMembers,
  manageGroupAdmins,
  transferGroupOwnership,
  getGroupTagsApi,
  createGroupTagApi,
  deleteGroupTagApi,
} from "../../api/createGroupModalApi";
import { useTranslation } from "../../store/language/language.store";
import { useAuthStore } from "../../store/auth/auth.store";
import "../../pages/contact/contact.css";

interface CreateGroupModalProps {
  opened: boolean;
  onClose: () => void;
  selectedContacts: Contact[];
  initialGroup?: GroupItem | null;
  onSaveGroup: (payload: Record<string, any>, isEdit: boolean) => Promise<void>;
  onGroupUpdated?: () => void;
  loading?: boolean;
}

const glassModal = {
  content: "glass-modal",
  header: "glass-modal-header",
  title: "glass-modal-title",
  close: "glass-modal-close",
};

// Select / MultiSelect dropdowns render in a portal, so they get their own classes
const glassSelect = { dropdown: "glass-dropdown", option: "glass-option" };

const toast = (message: string, color: string) =>
  notifications.show({ title: "", message, color });

const getUserId = (c: Contact) =>
  c.username || (c.id.includes("#") ? c.id.split("#")[1] : c.id);

const CreateGroupModal = ({
  opened,
  onClose,
  selectedContacts,
  initialGroup = null,
  onSaveGroup,
  onGroupUpdated,
  loading = false,
}: CreateGroupModalProps) => {
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [members, setMembers] = useState<Contact[]>([]);
  const [admins, setAdmins] = useState<string[]>([]);
  const [owner, setOwner] = useState<string>("");
  const [groupImage, setGroupImage] = useState<File | null>(null);
  const [onlyAdminsCanMessage, setOnlyAdminsCanMessage] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [groupTags, setGroupTags] = useState<string[]>([]);
  const [loadingTags, setLoadingTags] = useState(false);
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [tagActionLoading, setTagActionLoading] = useState(false);
  const [deletingTag, setDeletingTag] = useState<string | null>(null);

  const { userDetails, target_user } = useAuthStore((state) => state);
  const { translation } = useTranslation();
  const youLabel = translation("contact.txtYou", "You");

  useEffect(() => {
    if (!opened) return;

    if (initialGroup) {
      setGroupName(initialGroup.group_name || "");
      setDescription(initialGroup.group_description || "");
      setOnlyAdminsCanMessage(initialGroup.only_admins_can_message || false);
      setAdmins(initialGroup.admins || []);
      setOwner(initialGroup.created_by || "");
      setGroupImage(null);

      const mappedMembers = (initialGroup.members || []).map((mId) => {
        const found = selectedContacts.find((c) => getUserId(c) === mId);
        return (
          found || {
            id: mId,
            username: mId,
            name: mId,
            phone: "",
            email: "",
            color: "indigo",
          }
        );
      });
      setMembers(mappedMembers);

      setLoadingTags(true);
      getGroupTagsApi(initialGroup._id)
        .then((tags) => setGroupTags(tags))
        .finally(() => setLoadingTags(false));
    } else {
      setMembers(selectedContacts);
      setGroupName("");
      setDescription("");
      setGroupImage(null);
      setOnlyAdminsCanMessage(false);
      setAdmins([]);
      setOwner("");
      setGroupTags([]);
    }

    setIsAddingTag(false);
    setNewTagName("");
  }, [opened, initialGroup, selectedContacts]);

  const currentUserIds = [
    typeof target_user === "string" ? target_user : "",
    (userDetails as any)?.username,
  ].filter(Boolean) as string[];

  const isCurrentUser = (userId?: string) =>
    Boolean(userId) && currentUserIds.includes(userId as string);

  const getDisplayName = (m: Contact) =>
    isCurrentUser(getUserId(m)) ? youLabel : m.name;

  const handleRemoveMember = async (memberId: string) => {
    const memberToRemove = members.find((m) => m.id === memberId);
    if (!memberToRemove) return;

    const removedUserId = getUserId(memberToRemove);

    if (initialGroup) {
      setActionLoading(true);
      const ok = await manageGroupMembers(
        initialGroup._id,
        [removedUserId],
        "remove-members",
      );
      setActionLoading(false);
      if (!ok) return;
      onGroupUpdated?.();
    }

    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    setAdmins((prev) => prev.filter((a) => a !== removedUserId));
  };

  const handleAddNewMembers = async (selectedUserIds: string[]) => {
    const newlyAdded = selectedContacts.filter(
      (c) =>
        selectedUserIds.includes(getUserId(c)) &&
        !members.some((m) => getUserId(m) === getUserId(c)),
    );

    if (newlyAdded.length === 0) return;

    if (initialGroup) {
      setActionLoading(true);
      const ok = await manageGroupMembers(
        initialGroup._id,
        newlyAdded.map(getUserId),
        "add-members",
      );
      setActionLoading(false);
      if (!ok) return;
      onGroupUpdated?.();
    }

    setMembers((prev) => [...prev, ...newlyAdded]);
  };

  const handleAdminChange = async (newAdmins: string[]) => {
    if (!initialGroup) {
      setAdmins(newAdmins);
      return;
    }

    const added = newAdmins.filter((a) => !admins.includes(a));
    const removed = admins.filter((a) => !newAdmins.includes(a));
    const operation = added.length > 0 ? "add-members" : "remove-members";
    const targets = added.length > 0 ? added : removed;

    if (targets.length === 0) return;

    setActionLoading(true);
    const ok = await manageGroupAdmins(initialGroup._id, targets, operation);
    setActionLoading(false);

    if (ok) {
      setAdmins(newAdmins);
      onGroupUpdated?.();
    }
  };

  const handleOwnershipTransfer = async (newOwnerId: string) => {
    if (!initialGroup || !newOwnerId || newOwnerId === owner) return;

    setActionLoading(true);
    const ok = await transferGroupOwnership(initialGroup._id, newOwnerId);
    setActionLoading(false);

    if (ok) {
      setOwner(newOwnerId);
      onGroupUpdated?.();
    }
  };

  const closeTagForm = () => {
    setIsAddingTag(false);
    setNewTagName("");
  };

  const handleAddTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) {
      toast(
        translation(
          "contact.notificationEnterTagName",
          "Please enter a tag name.",
        ),
        "red",
      );
      return;
    }

    if (groupTags.includes(trimmed)) {
      toast(
        translation(
          "contact.notificationTagAlreadyExists",
          "This tag is already added.",
        ),
        "yellow",
      );
      return;
    }

    if (!initialGroup) return;

    setTagActionLoading(true);
    const ok = await createGroupTagApi(initialGroup._id, trimmed);
    setTagActionLoading(false);

    if (ok) {
      setGroupTags((prev) => [...prev, trimmed]);
      closeTagForm();
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!initialGroup) return;

    setDeletingTag(tagToRemove);
    const ok = await deleteGroupTagApi(initialGroup._id, tagToRemove);
    setDeletingTag(null);

    if (ok) {
      setGroupTags((prev) => prev.filter((t) => t !== tagToRemove));
    }
  };

  const hasFormFieldsChanged = () => {
    if (!initialGroup) return true;
    return (
      groupName.trim() !== (initialGroup.group_name || "").trim() ||
      description.trim() !== (initialGroup.group_description || "").trim() ||
      onlyAdminsCanMessage !==
        (initialGroup.only_admins_can_message || false) ||
      Boolean(groupImage)
    );
  };

  const handleSubmit = async () => {
    if (initialGroup) {
      const payload: Record<string, any> = {};

      if (groupName.trim() !== (initialGroup.group_name || "").trim()) {
        if (!groupName.trim()) {
          toast(
            translation(
              "contact.notificationGroupNameNotEmpty",
              "Group name cannot be empty.",
            ),
            "red",
          );
          return;
        }
        payload.group_name = groupName.trim();
      }

      if (
        description.trim() !== (initialGroup.group_description || "").trim()
      ) {
        payload.description = description.trim();
      }

      if (
        onlyAdminsCanMessage !== (initialGroup.only_admins_can_message || false)
      ) {
        payload.only_admins_can_message = onlyAdminsCanMessage;
      }

      if (groupImage) {
        payload.group_image = groupImage.name;
        payload.group_image_file = groupImage;
      }

      if (Object.keys(payload).length === 0) {
        onClose();
        return;
      }

      await onSaveGroup(payload, true);
      return;
    }

    if (!groupName.trim()) {
      toast(
        translation(
          "contact.notificationEnterGroupName",
          "Please enter a group name.",
        ),
        "red",
      );
      return;
    }

    if (members.length === 0) {
      toast(
        translation(
          "contact.notificationAtleastOneMember",
          "At least one member is required.",
        ),
        "red",
      );
      return;
    }

    await onSaveGroup(
      {
        group_name: groupName.trim(),
        description: description.trim(),
        admin: admins,
        members: members.map(getUserId),
        group_image: groupImage ? groupImage.name : "",
        group_image_file: groupImage,
        only_admins_can_message: onlyAdminsCanMessage,
      },
      false,
    );
  };

  const adminOptions = members.map((m) => ({
    value: getUserId(m),
    label: isCurrentUser(getUserId(m))
      ? youLabel
      : `${m.name} (${getUserId(m)})`,
  }));

  const transferOptions = admins.map((adminId) => {
    const memberObj = members.find((m) => getUserId(m) === adminId);
    return {
      value: adminId,
      label: isCurrentUser(adminId)
        ? youLabel
        : memberObj
          ? `${memberObj.name} (${adminId})`
          : adminId,
    };
  });

  const availableToAdd = selectedContacts
    .filter((c) => !members.some((m) => getUserId(m) === getUserId(c)))
    .map((c) => ({
      value: getUserId(c),
      label: `${c.name} (${getUserId(c)})`,
    }));

  const isBusy = loading || actionLoading;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      classNames={glassModal}
      centered
      radius="lg"
      size="md"
      styles={{
        inner: { paddingTop: 10, paddingBottom: 20 },
        content: {
          maxHeight: "80vh",
          display: "flex",
          flexDirection: "column",
        },
        header: { paddingBottom: 8 },
        body: {
          display: "flex",
          flexDirection: "column",
          flex: 1,
          overflow: "hidden",
          padding: "12px 16px 16px 16px",
        },
      }}
      title={
        <Text fw={700} size="lg">
          {initialGroup
            ? translation("contact.modalHeaderEditGroup", "Edit Group")
            : translation("contact.txtCreateNewGroup", "Create New Group")}
        </Text>
      }
    >
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto pr-1">
          <Stack gap="xs">
            <TextInput
              label={translation("contact.labelGroupName", "Group Name")}
              placeholder={translation(
                "contact.placeholderGroupName",
                "Enter group name",
              )}
              required
              size="sm"
              value={groupName}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setGroupName(e.target.value)
              }
            />

            <Textarea
              label={translation(
                "contact.labelGroupDescription",
                "Group Description",
              )}
              placeholder={translation(
                "contact.placeholderGroupDescription",
                "Enter group description",
              )}
              rows={2}
              size="sm"
              value={description}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                setDescription(e.target.value)
              }
            />

            <FileInput
              label={translation("contact.labelGroupImage", "Group Image")}
              placeholder={initialGroup?.group_image || "Upload picture"}
              size="sm"
              leftSection={<IconUpload size={16} />}
              accept="image/png,image/jpeg,image/jpg"
              value={groupImage}
              onChange={setGroupImage}
            />

            <div>
              <Text size="xs" fw={500} mb={2} className="glass-sub">
                {translation("contact.txtGroupMembers", "Group Members")} (
                {members.length})
              </Text>
              <div className="glass-box flex flex-wrap gap-1.5 p-2 max-h-24 overflow-y-auto">
                {members.length > 0 ? (
                  members.map((member) => (
                    <Pill
                      key={member.id}
                      withRemoveButton
                      onRemove={() => handleRemoveMember(member.id)}
                      size="sm"
                      disabled={isBusy}
                    >
                      <Group gap={4} wrap="nowrap">
                        <Avatar color={member.color} radius="xl" size={16}>
                          {getDisplayName(member)[0]}
                        </Avatar>
                        <Text size="xs" fw={500}>
                          {getDisplayName(member)}
                        </Text>
                      </Group>
                    </Pill>
                  ))
                ) : (
                  <Text size="xs" className="glass-sub">
                    {translation(
                      "contact.txtNoMembersSelected",
                      "No members selected",
                    )}
                  </Text>
                )}
              </div>
            </div>

            {availableToAdd.length > 0 && (
              <MultiSelect
                label={translation(
                  "contact.labelAddNewMember",
                  "Add New Member",
                )}
                placeholder={translation(
                  "contact.placeholderSelectContactToAdd",
                  "Select contacts to add...",
                )}
                size="sm"
                data={availableToAdd}
                value={[]}
                onChange={handleAddNewMembers}
                disabled={isBusy}
                leftSection={<IconUserPlus size={16} />}
                classNames={glassSelect}
                comboboxProps={{ withinPortal: true }}
              />
            )}

            <MultiSelect
              label={translation("contact.labelGroupAdmins", "Group Admins")}
              placeholder={translation(
                "contact.placeholderSelectAdminToAdd",
                "Select admin(s)",
              )}
              size="sm"
              data={adminOptions}
              value={admins}
              onChange={handleAdminChange}
              disabled={isBusy}
              classNames={glassSelect}
              comboboxProps={{ withinPortal: true }}
            />

            {initialGroup && transferOptions.length > 0 && (
              <Select
                label={translation(
                  "contact.labelTransferOwnership",
                  "Transfer Ownership",
                )}
                placeholder={translation(
                  "contact.placeholderSelectNewOwner",
                  "Select new owner",
                )}
                size="sm"
                data={transferOptions}
                value={owner}
                onChange={(val) => val && handleOwnershipTransfer(val)}
                disabled={isBusy}
                leftSection={<IconUserShield size={16} />}
                classNames={glassSelect}
                comboboxProps={{ withinPortal: true }}
              />
            )}

            {initialGroup && (
              <div>
                <Group justify="space-between" align="center" mb={4}>
                  <Group gap={4}>
                    <IconTag size={15} />
                    <Text size="xs" fw={500} className="glass-sub">
                      {translation("contact.txtGroupTags", "Group Tags")} (
                      {groupTags.length})
                    </Text>
                  </Group>

                  {!isAddingTag && (
                    <Tooltip
                      label={translation("contact.tooltipAddTag", "Add Tag")}
                      withArrow
                      position="left"
                    >
                      <ActionIcon
                        size="xs"
                        variant="light"
                        color="white"
                        onClick={() => setIsAddingTag(true)}
                      >
                        <IconPlus size={13} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>

                {isAddingTag && (
                  <div className="glass-box flex items-center gap-1.5 p-1.5 mb-2">
                    <TextInput
                      placeholder={translation(
                        "contact.placeholderEnterTagName",
                        "Enter tag name...",
                      )}
                      size="xs"
                      className="flex-1"
                      autoFocus
                      value={newTagName}
                      disabled={tagActionLoading}
                      onChange={(e) => setNewTagName(e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        } else if (e.key === "Escape") {
                          closeTagForm();
                        }
                      }}
                    />
                    <Button
                      size="xs"
                      color="indigo"
                      loading={tagActionLoading}
                      onClick={handleAddTag}
                    >
                      {translation("contact.btnSave", "Save")}
                    </Button>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="white"
                      onClick={closeTagForm}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </div>
                )}

                <div className="glass-box flex flex-wrap gap-1.5 p-2 min-h-10.5 max-h-24 overflow-y-auto">
                  {loadingTags ? (
                    <Group gap={6} align="center" px="xs" py={2}>
                      <Loader size="xs" color="white" />
                      <Text size="xs" className="glass-sub">
                        {translation(
                          "contact.txtLoadingTags",
                          "Loading tags...",
                        )}
                      </Text>
                    </Group>
                  ) : groupTags.length > 0 ? (
                    groupTags.map((tag) => (
                      <Pill
                        key={tag}
                        withRemoveButton
                        onRemove={() => handleRemoveTag(tag)}
                        size="sm"
                        disabled={deletingTag === tag || isBusy}
                      >
                        <Group gap={4} wrap="nowrap">
                          <IconTag size={12} />
                          <Text size="xs" fw={500}>
                            {tag}
                          </Text>
                        </Group>
                      </Pill>
                    ))
                  ) : (
                    <Text size="xs" px="xs" py={2} className="glass-sub">
                      {translation(
                        "contact.txtNoTagsAssigned",
                        "No tags assigned to this group",
                      )}
                    </Text>
                  )}
                </div>
              </div>
            )}

            <Checkbox
              label={translation(
                "contact.checkboxAdminCanMsg",
                "Allow admins to send messages",
              )}
              size="xs"
              checked={onlyAdminsCanMessage}
              onChange={(e) => setOnlyAdminsCanMessage(e.currentTarget.checked)}
            />
          </Stack>
        </div>

        <div className="glass-footer pt-3 mt-2">
          <Button
            fullWidth
            color="indigo"
            size="sm"
            loading={isBusy}
            onClick={handleSubmit}
          >
            {initialGroup
              ? hasFormFieldsChanged()
                ? translation("contact.btnUpdateGroup", "Update Group")
                : translation("contact.btnDone", "Done")
              : translation("contact.btnCreateGroup", "Create Group")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default CreateGroupModal;
