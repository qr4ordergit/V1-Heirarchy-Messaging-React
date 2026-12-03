import type { ChangeEvent, ReactNode, RefObject } from "react";
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Loader,
  Modal,
  PasswordInput,
  PinInput,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconChevronDown,
  IconChevronRight,
  IconCopy,
  IconEdit,
  IconId,
  IconKey,
  IconLock,
  IconPencil,
  IconPlus,
  IconSearch,
  IconShieldLock,
  IconTag,
  IconTrash,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import { QRCodeSVG } from "qrcode.react";
import { useNavigate } from "react-router";
import { useTranslation } from "../../store/language/language.store";
import type { KeyringCategoryItem } from "../../api/profileApi";
import type { UseAccountDetails, UseKeyrings, UseTags } from "./profile.hooks";

/* =====================================================================
   Profile page UI: small shared pieces, the three sections, the modals
   and the footer links.
   ===================================================================== */

// ---------- Shared modal classNames ----------
export const glassModal = {
  content: "glass-modal",
  header: "glass-modal-header",
  title: "glass-modal-title",
  close: "glass-modal-close",
};

// ---------- Shared pieces ----------
interface SectionCardProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  open: boolean;
  loading?: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Collapsible glass card used by Account Details, Tags and Keyring. */
export function SectionCard({
  icon,
  title,
  subtitle,
  open,
  loading,
  onToggle,
  children,
}: SectionCardProps) {
  return (
    <Box className="glass-card">
      <UnstyledButton
        onClick={onToggle}
        disabled={loading}
        className="glass-card-header"
      >
        <Group justify="space-between" pr="xs" wrap="nowrap">
          <Group gap="md" wrap="nowrap">
            <div className="glass-card-icon">{icon}</div>
            <div>
              <Text fw={600} size="sm" className="profile-title">
                {title}
              </Text>
              {subtitle && (
                <Text size="xs" className="profile-sub">
                  {subtitle}
                </Text>
              )}
            </div>
          </Group>

          {loading ? (
            <Loader size={16} color="white" />
          ) : open ? (
            <IconChevronDown size={18} />
          ) : (
            <IconChevronRight size={18} />
          )}
        </Group>
      </UnstyledButton>

      {open && <div className="glass-card-body">{children}</div>}
    </Box>
  );
}

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: SearchInputProps) {
  return (
    <TextInput
      size="xs"
      placeholder={placeholder}
      className="whitePlaceholder"
      leftSection={<IconSearch size={14} />}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value)}
      rightSection={
        value && (
          <ActionIcon
            size="xs"
            variant="subtle"
            color="white"
            onClick={() => onChange("")}
          >
            <IconX size={12} />
          </ActionIcon>
        )
      }
    />
  );
}

interface DashedAddButtonProps {
  onClick: () => void;
  children: ReactNode;
}

