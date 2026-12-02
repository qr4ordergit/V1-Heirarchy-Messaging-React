import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconX } from "@tabler/icons-react";
import { useAuthStore } from "../../store/auth/auth.store";
import { useTagStore } from "../../store/tags/tags.store";
import {
  createKeyringCategoryApi,
  createTagApi,
  deleteKeyringCategoryApi,
  deleteTagApi,
  getKeyringCategoriesApi,
  getTagsApi,
  updateKeyringCategoryApi,
  updateProfileApi,
  uploadImageToS3Api,
} from "../../api/profileApi";
import type { KeyringCategoryItem } from "../../api/profileApi";
import { handleApiError } from "../../utils/errorHandler";
import { useTranslation } from "../../store/language/language.store";

/* =====================================================================
   Profile page logic: types, notify helpers and the four feature hooks.
   ===================================================================== */

// ---------- Types ----------
export interface PasswordPair {
  key: string;
  value: string;
}

export type PendingAction = {
  type: "edit" | "delete";
  category: KeyringCategoryItem;
} | null;

// ---------- Notification helpers ----------
export const notifySuccess = (message: string) =>
  notifications.show({
    title: "",
    message,
    color: "green",
    icon: <IconCheck size={18} />,
  });

export const notifyError = (message: string) =>
  notifications.show({
    title: "",
    message,
    color: "red",
    icon: <IconX size={18} />,
  });

// ---------- Avatar + photo upload ----------
/** Avatar image, username/initials and the upload-photo flow. */
export function useProfileAvatar() {
  const { translation } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const userDetails = useAuthStore((s) => s.userDetails);
  const setUserDetails = useAuthStore((s) => s.setUserDetails);
  const target_user = useAuthStore((s) => s.target_user);
  const targetUserDetails = useAuthStore((s) => s.targetUserDetails);
  const setTargetUserDetails = useAuthStore((s) => s.setTargetUserDetails);

  const activeUser = targetUserDetails ?? userDetails;
  const rawPicture = activeUser?.profile_picture;
  const profileImage = rawPicture && rawPicture !== "NA" ? rawPicture : null;

  const username =
    targetUserDetails?.phone_number ||
    userDetails?.phone_number ||
    target_user ||
    userDetails?.username ||
    "";

  const userInitials =
    username
      .split("-")
      .map((part: string) => part[0]?.toUpperCase() || "")
      .join("")
      .slice(0, 2) || "U";

  const openPicker = () => fileInputRef.current?.click();

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const patchData = await updateProfileApi({
        display_name: target_user || userDetails?.username || "",
        profile_picture: file.name,
      });
      if (!patchData) return;

      if (patchData.profile_picture_upload_url) {
        await uploadImageToS3Api(patchData.profile_picture_upload_url, file);
      }

      const localPreviewUrl = URL.createObjectURL(file);
      if (targetUserDetails) {
        setTargetUserDetails({
          ...targetUserDetails,
          profile_picture: localPreviewUrl,
        });
      }
      if (userDetails) {
        setUserDetails({ ...userDetails, profile_picture: localPreviewUrl });
      }

      notifySuccess(
        translation(
          "profile.notificationProfilePicUpdated",
          "Profile picture updated successfully.",
        ),
      );
    } catch (error: any) {
      handleApiError(error);
    } finally {
      setUploading(false);
      if (event.target) event.target.value = "";
    }
  };

  return {
    fileInputRef,
    uploading,
    profileImage,
    username,
    userInitials,
    openPicker,
    handleFileChange,
  };
}

