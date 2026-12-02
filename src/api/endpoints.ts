export const ENDPOINTS = {
  DM: {
    LIST: "/get-chat-history",
    DELETE: "/delete-chat-history",
  },
  GROUPS: {
    LIST: "/group/chat-history",
    LEAVE: "/group/manage-members",
    GETMEMBERS: "/group",
    EDIT_GROUP: "/group",
    ADD_REMOVE_MEM: "group/manage-members"
  },
  CHAT: {
    SEND: "/message",
    GET: "/message",
    DELETE: "/message",
    PUT: "/message",
    SEEN: "/message_seen"
  },
  CHAT_HANDLER: {
    PUT: "/media-encryption"
  },
  ACCESS_PERMISSION: {
    GET: "/user-access/sub-users-permissions",
    PATCH: "/user-access",
  },
  PERMISSION: {
    GET: "/permissions",
    PATCH: "/permissions",
  },
  GROUP_CHAT: {
    GET: "/groups-message",
    POST: "/groups-message",
    DELETE: "/groups-message",
    PUT: "/groups-message",
  },
  MEDIA: {
    COMPLETE_MULTIPART: "/multi-file-merge",
  },
  TAGS_FILTER: {
    GET: "/tags/manage",
  },
  TAGS_TO_MSG: {
    POST: "/tags/manage",
    DELETE: "/tags/manage",
    EXISTING: "/tags/by_message_id",
  },
  TAG: {
    GET: "/tags",
  },
  PRIVATEMSG: {
    GROUP_DECRYPT: "/groups-message/decrypt-message",
    DM_DECRYPT: "/message/decrypt-message",
  },
  EXPORTCHAT: {
    GENERATE: "/message-reports",
    STATUS: "/message-reports",
  },
  MESSAGES: {
    DISAPPEAR: "/disappearing-messages",
    SCHEDULED_GET: "/schedule-message",
    SCHEDULED_PUT: "/schedule-message",
    SCHEDULED_DELETE: "/schedule-message",
  },
  MANAGE_LANGUAGES: {
    UPDATE: "/upload-language",
  },
  VIDEO_HANDLER: {
    BASE: "/video-handler",
    ARRANGE: "/video-handler/arrange",
  },
  KEYRING_CATEGORIES: {
    LIST: "/keyring-categories",
    REQ_OTP: "/get-2fa-otp",
    GET_SESSION: "/keyring-categories/second",
    SHARED_LIST: "/keyring-categories/shared"
  },
  DM_GROUP_LOCK: {
    PUT: "/chat_lock",
    DELETE: "/chat_lock"
  },
  SHARE_KEYRING_CATEGORY: {
    LIST: "/keyring-categories",
    PUT_GET: '/keyring-categories/shared'
  }
} as const;
