import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { GroupService } from "../../api/services/groups.service";
import { Notification } from "../../utils/notification";
import { useGroupListStore } from "../../store/groups/group.list.store";
import { useConversationTypeStore } from "../../store/conversation/conversation.type.store";
import {
  ActionIcon,
  Button,
  Center,
  Divider,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
} from "@mantine/core";
import { IconRefresh } from "@tabler/icons-react";
import GroupsItem from "../groupsItem/GroupsItem";
import axios from "axios";
import { useTranslation } from "../../store/language/language.store";
import type { LockDmAndGroupModalDataState } from "../modal/LockDmAndGroupModal";
import LockDmAndGroupModal from "../modal/LockDmAndGroupModal";
import {
  DmGroupLockService,
  type UnlockPayload,
} from "../../api/services/dm.group.lock.service";

interface SelectedGrouptate {
  group_id: string;
  group_name: string;
}

interface GroupListProps {
  viewportRef: RefObject<HTMLDivElement | null>;
}

const PAGE_SIZE = 10;

const GroupList = ({viewportRef} :GroupListProps) => {
  const groups = useGroupListStore((state) => state.groups);
  const setGroups = useGroupListStore((state) => state.setGroups);
  const reset = useGroupListStore((state) => state.reset);
  const search = useConversationTypeStore((state) => state.search);

  const { translation } = useTranslation();

  const filteredGroups = groups.filter((grp) =>
    grp?.group_name?.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [leaveOpened, setLeaveOpened] = useState(false);

    const [loadingMore, setLoadingMore] = useState(false);
  
    const bottomRef = useRef<HTMLDivElement>(null);
  
    const cursorRef = useRef<string | null>(null);
    const hasMoreRef = useRef(true);
    const loadingMoreRef = useRef(false);

  const [selectedGroup, setSelectedGroup] = useState<SelectedGrouptate>({
    group_id: "",
    group_name: "",
  });

  const [lockDmAndGroupModalData, setLockDmAndGroupModalData] =
    useState<LockDmAndGroupModalDataState>({
      open: false,
      for: "",
      chat_id: "",
      dmOrGroupName: "",
    });

  const resetSelectedGroup = () => {
    setSelectedGroup({ group_id: "", group_name: "" });
  };

  const handleClickLeave = (id: string, group_name: string) => {
    setLeaveOpened(true);
    setSelectedGroup({ group_id: id, group_name: group_name });
  };

  const loadGroups = async () => {
    try {
      setLoading(true);
      cursorRef.current = null;
      hasMoreRef.current = true;
      const res = await GroupService.getGroups({limit : PAGE_SIZE});
      setGroups(res.data);
      cursorRef.current = res.pagination.next_cursor;
      hasMoreRef.current = res.pagination.has_more;

    } catch (error) {
      if (axios.isAxiosError(error)) {
        Notification.error(
          error.response?.data?.message || error.message,
          error.response?.data?.error,
        );
      } else if (error instanceof Error) {
        Notification.error(error.message);
      }
      reset();
    } finally {
      setLoading(false);
    }
  };

  const onCloseLockDmAndGroupModal = async (reload: boolean) => {
    setLockDmAndGroupModalData({
      open: false,
      for: "",
      chat_id: "",
      dmOrGroupName: "",
    });
    if (reload) await loadGroups();
  };

  const leaveGroup = async () => {
    try {
      setLoading(true);
      const res = await GroupService.leaveGroup({
        group_id: selectedGroup.group_id,
        operation: "remove-members",
      });
      setLeaveOpened(false);
      resetSelectedGroup();
      Notification.success(res.message);
      await loadGroups();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        Notification.error(
          error.response?.data?.message || error.message,
          error.response?.data?.error,
        );
      } else if (error instanceof Error) {
        Notification.error(error.message);
      }
      reset();
    } finally {
      setLoading(false);
    }
  };

  const unLockGroup = async ({ for: target, chat_id }: UnlockPayload) => {
    try {
      setLoading(true);
      await DmGroupLockService.unlock({
        for: target,
        chat_id: chat_id,
      });
      Notification.success(
        translation(
          "chat_page.success_msg_unlock_conversation",
          "Group unlocked successfully",
        ),
      );
      await loadGroups();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        Notification.error(
          error.response?.data?.message || error.message,
          error.response?.data?.error,
        );
      } else if (error instanceof Error) {
        Notification.error(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

    const loadMoreGroups = useCallback(async () => {
      
    if (loadingMoreRef.current || !hasMoreRef.current || !cursorRef.current) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);

    try {
      const res = await GroupService.getGroups({
        limit: PAGE_SIZE,
        cursor: cursorRef.current,
      });

      const newGroups = res.data;

      if (newGroups.length > 0) {
        setGroups([...useGroupListStore.getState().groups, ...newGroups]);
      }
      cursorRef.current = res.pagination.next_cursor;

        hasMoreRef.current =  res.pagination.has_more;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        Notification.error(
          error.response?.data?.message || error.message,
          error.response?.data?.error,
        );
      } else if (error instanceof Error) {
        Notification.error(error.message);
      }
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [setGroups]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

    useEffect(() => {
    const rootElement = viewportRef.current;
    const targetElement = bottomRef.current;

    if (!rootElement || !targetElement || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMoreGroups();
        }
      },
      {
        root: rootElement,
        threshold: 0.1,
      },
    );

    observer.observe(targetElement);

    return () => observer.disconnect();
  }, [loadMoreGroups, viewportRef, loading]);

  return !loading ? (
    filteredGroups.length > 0 ? (
      <>
        <Stack gap={"sm"} pb={50}>
          {filteredGroups.map((groups) => (
            <GroupsItem
              key={groups._id}
              groups={groups}
              onLeave={() =>
                handleClickLeave(groups._id || "", groups.group_name || "")
              }
              onSetLockDmAndGroupModalData={() =>
                setLockDmAndGroupModalData({
                  open: true,
                  for: "GROUP",
                  chat_id: groups._id || "",
                  dmOrGroupName: groups.group_name || "",
                })
              }
              unLock={() =>
                unLockGroup({
                  for: "GROUP",
                  chat_id: groups._id || "",
                })
              }
            />
          ))}
          <div ref={bottomRef} style={{ height: 10 }} />

          {loadingMore && (
            <Center py="xs">
              <Loader size={18} />
            </Center>
          )}
        </Stack>
        <ActionIcon
          pos="absolute"
          bottom={10}
          right={10}
          size={30}
          onClick={loadGroups}
          color="var(--app-surface-dark)"
        >
          <IconRefresh size={15} />
        </ActionIcon>
        <Modal
        className="custom-modal"
          opened={leaveOpened}
          onClose={() => {
            setLeaveOpened(false);
            resetSelectedGroup();
          }}
          title={translation("chat_page.label_leave_group", "Leave Group")}
          centered
        >
                          <Divider mb={"lg"}/>
          <Text size="xs">
            {translation(
              "chat_page.alert_leave_group",
              "Are you sure you want to leave the group",
            )}{" "}
            <b>{selectedGroup?.group_name}</b>?
          </Text>

          <Group justify="flex-end" mt="lg">
            <Button
              color="var(--app-surface-glass)"
              size="compact-xs"
              loading={loading}
              onClick={() => {
                leaveGroup();
              }}
            >
              {translation("chat_page.btn_leave", "Leave")}
            </Button>
          </Group>
        </Modal>
        {lockDmAndGroupModalData.open && (
          <LockDmAndGroupModal
            data={lockDmAndGroupModalData}
            onClose={onCloseLockDmAndGroupModal}
          />
        )}
      </>
    ) : (
      <Center>
        <Text c="red.6" size="xs">
          {translation("chat_page.label_group_not_found", "No Group found")}
        </Text>
      </Center>
    )
  ) : (
    <Center>
      <Loader size={20} />
    </Center>
  );
};
export default GroupList;