// ---------- Account details ----------
export function useAccountDetails() {
  const { translation } = useTranslation();

  const userDetails = useAuthStore((s) => s.userDetails);
  const setUserDetails = useAuthStore((s) => s.setUserDetails);
  const target_user = useAuthStore((s) => s.target_user);
  const targetUserDetails = useAuthStore((s) => s.targetUserDetails);
  const setTargetUserDetails = useAuthStore((s) => s.setTargetUserDetails);

  const [open, setOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const savedDisplayName =
    targetUserDetails?.display_name ?? (userDetails as any)?.display_name ?? "";
  const savedDescription =
    targetUserDetails?.description ?? (userDetails as any)?.description ?? "";

  useEffect(() => {
    setDisplayName(savedDisplayName);
    setDescription(savedDescription);
  }, [savedDisplayName, savedDescription]);

  const isChanged =
    displayName.trim() !== savedDisplayName.trim() ||
    description.trim() !== savedDescription.trim();

  const save = async () => {
    setSaving(true);
    try {
      const trimmedDisplayName = displayName.trim();
      const trimmedDescription = description.trim();

      const res = await updateProfileApi({
        display_name: trimmedDisplayName,
        description: trimmedDescription,
      });
      if (!res) return;

      if (res?.updated_fields) {
        if (target_user && targetUserDetails) {
          setTargetUserDetails({
            ...targetUserDetails,
            display_name: trimmedDisplayName,
            description: trimmedDescription,
          });
        } else if (userDetails) {
          setUserDetails({
            ...userDetails,
            display_name: trimmedDisplayName,
            description: trimmedDescription,
          } as any);
        }
      }

      notifySuccess(
        translation(
          "profile.notificationAccUpdated",
          "Account details updated successfully.",
        ),
      );
      setIsEditing(false);
    } catch (error: any) {
      handleApiError(error);
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setDisplayName(savedDisplayName);
    setDescription(savedDescription);
    setIsEditing(false);
  };

  return {
    open,
    toggle: () => setOpen((o) => !o),
    isEditing,
    startEditing: () => setIsEditing(true),
    displayName,
    setDisplayName,
    description,
    setDescription,
    savedDisplayName,
    savedDescription,
    saving,
    isChanged,
    save,
    cancel,
  };
}

// ---------- Tags ----------
export function useTags() {
  const { translation } = useTranslation();

  const tags = useTagStore((s) => s.tags);
  const storeTags = useTagStore((s) => s.storeTags);
  const appendTag = useTagStore((s) => s.appendTag);
  const removeTag = useTagStore((s) => s.removeTag);

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchTags = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const data = await getTagsApi();
      storeTags(Array.isArray(data) ? data : []);
      return true;
    } catch (error: any) {
      console.error("fetchTagsList failed:", error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const toggle = async () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (await fetchTags()) setOpen(true);
  };

  const create = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) {
      notifyError(
        translation("profile.alertEnterTag", "Please enter a tag name."),
      );
      return;
    }

    setCreating(true);
    try {
      await createTagApi(trimmed);
      notifySuccess(
        translation(
          "profile.notificationTagCreated",
          "Tag created successfully.",
        ),
      );
      appendTag(trimmed);
      setNewTagName("");
      setIsAdding(false);
    } catch (error: any) {
      handleApiError(error);
    } finally {
      setCreating(false);
    }
  };

  const remove = async (tag: string) => {
    setDeletingId(tag);
    try {
      await deleteTagApi(tag);
      notifySuccess(
        translation(
          "profile.notificationTagDeleted",
          "Tag deleted successfully.",
        ),
      );
      removeTag(tag);
    } catch (error: any) {
      handleApiError(error);
    } finally {
      setDeletingId(null);
    }
  };

  const cancelAdding = () => {
    setIsAdding(false);
    setNewTagName("");
  };

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return q ? tags.filter((t) => t.toLowerCase().includes(q)) : tags;
  }, [tags, searchQuery]);

  return {
    open,
    loading,
    tags,
    filtered,
    searchQuery,
    setSearchQuery,
    isAdding,
    startAdding: () => setIsAdding(true),
    cancelAdding,
    newTagName,
    setNewTagName,
    creating,
    deletingId,
    toggle,
    create,
    remove,
  };
}

// ---------- Keyrings (list, form, OTP, QR) ----------
const emptyPair = (): PasswordPair => ({ key: "", value: "" });

/**
 * Everything for the keyring feature: the list, the add/edit form,
 * the 2FA OTP check and the QR-code setup. Returned grouped as
 * { list props..., form, otp, qr } so each component takes only its part.
 */
