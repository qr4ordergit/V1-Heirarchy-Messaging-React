import {
  ActionIcon,
  Avatar,
  Flex,
  Menu,
  RollingNumber,
  ScrollArea,
  Tooltip,
} from "@mantine/core";
import {
  IconChevronLeft,
  IconClockHour10,
  IconDotsVertical,
  IconEdit,
  IconMessageDots,
  IconPhotoShield,
  IconProgressDown,
  IconRefresh,
  IconSearch,
  IconStar,
  IconTextRecognition,
  IconX,
} from "@tabler/icons-react";
import { useNavigate, useParams } from "react-router";
import { useGroupListStore } from "../../../store/groups/group.list.store";
import { useTriggerStore } from "../../../store/trigger/trigger.store";
import { OPENERS, TRIGGERS } from "../../../utils/constant";
import { useTagStore } from "../../../store/tags/tags.store";
import { useTranslation } from "../../../store/language/language.store";
import { useOpenerStore } from "../../../store/openers/opener.store";
import { useEffect, useMemo } from "react";
import { useAuthStore } from "../../../store/auth/auth.store";
import { Notification } from "../../../utils/notification";
import { getApiErrorMessage } from "../../../api/getApiErrorMessage";
import { api } from "../../../api/axios";
import { ENDPOINTS } from "../../../api/endpoints";
import {
  useChatStore,
  type CURRENT_CHAT,
} from "../../../store/chats/chats.store";
import { useDMListStore } from "../../../store/dm/dm.list.store";

interface ENCRYPTION_PAYLOAD {
  chat_id: string;
  media_encryption: boolean;
  type?: string;
}

