import "./profile.css";
import { Stack } from "@mantine/core";
import { Outlet, useLocation } from "react-router";

import {
  useAccountDetails,
  useKeyrings,
  useProfileAvatar,
  useTags,
} from "./profile.hooks";
import {
  AccountDetailsSection,
  FooterLinks,
  KeyringModal,
  KeyringSection,
  OtpModal,
  ProfileHeader,
  QrModal,
  TagsSection,
} from "./profile.components";

const SUB_ROUTES = ["/privacy", "/help", "/about"];

const Profile = () => {
  const location = useLocation();

  const avatar = useProfileAvatar();
  const account = useAccountDetails();
  const tags = useTags();
  const keyrings = useKeyrings();

  if (SUB_ROUTES.includes(location.pathname)) {
    return (
      <div className="w-full px-1 h-full">
        <div className="profile-panel profile-panel-scroll w-full md:w-7/12 p-4 sm:p-6">
          <Outlet />
        </div>
      </div>
    );
  }

  const isAnySectionOpen = account.open || tags.open || keyrings.open;

  return (
    <div className="w-full px-1 h-full">
      <div className="flex flex-col md:flex-row h-full overflow-hidden">
        <div className="profile-panel w-full md:w-7/12">
          <div className="profile-scroll">
            <Stack gap="lg" className="w-full">
              <ProfileHeader
                fileInputRef={avatar.fileInputRef}
                onFileChange={avatar.handleFileChange}
                onPickFile={avatar.openPicker}
                uploading={avatar.uploading}
                profileImage={avatar.profileImage}
                userInitials={avatar.userInitials}
                displayName={account.savedDisplayName}
                username={avatar.username}
              />

              <div className="w-full space-y-3">
                <AccountDetailsSection account={account} />
                <TagsSection tags={tags} />
                <KeyringSection keyrings={keyrings} />
              </div>
            </Stack>

            <FooterLinks isAnySectionOpen={isAnySectionOpen} />
          </div>
        </div>
      </div>

      <KeyringModal form={keyrings.form} />
      <OtpModal otp={keyrings.otp} />
      <QrModal qr={keyrings.qr} />
    </div>
  );
};

export default Profile;