export function DashedAddButton({ onClick, children }: DashedAddButtonProps) {
  return (
    <Button
      variant="subtle"
      color="white"
      size="xs"
      fullWidth
      leftSection={<IconPlus size={14} />}
      className="glass-dashed-btn"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

// ---------- Header ----------
interface ProfileHeaderProps {
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onPickFile: () => void;
  uploading: boolean;
  profileImage: string | null;
  userInitials: string;
  displayName: string;
  username: string;
}

export function ProfileHeader({
  fileInputRef,
  onFileChange,
  onPickFile,
  uploading,
  profileImage,
  userInitials,
  displayName,
  username,
}: ProfileHeaderProps) {
  return (
    <div className="flex flex-col items-center justify-center pt-2 pb-1 gap-2">
      <input
        type="file"
        ref={fileInputRef}
        accept="image/png,image/jpeg,image/jpg"
        style={{ display: "none" }}
        onChange={onFileChange}
      />

      <div className="relative inline-block">
        <Avatar
          src={profileImage}
          radius="xl"
          size={92}
          className="profile-avatar"
        >
          {!profileImage && userInitials}
        </Avatar>

        <Tooltip label="Change photo" position="top" withArrow>
          <UnstyledButton
            onClick={onPickFile}
            disabled={uploading}
            className="profile-avatar-edit"
          >
            {uploading ? (
              <Loader size={12} color="white" />
            ) : (
              <IconPencil size={13} />
            )}
          </UnstyledButton>
        </Tooltip>
      </div>

      <div className="text-center mt-1">
        <Text fw={700} size="lg" className="profile-title">
          {displayName || username}
        </Text>
        {displayName && (
          <Text size="xs" fw={500} className="profile-sub">
            @{username}
          </Text>
        )}
      </div>
    </div>
  );
}

// ---------- Account details section ----------
interface InfoRowProps {
  icon: ReactNode;
  label: string;
  value: string;
  fallback: string;
  fw?: number;
}

function InfoRow({ icon, label, value, fallback, fw = 400 }: InfoRowProps) {
  return (
    <div className="glass-row">
      <Group gap="sm" wrap="nowrap" align="flex-start">
        {icon}
        <div>
          <Text size="xs" fw={600} className="profile-sub">
            {label}
          </Text>
          <Text
            size="sm"
            fw={fw}
            className="profile-title"
            style={{ whiteSpace: "pre-wrap" }}
          >
            {value || <span className="profile-muted">{fallback}</span>}
          </Text>
        </div>
      </Group>
    </div>
  );
}

export function AccountDetailsSection({
  account,
}: {
  account: UseAccountDetails;
}) {
  const { translation } = useTranslation();

  return (
    <SectionCard
      icon={<IconId size={20} />}
      title={translation("profile.txtAccDetails", "Account Details")}
      subtitle={translation("profile.txtNameDesc", "Name, description")}
      open={account.open}
      onToggle={account.toggle}
    >
      {!account.isEditing ? (
        <Stack gap="md">
          <InfoRow
            icon={<IconUser size={18} />}
            label={translation("profile.txtDisplayName", "Display Name")}
            value={account.savedDisplayName}
            fallback={translation("profile.txtNotSet", "Not set")}
            fw={600}
          />
          <InfoRow
            icon={<IconId size={18} />}
            label={translation("profile.txtDescBio", "Description / Bio")}
            value={account.savedDescription}
            fallback={translation(
              "profile.txtNoDescProvided",
              "No description provided",
            )}
          />
          <Button
            variant="light"
            color="white"
            size="xs"
            fullWidth
            leftSection={<IconPencil size={14} />}
            onClick={account.startEditing}
          >
            {translation(
              "profile.btnEditProfileDetails",
              "Edit Profile Details",
            )}
          </Button>
        </Stack>
      ) : (
        <Stack gap="sm">
          <TextInput
            label={translation("profile.labelDisplayName", "Display Name")}
            placeholder={translation(
              "profile.placeholderDisplayName",
              "e.g. John Doe",
            )}
            size="sm"
            value={account.displayName}
            disabled={account.saving}
            onChange={(e) => account.setDisplayName(e.currentTarget.value)}
          />
          <Textarea
            label={translation("profile.labelDescription", "Description")}
            placeholder={translation(
              "profile.placeholderDescription",
              "A short note about yourself...",
            )}
            size="sm"
            rows={3}
            value={account.description}
            disabled={account.saving}
            onChange={(e) => account.setDescription(e.currentTarget.value)}
          />
          <Group gap="xs" grow pt="xs">
            <Button
              variant="default"
              size="xs"
              disabled={account.saving}
              onClick={account.cancel}
            >
              {translation("profile.btnCancel", "Cancel")}
            </Button>
            <Button
              size="xs"
              color="indigo"
              loading={account.saving}
              disabled={!account.isChanged}
              onClick={account.save}
            >
              {translation("profile.btnSaveChanges", "Save Changes")}
            </Button>
          </Group>
        </Stack>
      )}
    </SectionCard>
  );
}

// ---------- Tags section ----------
export function TagsSection({ tags }: { tags: UseTags }) {
  const { translation } = useTranslation();

  return (
    <SectionCard
      icon={<IconTag size={20} />}
      title={translation("profile.txtTagList", "Tags List")}
      open={tags.open}
      loading={tags.loading}
      onToggle={tags.toggle}
    >
      {tags.isAdding ? (
        <div className="glass-row glass-row-flex">
          <TextInput
            placeholder={translation(
              "profile.placeholderTagName",
              "Tag name...",
            )}
            size="xs"
            className="flex-1 whitePlaceholder"
            autoFocus
            value={tags.newTagName}
            disabled={tags.creating}
            onChange={(e) => tags.setNewTagName(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                tags.create();
              } else if (e.key === "Escape") {
                tags.cancelAdding();
              }
            }}
          />
          <Button
            size="xs"
            color="indigo"
            loading={tags.creating}
            onClick={tags.create}
          >
            {translation("profile.btnSave", "Save")}
          </Button>
          <ActionIcon
            size="sm"
            variant="subtle"
            color="white"
            onClick={tags.cancelAdding}
          >
            <IconX size={14} />
          </ActionIcon>
        </div>
      ) : (
        <DashedAddButton onClick={tags.startAdding}>
          {translation("profile.btnAddNewTag", "Add New Tag")}
        </DashedAddButton>
      )}

      {tags.tags.length > 0 && (
        <SearchInput
          value={tags.searchQuery}
          onChange={tags.setSearchQuery}
          placeholder={translation(
            "profile.placeholderSearchTags",
            "Search tags...",
          )}
        />
      )}

      {tags.loading ? (
        <div className="flex justify-center items-center py-4">
          <Loader size="sm" color="white" />
        </div>
      ) : tags.filtered.length > 0 ? (
        <div className="glass-list" style={{ maxHeight: 224 }}>
          {tags.filtered.map((tag, idx) => (
            <div key={`${tag}-${idx}`} className="glass-row glass-row-flex">
              <Group gap="xs">
                <IconTag size={15} />
                <Text size="sm" fw={500} className="profile-title">
                  {tag}
                </Text>
              </Group>
              <ActionIcon
                variant="subtle"
                color="red.3"
                size="sm"
                radius="md"
                loading={tags.deletingId === tag}
                onClick={() => tags.remove(tag)}
                title={translation("profile.titleDeleteTag", "Delete Tag")}
              >
                <IconTrash size={15} />
              </ActionIcon>
            </div>
          ))}
        </div>
      ) : (
        <Text size="xs" ta="center" py={8} className="profile-sub">
          {tags.searchQuery
            ? translation("profile.txtNoTagsFound", "No matching tags found.")
            : translation("profile.txtNoTagsCreated", "No tags created yet.")}
        </Text>
      )}
    </SectionCard>
  );
}

// ---------- Keyring section ----------
interface KeyringItemProps {
  cat: KeyringCategoryItem;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function KeyringItem({
  cat,
  deleting,
  onEdit,
  onDelete,
}: KeyringItemProps) {
  const { translation } = useTranslation();
  const count = Object.keys(cat.keyring_category_passwords || {}).length;
  const has2FA = cat["2fa"] === true;

  return (
    <div className="glass-row glass-row-flex">
      <Group gap="xs" className="flex-1" wrap="nowrap">
        <IconKey size={16} />
        <div>
          <Group gap={6} align="center">
            <Text
              size="xs"
              fw={700}
              className="profile-title"
              style={{ letterSpacing: "0.3px" }}
            >
              {cat.keyring_category_name}
            </Text>
            {has2FA && (
              <Badge
                size="xs"
                variant="light"
                color="red"
                p={0}
                w={20}
                h={20}
                circle
              >
                <IconLock size={11} style={{ display: "block" }} />
              </Badge>
            )}
          </Group>

          <Text size="xs" className="profile-sub">
            {has2FA
              ? translation(
                  "profile.txtProtectedBy2FA",
                  "Encrypted & 2FA protected",
                )
              : `${count} ${count === 1 ? "password key" : "password keys"}`}
          </Text>
        </div>
      </Group>

      <Group gap={4} wrap="nowrap">
        <ActionIcon
          size="sm"
          variant="subtle"
          color="white"
          onClick={onEdit}
          title={translation(
            "profile.tooltipAddKeyring",
            "Edit / Add Category",
          )}
        >
          <IconEdit size={15} />
        </ActionIcon>
        <ActionIcon
          size="sm"
          variant="subtle"
          color="red.3"
          loading={deleting}
          onClick={onDelete}
          title={translation("profile.tooltipDeleteKeyring", "Delete Category")}
        >
          <IconTrash size={15} />
        </ActionIcon>
      </Group>
    </div>
  );
}

export function KeyringSection({ keyrings }: { keyrings: UseKeyrings }) {
  const { translation } = useTranslation();

  return (
    <SectionCard
      icon={<IconKey size={20} />}
      title={translation("profile.txtKeyringList", "Keyring List")}
      open={keyrings.open}
      loading={keyrings.loading}
      onToggle={keyrings.toggle}
    >
      <DashedAddButton onClick={keyrings.startAdd}>
        {translation("profile.btnAddNewKeyring", "Add Keyring Category")}
      </DashedAddButton>

      {keyrings.items.length > 0 && (
        <SearchInput
          value={keyrings.searchQuery}
          onChange={keyrings.setSearchQuery}
          placeholder={translation(
            "profile.placeholderSearchKeyrings",
            "Search keyring categories or keys...",
          )}
        />
      )}

      {keyrings.loading ? (
        <div className="flex justify-center items-center py-4">
          <Loader size="sm" color="white" />
        </div>
      ) : keyrings.filtered.length > 0 ? (
        <div className="glass-list" style={{ maxHeight: 288 }}>
          {keyrings.filtered.map((cat, idx) => {
            const catId = cat.keyring_category_id || cat._id || String(idx);
            return (
              <KeyringItem
                key={catId}
                cat={cat}
                deleting={keyrings.deletingId === catId}
                onEdit={() => keyrings.startEdit(cat)}
                onDelete={() => keyrings.startDelete(cat)}
              />
            );
          })}
        </div>
      ) : (
        <Text size="xs" ta="center" py={8} className="profile-sub">
          {keyrings.searchQuery
            ? translation(
                "profile.txtNoKeyringsFound",
                "No matching keyring categories found.",
              )
            : translation(
                "profile.txtNoKeyringsCreated",
                "No keyring categories created yet.",
              )}
        </Text>
      )}
    </SectionCard>
  );
}

// ---------- Modals ----------
export function KeyringModal({ form }: { form: UseKeyrings["form"] }) {
  const { translation } = useTranslation();

  return (
    <Modal
      opened={form.opened}
      onClose={form.close}
      classNames={glassModal}
      title={
        <Text fw={700} size="md">
          {form.editingId
            ? translation(
                "profile.modalTitleEditKeyring",
                "Edit Keyring Category",
              )
            : translation(
                "profile.modalTitleAddKeyring",
                "Add Keyring Category",
              )}
        </Text>
      }
      radius="lg"
      size="md"
      centered
    >
      <Stack gap="md">
        <TextInput
          label={translation("profile.labelCategoryName", "Category Name")}
          placeholder={translation(
            "profile.placeholderCategoryName",
            "e.g. ByHUB Passwords, Personal Keys",
          )}
          className="mt-2"
          size="sm"
          required
          value={form.categoryName}
          onChange={(e) => form.setCategoryName(e.currentTarget.value)}
        />

        <div className="glass-row">
          <Group justify="space-between" align="center" wrap="nowrap">
            <Group gap="xs" wrap="nowrap">
              <IconShieldLock size={18} />
              <div>
                <Text size="xs" fw={600}>
                  {translation(
                    "profile.labelEnable2FA",
                    "Enable 2FA Protection",
                  )}
                </Text>
                <Text size="xs" className="profile-sub">
                  {translation(
                    "profile.descEnable2FA",
                    "Require OTP verification before editing or deleting",
                  )}
                </Text>
              </div>
            </Group>
            <Switch
              size="sm"
              color="indigo"
              checked={form.is2fa}
              classNames={{
                track: "twofa-switch-track",
                thumb: "twofa-switch-thumb",
              }}
              onChange={(e) => form.setIs2fa(e.currentTarget.checked)}
            />
          </Group>
        </div>

        {Boolean(form.editingId && form.initial2fa) && (
          <div className="glass-row">
            <Stack gap={6}>
              <Group gap="xs">
                <IconLock size={16} />
                <Text size="xs" fw={700}>
                  {translation("profile.lblEnterOtpToUpdate", "Enter 2FA OTP")}
                </Text>
              </Group>
              <Text size="xs" className="profile-sub">
                {translation(
                  "profile.descEnterOtpToUpdate",
                  "Enter the verification code from your authenticator app to authorize changes.",
                )}
              </Text>
              <TextInput
                placeholder={translation(
                  "profile.placeholderUpdateOtp",
                  "Enter 6-digit code...",
                )}
                size="xs"
                maxLength={6}
                value={form.updateOtp}
                onChange={(e) =>
                  form.setUpdateOtp(e.currentTarget.value.trim())
                }
              />
            </Stack>
          </div>
        )}

        <Divider
          label={translation(
            "profile.dividerCategoryPasswords",
            "Category Passwords (Key & Value)",
          )}
          labelPosition="center"
        />

        <Button
          size="xs"
          variant="light"
          color="white"
          leftSection={<IconPlus size={14} />}
          onClick={form.addPair}
        >
          {translation(
            "profile.btnAddMorePasswords",
            "Add More Password Key-Value",
          )}
        </Button>

        {form.pairs.length > 1 && (
          <SearchInput
            value={form.modalSearch}
            onChange={form.setModalSearch}
            placeholder={translation(
              "profile.placeholderSearchModalKeys",
              "Filter password keys...",
            )}
          />
        )}

        <div className="glass-list" style={{ maxHeight: 224 }}>
          {form.filteredPairs.map(({ pair, index }) => (
            <div key={index} className="glass-row glass-row-flex">
              <TextInput
                placeholder={translation(
                  "profile.placeholderPasswordKey",
                  "Key (e.g. easy password)",
                )}
                size="xs"
                className="flex-1"
                value={pair.key}
                onChange={(e) =>
                  form.changePair(index, "key", e.currentTarget.value)
                }
              />
              <PasswordInput
                placeholder={translation(
                  "profile.placeholderPasswordValue",
                  "Value / Hash",
                )}
                size="xs"
                className="flex-1"
                value={pair.value}
                onChange={(e) =>
                  form.changePair(index, "value", e.currentTarget.value)
                }
              />
              <ActionIcon
                size="sm"
                color="red.3"
                variant="subtle"
                disabled={form.pairs.length === 1 && !pair.key && !pair.value}
                onClick={() => form.removePair(index)}
                title="Remove Key-Value"
              >
                <IconTrash size={14} />
              </ActionIcon>
            </div>
          ))}
        </div>

        <Group justify="flex-end" gap="xs" mt="sm">
          <Button variant="default" size="xs" onClick={form.close}>
            {translation("profile.btnCancel", "Cancel")}
          </Button>
          <Button
            size="xs"
            color="indigo"
            loading={form.submitting}
            onClick={form.save}
          >
            {form.editingId
              ? translation("profile.btnUpdateCategory", "Update Category")
              : translation("profile.btnSaveCategory", "Save Category")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

export function OtpModal({ otp }: { otp: UseKeyrings["otp"] }) {
  const { translation } = useTranslation();

  return (
    <Modal
      opened={otp.opened}
      onClose={otp.close}
      classNames={glassModal}
      title={
        <Group gap="xs">
          <IconShieldLock size={18} />
          <Text fw={700} size="md">
            {translation("profile.modalTitle2FAAuth", "2FA Security Check")}
          </Text>
        </Group>
      }
      radius="lg"
      size="sm"
      centered
    >
      <Stack gap="md" align="center" py="xs">
        <Text size="sm" ta="center" className="profile-sub">
          {translation(
            "profile.msgEnter2FAOtp",
            "This category is protected with Two-Factor Authentication. Please enter your verification code to proceed.",
          )}
        </Text>

        <PinInput
          length={6}
          size="sm"
          type="number"
          autoFocus
          value={otp.value}
          onChange={otp.setValue}
          disabled={otp.verifying}
        />

        <Group justify="flex-end" gap="xs" w="100%" mt="sm">
          <Button variant="default" size="xs" onClick={otp.close}>
            {translation("profile.btnCancel", "Cancel")}
          </Button>
          <Button
            size="xs"
            color="indigo"
            loading={otp.verifying}
            disabled={otp.value.length < 4}
            onClick={otp.submit}
          >
            {translation("profile.btnVerifyAndProceed", "Verify & Proceed")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

export function QrModal({ qr }: { qr: UseKeyrings["qr"] }) {
  const { translation } = useTranslation();

  const copySecret = () => {
    navigator.clipboard.writeText(qr.secret);
    notifications.show({
      title: "",
      message: translation(
        "profile.notiSecretCopied",
        "Secret key copied to clipboard!",
      ),
      color: "blue",
      icon: <IconCopy size={14} />,
    });
  };

  return (
    <Modal
      opened={qr.opened}
      onClose={qr.close}
      classNames={glassModal}
      title={
        <Group gap="xs">
          <IconShieldLock size={20} />
          <Text fw={700} size="md">
            {translation(
              "profile.modalTitle2FASetup",
              "Set Up Two-Factor Authentication",
            )}
          </Text>
        </Group>
      }
      radius="lg"
      size="md"
      centered
    >
      <Stack gap="md" align="center" py="xs">
        <Text size="sm" ta="center" className="profile-sub">
          {translation(
            "profile.txtScanAuthenticatorInstruction",
            "Scan this QR code using our authenticator app, Google Authenticator, or any TOTP-compatible app to generate your security codes.",
          )}
        </Text>

        <div className="qr-box">
          {qr.secret && (
            <QRCodeSVG
              value={`otpauth://totp/Ukrchat:${encodeURIComponent(
                qr.name || "Keyring",
              )}?secret=${qr.secret}&issuer=Ukrchat`}
              size={190}
              level="M"
              includeMargin
            />
          )}
        </div>

        <div className="glass-row w-full">
          <Text size="xs" fw={600} mb={4} ta="center" className="profile-sub">
            {translation(
              "profile.lblSecretKeyManual",
              "Can't scan? Enter this code manually:",
            )}
          </Text>
          <Group justify="center" gap="xs">
            <Text
              size="xs"
              fw={700}
              className="font-mono tracking-wider break-all profile-title"
            >
              {qr.secret}
            </Text>
            <Tooltip
              label={translation(
                "profile.tooltipCopySecret",
                "Copy Secret Key",
              )}
              withArrow
            >
              <ActionIcon
                size="sm"
                variant="light"
                color="white"
                onClick={copySecret}
              >
                <IconCopy size={14} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </div>

        <Button
          fullWidth
          color="indigo"
          size="sm"
          radius="md"
          mt="xs"
          onClick={qr.close}
        >
          {translation("profile.btnDone2FASetup", "I've Saved This Code")}
        </Button>
      </Stack>
    </Modal>
  );
}

// ---------- Footer ----------
const LINKS = [
  { path: "/privacy", key: "profile.txtPrivacy", label: "Privacy" },
  { path: "/help", key: "profile.txtHelpSupport", label: "Help & Support" },
  { path: "/about", key: "profile.txtAbout", label: "About" },
];

export function FooterLinks({
  isAnySectionOpen,
}: {
  isAnySectionOpen: boolean;
}) {
  const navigate = useNavigate();
  const { translation } = useTranslation();

  const buttons = LINKS.map((l) => (
    <button
      key={l.path}
      onClick={() => navigate(l.path)}
      className="profile-link"
    >
      {translation(l.key, l.label)}
    </button>
  ));

  return (
    <>
      {/* desktop */}
      <div className="mt-auto pt-6 hidden md:flex justify-center items-center gap-6">
        {buttons}
      </div>

      {/* mobile: sticks to the bottom until a section is opened */}
      <div
        className={`md:hidden flex justify-center items-center gap-6 transition-all duration-200 ${
          isAnySectionOpen
            ? "mt-8 pb-4 relative"
            : "fixed bottom-16.25 left-0 right-0 py-2 z-10 profile-footer-fixed"
        }`}
      >
        {buttons}
      </div>
    </>
  );
}
