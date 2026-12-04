import { Flex, Group, Text, Tooltip } from "@mantine/core";
import { useChatStore, type MESSAGE } from "../../../store/chats/chats.store";
import { Fragment } from "react/jsx-runtime";
import { MediaChat } from "../conversation/MediaChat";
import MediaDownload from "../conversation/MediaDownload";
import {
  IconCaretDownFilled,
  IconCheck,
  IconStarFilled,
} from "@tabler/icons-react";
import { ChatOptions } from "../conversation/ChatOptions";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import ReplyChat from "../conversation/ReplyChat";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { api } from "../../../api/axios";
import { ENDPOINTS } from "../../../api/endpoints";
import { useAuthStore } from "../../../store/auth/auth.store";
import SeenByDropdown from "./SeenByDropdown";

dayjs.extend(utc);

interface MESG_FEATURE {
  msg: MESSAGE;
  onReplyClick: (messageId: string) => void;
}

function MessageFeatures({ msg, onReplyClick }: MESG_FEATURE) {
  const { target_user, userDetails } = useAuthStore((state) => state);
  const { updateMessagesStats, message_stats } = useChatStore((state) => state);

  const { chatId } = useParams<{ chatId: string }>();

  const [isSeen, setIsSeen] = useState<boolean>(false);

  const me = target_user ? target_user : userDetails?.username;
  const isMyMsg = msg.created_by === me;

  const conditionalRenderer = {
    showCheckIcon(): boolean {
      if (!isMyMsg) return true;

      if (isSeen) return true;

      return false;
    },

    showSeenByDropdown(): boolean {
      if (!chatId?.includes("group")) return false;
      if (isMyMsg && msg.seen_by && msg.seen_by.length > 0) return true;
      return false;
    },
  };

  const handleSeenMsg = async () => {
    if (isSeen) return;
    setIsSeen(true);

    updateMessagesStats({
      total: message_stats.total,
      unread: message_stats.unread - 1,
    });

    try {
      const payload = {
        type: chatId?.includes("group") ? "GROUP" : "DM",
        message_id: msg._id,
      };

      const params = {
        target_user: target_user ? target_user : undefined,
      };

      const res = await api.put(ENDPOINTS.CHAT.SEEN, payload, { params });

      if (res.status !== 200) {
        setIsSeen(false);
        updateMessagesStats({
          total: message_stats.total,
          unread: message_stats.unread + 1,
        });
        return;
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (msg?.seen_by && msg.seen_by.length > 0) {
      setIsSeen(true);
    }
  }, [msg]);

  return (
    <div>
      {msg?.replied_to && (
        <ReplyChat replied_to={msg.replied_to} onReplyClick={onReplyClick} />
      )}
      {msg?.body?.media ? (
        <Flex gap={6} justify={"center"} wrap={"wrap"}>
          {msg.body?.media?.map((media_data, i) => (
            <Fragment key={i}>
              {media_data.media_details.isDecrypted ? (
                <MediaChat media_data={media_data} />
              ) : (
                <MediaDownload
                  msg_id={msg._id || ""}
                  media_data={media_data}
                  mediaIndex={i}
                />
              )}
            </Fragment>
          ))}
        </Flex>
      ) : null}

      <Text
        c={"white"}
        style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {msg.body?.text}
      </Text>

      <Group justify="flex-end" className="items-center" gap={4} mt={6}>
        {msg?.is_tagged ? <IconStarFilled size={12} color="#e2e2e2" /> : ""}

        <Text size="xs" c={"gray.2"} pt={3}>
          {dayjs.utc(msg.created_on).local().format("hh:mm A")}
        </Text>
        {conditionalRenderer.showCheckIcon() && (
          <div
            className={`${isSeen ? "cursor-default" : "cursor-pointer"}`}
            onClick={handleSeenMsg}
          >
            {isSeen ? (
              <Tooltip label="Message read">
                <div className="relative h-4 w-4 bg-white rounded-full text-white cursor-pointer">
                  <div className=" font-bold absolute top-1/2 left-1/2 -translate-1/2">
                    <IconCheck size={13} color="#0bd60b" />
                  </div>
                </div>
              </Tooltip>
            ) : (
              <Tooltip label="Mark as read">
                <IconCheck size={16} color="white" />
              </Tooltip>
            )}
          </div>
        )}
        {conditionalRenderer.showSeenByDropdown() && (
          <SeenByDropdown seenBy={msg?.seen_by || []} />
        )}
      </Group>
      <ChatOptions msg={msg}>
        <div className="absolute top-1 right-1 cursor-pointer">
          <IconCaretDownFilled className="text-gray-300" size={18} />
        </div>
      </ChatOptions>
    </div>
  );
}

export default MessageFeatures;