function Navbar() {
  const { groups } = useGroupListStore((state) => state);
  const { dms } = useDMListStore((state) => state);
  const { setTrigger, trigger, resetTrigger } = useTriggerStore(
    (state) => state,
  );
  const { insertOpener } = useOpenerStore((state) => state);
  const { tagsWithCategories } = useTagStore((state) => state);
  const { translation } = useTranslation();
  const { userDetails, target_user } = useAuthStore((state) => state);
  const { modifyCurrentChat, current_chat, insertCurrentChat, message_stats } =
    useChatStore((state) => state);

  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const own_user_id = target_user ? target_user : userDetails?.username;
  const isGroup = chatId?.includes("group");

  const isAdmin = useMemo(
    () =>
      own_user_id
        ? groups
            .find((grp) => grp._id === chatId)
            ?.admins?.includes(own_user_id)
        : false,
    [chatId, groups],
  );

  const conditionalRenderer = {
    allowDisappear() {
      let allow = true;
      if (isGroup && !isAdmin) {
        allow = false;
      }

      return allow;
    },
    allowMediaEncryption() {
      let allow = true;
      if (isGroup && !isAdmin) {
        allow = false;
      }

      return allow;
    },
    allowExport() {
      let allow = true;
      if (isGroup && !isAdmin) {
        allow = false;
      }

      return allow;
    },
    allowEdit() {
      let allow = false;
      if (isGroup && isAdmin) {
        allow = true;
      }

      return allow;
    },
  };

  const onRefresh = () => {
    setTrigger({
      toTrigger: TRIGGERS.refreshChat,
    });
  };

  const onSearchByText = () => {
    setTrigger({
      toTrigger: TRIGGERS.searchByText,
    });
  };

  const onExportChat = () => {
    setTrigger({
      toTrigger: TRIGGERS.exportChatModal,
    });
  };

  const onDisappear = () => {
    setTrigger({
      toTrigger: TRIGGERS.disappearChatModal,
    });
  };

  const onSearchByTag = (tag = "") => {
    if (trigger.length > 0) {
      console.log("a");
      resetTrigger();
    }
    setTimeout(() => {
      setTrigger({
        toTrigger: TRIGGERS.searchByTag,
        payload: {
          tag: tag,
        },
      });
    }, 0);
  };

  const onNavigate = () => {
    navigate("/chats");
  };

  const onSchedule = () => {
    insertOpener({
      opener: OPENERS.schedulerList,
    });
  };

  const onEdit = () => {
    insertOpener<CURRENT_CHAT>({
      opener: OPENERS.groupInfoModal,
      payload: current_chat,
    });
  };

  const handleEncryptionCheck = async (e: boolean) => {
    if (!chatId) return;

    modifyCurrentChat({
      key: "media_encryption",
      value: e,
    });

    const payload: ENCRYPTION_PAYLOAD = {
      chat_id: chatId,
      media_encryption: e,
    };

    if (chatId?.includes("group")) {
      payload["type"] = "GROUP";
    } else {
      payload["type"] = "DM";
    }

    try {
      const params = {
        target_user: target_user ? target_user : undefined,
      };

      await api.put(ENDPOINTS.CHAT_HANDLER.PUT, payload, {
        params,
      });
    } catch (error) {
      modifyCurrentChat({
        key: "media_encryption",
        value: !e,
      });
      Notification.error(getApiErrorMessage(error));
    }
  };

  const initialActions = () => {
    const isCurrentChatExist = Object.keys(current_chat).length > 0;

    if (isCurrentChatExist) return;
    if (!chatId) return;

    if (chatId?.includes("group")) {
      const chat = groups.find((grp) => grp._id === decodeURIComponent(chatId));

      if (!chat && !isCurrentChatExist) return;

      insertCurrentChat({
        ...chat,
        display_name: chat?.group_name,
      });
    } else {
      const chat = dms.find((dm) => dm._id === decodeURIComponent(chatId));
      if (!chat && !isCurrentChatExist) return;

      insertCurrentChat({ ...chat });
    }
  };

  useEffect(() => {
    initialActions();
  }, [dms.length, groups.length]);

  return (
    <div className="rounded-lg p-2 shadow z-10 bg-(--app-surface-glass) border border-(--app-border-light)">
      <div className="flex gap-3 items-center">
        <div className="lg:hidden block">
          <ActionIcon
            variant="light"
            radius="xl"
            size={36}
            onClick={onNavigate}
          >
            <IconChevronLeft />
          </ActionIcon>
        </div>
        <Flex
          gap={6}
          bg={"var(--app-surface-dark)"}
          py={6}
          px={10}
          align={"center"}
          className="rounded-lg text-white max-w-1/2"
        >
          {current_chat?.profile_url ? (
            <Avatar src={current_chat?.profile_url} />
          ) : (
            <Avatar
              radius="xl"
              name={current_chat?.display_name}
              bg="var(--app-surface-light)"
              color="white"
            />
          )}

          <div className="min-w-0">
            <div className="font-medium truncate mr-auto text-sm">
              {current_chat?.display_name}
            </div>

            {isGroup && current_chat?.group_description && (
              <div className="truncate text-gray-400 text-xs">
                {current_chat.group_description}
              </div>
            )}
          </div>
        </Flex>
        <Tooltip label="Unread messages count" className="ms-auto">
          <div className="cursor-default">
            <RollingNumber value={message_stats.unread} />/
            <RollingNumber value={message_stats.total} />
          </div>
        </Tooltip>
        <div>
          <Menu width={200} position="bottom-end">
            <Menu.Target>
              <ActionIcon
                variant="filled"
                color="var(--app-surface-dark)"
                radius="xl"
                size={40}
              >
                <IconSearch />
              </ActionIcon>
            </Menu.Target>

            <Menu.Dropdown>
              <Menu.Item
                onClick={onSearchByText}
                leftSection={<IconTextRecognition size={14} />}
              >
                {translation("chat_history.NAV-find-byText", "By Text")}
              </Menu.Item>

              <Menu.Sub openDelay={120} closeDelay={150}>
                <Menu.Sub.Target>
                  <Menu.Sub.Item leftSection={<IconStar size={14} />}>
                    {translation("chat_history.NAV-find-byTags", "By Tags")}
                  </Menu.Sub.Item>
                </Menu.Sub.Target>

                <Menu.Sub.Dropdown>
                  {tagsWithCategories.group?.length ? (
                    <>
                      <Menu.Label>
                        {translation(
                          "chat_history.NAV-find-Label1",
                          "Select group tag",
                        )}
                      </Menu.Label>
                      <ScrollArea
                        h={Math.min(tagsWithCategories.group?.length * 36, 250)}
                        scrollbarSize={6}
                      >
                        {tagsWithCategories.group?.map((tag, i) => (
                          <Menu.Item onClick={() => onSearchByTag(tag)} key={i}>
                            {tag}
                          </Menu.Item>
                        ))}
                      </ScrollArea>
                    </>
                  ) : (
                    ""
                  )}
                  {tagsWithCategories.user?.length ? (
                    <>
                      <Menu.Label>
                        {translation(
                          "chat_history.NAV-find-Label2",
                          "Select your tag",
                        )}
                      </Menu.Label>
                      <ScrollArea
                        h={Math.min(tagsWithCategories.user?.length * 36, 250)}
                        scrollbarSize={6}
                      >
                        {tagsWithCategories.user?.map((tag, i) => (
                          <Menu.Item onClick={() => onSearchByTag(tag)} key={i}>
                            {tag}
                          </Menu.Item>
                        ))}
                      </ScrollArea>
                    </>
                  ) : (
                    ""
                  )}
                </Menu.Sub.Dropdown>
              </Menu.Sub>
            </Menu.Dropdown>
          </Menu>
        </div>
        <div>
          <ActionIcon
            variant="filled"
            color="var(--app-surface-dark)"
            radius="xl"
            size={40}
            onClick={onRefresh}
          >
            <IconRefresh />
          </ActionIcon>
        </div>
        <div>
          <Menu position="bottom-end" alignItemsLabels="none">
            <Menu.Target>
              <ActionIcon
                variant="filled"
                color="var(--app-surface-dark)"
                radius="xl"
                size={40}
              >
                <IconDotsVertical />
              </ActionIcon>
            </Menu.Target>

            <Menu.Dropdown>
              {conditionalRenderer.allowMediaEncryption() && (
                <Menu.CheckboxItem
                  checked={current_chat?.media_encryption}
                  onChange={handleEncryptionCheck}
                  color={current_chat?.media_encryption ? "green" : ""}
                  checkIcon={<IconX size={14} />}
                >
                  {current_chat?.media_encryption ? (
                    <div>
                      {translation(
                        "chat_history.NAV-menu-media-encryption-toggle2",
                        "Media encryption active",
                      )}
                    </div>
                  ) : (
                    <Flex align={"center"} gap={10}>
                      <IconPhotoShield size={14} />
                      <div>
                        {translation(
                          "chat_history.NAV-menu-media-encryption-toggle1",
                          "Enable media encryption",
                        )}
                      </div>
                    </Flex>
                  )}
                </Menu.CheckboxItem>
              )}
              {conditionalRenderer.allowDisappear() && (
                <Menu.Item
                  onClick={onDisappear}
                  leftSection={<IconMessageDots size={14} />}
                >
                  {translation(
                    "chat_history.NAV-menu-disappear",
                    "Disappear Messages",
                  )}
                </Menu.Item>
              )}
              <Menu.Item
                onClick={onSchedule}
                leftSection={<IconClockHour10 size={14} />}
              >
                {translation(
                  "chat_history.NAV-menu-scheduled",
                  "Scheduled Messages List",
                )}
              </Menu.Item>
              {conditionalRenderer.allowExport() && (
                <Menu.Item
                  onClick={onExportChat}
                  leftSection={<IconProgressDown size={14} />}
                >
                  {translation("chat_history.NAV-export", "Export chat")}
                </Menu.Item>
              )}
              {conditionalRenderer.allowEdit() && (
                <Menu.Item
                  onClick={onEdit}
                  leftSection={<IconEdit size={14} />}
                >
                  Edit Group
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        </div>
      </div>
    </div>
  );
}

export default Navbar;