export function useKeyrings() {
  const { translation } = useTranslation();

  // ---- list ----
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [items, setItems] = useState<KeyringCategoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ---- add / edit form ----
  const [formOpened, setFormOpened] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [is2fa, setIs2fa] = useState(false);
  const [initial2fa, setInitial2fa] = useState(false);
  const [updateOtp, setUpdateOtp] = useState("");
  const [modalSearch, setModalSearch] = useState("");
  const [pairs, setPairs] = useState<PasswordPair[]>([emptyPair()]);
  const [submitting, setSubmitting] = useState(false);

  // ---- otp check ----
  const [otpOpened, setOtpOpened] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  // ---- qr setup ----
  const [qrOpened, setQrOpened] = useState(false);
  const [qrSecret, setQrSecret] = useState("");
  const [qrName, setQrName] = useState("");

  const fetchList = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const data = await getKeyringCategoriesApi();
      setItems(Array.isArray(data) ? data : []);
      return true;
    } catch (error: any) {
      console.error("fetchKeyringsList failed:", error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const toggle = async () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (await fetchList()) setOpen(true);
  };

  const startAdd = () => {
    setEditingId(null);
    setCategoryName("");
    setIs2fa(false);
    setInitial2fa(false);
    setUpdateOtp("");
    setModalSearch("");
    setPairs([emptyPair()]);
    setFormOpened(true);
  };

  const openEditor = (item: KeyringCategoryItem) => {
    const existing2fa = Boolean(item["2fa"]);
    setEditingId(item._id || item.keyring_category_id || "");
    setCategoryName(item.keyring_category_name || "");
    setIs2fa(existing2fa);
    setInitial2fa(existing2fa);
    setUpdateOtp("");
    setModalSearch("");

    const next: PasswordPair[] = [];
    if (
      item.keyring_category_passwords &&
      typeof item.keyring_category_passwords === "object"
    ) {
      for (const [k, v] of Object.entries(item.keyring_category_passwords)) {
        next.push({ key: k, value: String(v) });
      }
    }
    setPairs(next.length > 0 ? next : [emptyPair()]);
    setFormOpened(true);
  };

  const executeDelete = async (id: string, otp?: string) => {
    setDeletingId(id);
    try {
      const success = await deleteKeyringCategoryApi(id, otp);
      if (success) {
        notifySuccess(
          translation(
            "profile.notificationKeyringDeleted",
            "Keyring category deleted successfully.",
          ),
        );
        setItems((prev) =>
          prev.filter((item) => (item.keyring_category_id || item._id) !== id),
        );
      }
    } catch (err: any) {
      handleApiError(err);
    } finally {
      setDeletingId(null);
    }
  };

  const askOtp = (type: "edit" | "delete", category: KeyringCategoryItem) => {
    setPendingAction({ type, category });
    setOtpValue("");
    setOtpOpened(true);
  };

  const startEdit = (item: KeyringCategoryItem) => {
    if (item["2fa"] === true) askOtp("edit", item);
    else openEditor(item);
  };

  const startDelete = (item: KeyringCategoryItem) => {
    if (item["2fa"] === true) askOtp("delete", item);
    else executeDelete(item.keyring_category_id || item._id || "");
  };

  const closeOtp = () => {
    setOtpOpened(false);
    setPendingAction(null);
    setOtpValue("");
  };

  const submitOtp = async () => {
    const otp = otpValue.trim();
    if (!pendingAction || otp.length < 6) return;

    const catId =
      pendingAction.category._id ||
      pendingAction.category.keyring_category_id ||
      "";

    setVerifying(true);
    try {
      const fetched = await getKeyringCategoriesApi(catId, otp);
      const updated: KeyringCategoryItem = fetched?.[0] || {
        ...pendingAction.category,
      };
      if (!updated._id && catId) updated._id = catId;
      if (!updated.keyring_category_id && catId)
        updated.keyring_category_id = catId;

      setItems((prev) =>
        prev.map((item) =>
          item._id === catId || item.keyring_category_id === catId
            ? { ...item, ...updated }
            : item,
        ),
      );

      const action = pendingAction;
      closeOtp();

      if (action.type === "edit") openEditor(updated);
      else await executeDelete(catId, otp);
    } catch (err: any) {
      handleApiError(err);
    } finally {
      setVerifying(false);
    }
  };

  // ---- form row helpers ----
  const addPair = () => setPairs((prev) => [emptyPair(), ...prev]);

  const removePair = (index: number) =>
    setPairs((prev) =>
      prev.length === 1 ? [emptyPair()] : prev.filter((_, i) => i !== index),
    );

  const changePair = (index: number, field: "key" | "value", val: string) =>
    setPairs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: val } : p)),
    );

  const save = async () => {
    const name = categoryName.trim();
    if (!name) {
      notifyError(
        translation(
          "profile.alertEnterCategoryName",
          "Please enter a keyring category name.",
        ),
      );
      return;
    }

    const passwordsMap: Record<string, string> = {};
    for (const pair of pairs) {
      const k = pair.key.trim();
      const v = pair.value.trim();
      if (k && v) passwordsMap[k] = v;
    }
    if (Object.keys(passwordsMap).length === 0) {
      notifyError(
        translation(
          "profile.alertProvidePasswordPair",
          "Please provide at least one valid password key and value.",
        ),
      );
      return;
    }

    setSubmitting(true);
    try {
      let response: any = null;

      if (editingId) {
        if (initial2fa && updateOtp.trim().length < 6) {
          notifyError(
            translation(
              "profile.alertEnterOtpToUpdate",
              "Please enter a valid OTP code to update this category.",
            ),
          );
          return;
        }

        const payload: any = {
          keyring_category_id: editingId,
          keyring_category_name: name,
          keyring_category_passwords: passwordsMap,
        };
        if (is2fa !== initial2fa) payload["2fa"] = is2fa;
        if (updateOtp.trim()) payload.otp = updateOtp.trim();

        response = await updateKeyringCategoryApi(payload);
      } else {
        response = await createKeyringCategoryApi({
          keyring_category_name: name,
          keyring_category_passwords: passwordsMap,
          "2fa": is2fa,
        });
      }

      if (response) {
        notifySuccess(
          editingId
            ? translation(
                "profile.notificationKeyringUpdated",
                "Keyring category updated successfully.",
              )
            : translation(
                "profile.notificationKeyringCreated",
                "Keyring category created successfully.",
              ),
        );

        setFormOpened(false);
        setUpdateOtp("");
        await fetchList();

        if (response.secret_key && is2fa) {
          setQrSecret(response.secret_key);
          setQrName(name);
          setQrOpened(true);
        }
      }
    } catch (err: any) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  // ---- derived lists ----
  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return items;
    return items.filter(
      (cat) =>
        cat.keyring_category_name?.toLowerCase().includes(q) ||
        Object.keys(cat.keyring_category_passwords || {}).some((k) =>
          k.toLowerCase().includes(q),
        ),
    );
  }, [items, searchQuery]);

  // keeps the ORIGINAL index so editing a filtered row changes the right pair
  const filteredPairs = useMemo(() => {
    const q = modalSearch.toLowerCase().trim();
    const indexed = pairs.map((pair, index) => ({ pair, index }));
    if (!q) return indexed;
    return indexed.filter(
      ({ pair }) =>
        pair.key.toLowerCase().includes(q) ||
        pair.value.toLowerCase().includes(q),
    );
  }, [pairs, modalSearch]);

  return {
    open,
    loading,
    items,
    filtered,
    searchQuery,
    setSearchQuery,
    deletingId,
    toggle,
    startAdd,
    startEdit,
    startDelete,
    form: {
      opened: formOpened,
      close: () => setFormOpened(false),
      editingId,
      categoryName,
      setCategoryName,
      is2fa,
      setIs2fa,
      initial2fa,
      updateOtp,
      setUpdateOtp,
      modalSearch,
      setModalSearch,
      pairs,
      filteredPairs,
      addPair,
      removePair,
      changePair,
      submitting,
      save,
    },
    otp: {
      opened: otpOpened,
      value: otpValue,
      setValue: setOtpValue,
      verifying,
      submit: submitOtp,
      close: closeOtp,
    },
    qr: {
      opened: qrOpened,
      secret: qrSecret,
      name: qrName,
      close: () => {
        setQrOpened(false);
        setQrSecret("");
        setQrName("");
      },
    },
  };
}

export type UseKeyrings = ReturnType<typeof useKeyrings>;

export type UseTags = ReturnType<typeof useTags>;
export type UseAccountDetails = ReturnType<typeof useAccountDetails>;
