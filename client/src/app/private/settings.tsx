import {
  AtSign,
  BadgeCheck,
  BellRing,
  BookOpenText,
  ChevronRight,
  CircleHelp,
  FileText,
  KeyRound,
  Link2,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  MessageCircleMore,
  Mic2,
  PlugZap,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { EditProfileDialog } from "@/components/profile";
import { useLogout } from "@/services/auth";
import { useCurrentUserProfile } from "@/services/profile";

const navigation = [
  { id: "account", label: "Account & Security", icon: ShieldCheck },
  { id: "profile", label: "Profile & Identity", icon: BadgeCheck },
  { id: "notifications", label: "Notifications & Audio", icon: BellRing },
  { id: "privacy", label: "Privacy & Messages", icon: LockKeyhole },
  { id: "connections", label: "Connected Apps", icon: PlugZap },
  { id: "legal", label: "Legal & Support", icon: BookOpenText },
] as const;

type NavigationId = (typeof navigation)[number]["id"];

type SectionHeadingProps = {
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
};

const SectionHeading = ({ title, description, icon: Icon }: SectionHeadingProps) => (
  <div className="flex items-start gap-3">
    {Icon && (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e5eeff] text-[#3525cd]">
        <Icon className="size-5" />
      </span>
    )}
    <div>
      <h2 className="text-[20px] leading-7 font-bold tracking-[-0.01em]">{title}</h2>
      <p className="mt-0.5 text-[13px] leading-[18px] text-[#777587]">{description}</p>
    </div>
  </div>
);

type SettingsLinkProps = {
  title: string;
  description: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "primary" | "green" | "coral";
};

const toneClasses = {
  primary: "bg-[#e5eeff] text-[#3525cd]",
  green: "bg-[#e6f4ef] text-[#005338]",
  coral: "bg-[#fff0ec] text-[#ae3115]",
};

const SettingsLink = ({
  title,
  description,
  to,
  icon: Icon,
  tone = "primary",
}: SettingsLinkProps) => (
  <Link
    className="group flex items-center gap-3 rounded-xl bg-[#eff4ff] p-3 transition-colors hover:bg-[#e5eeff]"
    to={to}
  >
    <span
      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${toneClasses[tone]}`}
    >
      <Icon className="size-5" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[14px] font-bold text-[#0b1c30]">{title}</span>
      <span className="mt-0.5 block text-[12px] leading-4 text-[#777587]">{description}</span>
    </span>
    <ChevronRight className="size-4 shrink-0 text-[#777587] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3525cd]" />
  </Link>
);

export const SettingsPage = () => {
  const { data: profile, isLoading: profileLoading } = useCurrentUserProfile();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const [activeSection, setActiveSection] = useState<NavigationId>("account");
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const goToSection = (id: NavigationId) => {
    setActiveSection(id);
    document
      .getElementById(`settings-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const memberSince = profile?.createdAt
    ? new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(
        new Date(profile.createdAt),
      )
    : null;

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#f8f9ff] [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
      <div className="relative mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-5 lg:px-8">
        <div className="pointer-events-none absolute top-0 right-1/4 -z-0 size-80 rounded-full bg-[#e2dfff]/40 blur-3xl" />
        <div className="pointer-events-none absolute top-28 left-10 -z-0 size-64 rounded-full bg-[#ffdad2]/30 blur-3xl" />

        <header className="relative z-10 mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <nav className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-[#777587] uppercase">
              <span>Account</span>
              <ChevronRight className="size-3.5" />
              <span className="font-bold text-[#3525cd]">General settings</span>
            </nav>
            <h1 className="mt-1 text-[28px] leading-9 font-bold tracking-[-0.02em] sm:text-[32px] sm:leading-10">
              Settings &amp; Preferences
            </h1>
            <p className="mt-1.5 text-[14px] leading-[22px] text-[#464555]">
              Manage your Pingpong identity, account access, privacy shortcuts, and support options.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-semibold text-[#464555] shadow-sm">
            <span className="size-2 rounded-full bg-[#006e4b]" />
            Signed in as <span className="text-[#0b1c30]">@{profile?.username || "member"}</span>
          </div>
        </header>

        <div className="relative z-10 grid grid-cols-1 items-start gap-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
          <aside className="lg:sticky lg:top-4">
            <div className="rounded-2xl bg-white p-2 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)]">
              <nav
                aria-label="Settings sections"
                className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col [&::-webkit-scrollbar]:hidden"
              >
                {navigation.map(({ id, label, icon: Icon }) => {
                  const selected = activeSection === id;
                  return (
                    <button
                      aria-current={selected ? "page" : undefined}
                      className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-[14px] font-semibold transition-all lg:w-full ${
                        selected
                          ? "bg-[#3525cd] text-white shadow-sm shadow-[#3525cd]/20"
                          : "text-[#464555] hover:bg-[#eff4ff] hover:text-[#0b1c30]"
                      }`}
                      key={id}
                      onClick={() => goToSection(id)}
                      type="button"
                    >
                      <Icon className="size-[18px] shrink-0" />
                      <span>{label}</span>
                      {selected && (
                        <span className="ml-auto hidden size-1.5 rounded-full bg-white lg:block" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="mt-3 rounded-2xl bg-[#eff4ff] p-4">
              <p className="text-[14px] font-bold">Need a hand?</p>
              <p className="mt-1 text-[12px] leading-4 text-[#777587]">
                Find account, privacy, upload, messaging, and live-room guidance.
              </p>
              <Link
                className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#3525cd] hover:underline"
                to="/support"
              >
                <CircleHelp className="size-4" /> Open Support
              </Link>
            </div>

            <button
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#ae3115] shadow-sm transition-colors hover:bg-[#fff0ec] disabled:cursor-wait disabled:opacity-60"
              disabled={isLoggingOut}
              onClick={() => logout()}
              type="button"
            >
              {isLoggingOut ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}
              {isLoggingOut ? "Logging out…" : "Log out"}
            </button>
          </aside>

          <main className="flex min-w-0 flex-col gap-5">
            <section
              className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-6 lg:p-8"
              id="settings-account"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <SectionHeading
                  description="Your core sign-in details and account access shortcuts."
                  title="Account Credentials"
                />
                {memberSince && (
                  <span className="w-fit rounded-full bg-[#dce9ff] px-2.5 py-1 text-[11px] font-semibold text-[#464555]">
                    Member since {memberSince}
                  </span>
                )}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="flex flex-col justify-between rounded-xl bg-[#eff4ff] p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold tracking-[0.08em] text-[#777587] uppercase">
                        Sign-in email
                      </span>
                      <Mail className="size-4 text-[#3525cd]" />
                    </div>
                    <p className="mt-2 truncate text-[16px] font-bold">
                      {profileLoading ? "Loading account…" : profile?.email || "Email unavailable"}
                    </p>
                    <p className="mt-1 line-clamp-1 text-[12px] leading-4 text-[#777587]">
                      Used for sign-in, verification, and password recovery.
                    </p>
                  </div>
                  <Link
                    className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[13px] font-semibold shadow-sm transition-colors hover:bg-[#dce9ff]"
                    to="/support"
                  >
                    <CircleHelp className="size-4" /> Email help
                  </Link>
                </div>

                <div className="flex flex-col justify-between rounded-xl bg-[#eff4ff] p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold tracking-[0.08em] text-[#777587] uppercase">
                        Public handle
                      </span>
                      <span className="rounded-full bg-[#e2dfff] px-2 py-0.5 text-[10px] font-bold text-[#3525cd]">
                        Profile identity
                      </span>
                    </div>
                    <p className="mt-2 truncate text-[20px] font-bold">
                      @{profile?.username || "member"}
                    </p>
                    <p className="mt-1 line-clamp-1 text-[12px] leading-4 text-[#777587]">
                      Appears on your posts, profile, and messages.
                    </p>
                  </div>
                  <button
                    className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[13px] font-semibold shadow-sm transition-colors hover:bg-[#dce9ff] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!profile}
                    onClick={() => setEditProfileOpen(true)}
                    type="button"
                  >
                    <AtSign className="size-4" /> Edit profile
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-col justify-between gap-4 rounded-xl bg-[#eff4ff] p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#dce9ff] text-[#3525cd]">
                    <KeyRound className="size-5" />
                  </span>
                  <div>
                    <p className="text-[14px] font-bold">Password &amp; sign-in</p>
                    <p className="mt-0.5 text-[12px] leading-4 text-[#777587]">
                      Password changes are verified with a one-time email code.
                    </p>
                  </div>
                </div>
                <Link
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#3525cd] px-4 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-[#3525cd]/20 transition-colors hover:bg-[#4f46e5]"
                  to="/reset-password"
                >
                  <KeyRound className="size-4" /> Update password
                </Link>
              </div>
            </section>

            <section
              className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-6 lg:p-8"
              id="settings-profile"
            >
              <SectionHeading
                description="Control how your public identity appears across the social experience."
                icon={UserRound}
                title="Profile & Identity"
              />

              <div className="mt-5 flex flex-col gap-4 rounded-xl bg-[#eff4ff] p-4 sm:flex-row sm:items-center">
                <img
                  alt="Your profile"
                  className="size-16 rounded-full object-cover ring-4 ring-white"
                  src={profile?.avatar || fallbackAvatar}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px] font-bold">@{profile?.username || "member"}</p>
                  <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-[#464555]">
                    {profile?.bio || "Add a short bio to tell your community more about you."}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold shadow-sm hover:bg-[#dce9ff]"
                    to="/homepage/profile"
                  >
                    View profile
                  </Link>
                  <button
                    className="rounded-full bg-[#3525cd] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#4f46e5] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!profile}
                    onClick={() => setEditProfileOpen(true)}
                    type="button"
                  >
                    Edit
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-[12px] font-semibold tracking-[0.05em] text-[#777587] uppercase">
                  Feed interests
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profile?.selectedCategories?.length ? (
                    profile.selectedCategories.map((category) => (
                      <span
                        className="rounded-full bg-[#e5eeff] px-3 py-1.5 text-[12px] font-semibold text-[#3525cd]"
                        key={category}
                      >
                        {category}
                      </span>
                    ))
                  ) : (
                    <span className="text-[13px] text-[#777587]">No interests are listed yet.</span>
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-4 text-[#777587]">
                  Interest editing is not yet available after onboarding.
                </p>
              </div>
            </section>

            <section
              className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-6 lg:p-8"
              id="settings-notifications"
            >
              <SectionHeading
                description="Shortcuts for alerts, calls, live rooms, and device permissions."
                icon={SlidersHorizontal}
                title="Notifications & Audio"
              />
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SettingsLink
                  description="Review recent social and account activity."
                  icon={BellRing}
                  title="Notification center"
                  to="/homepage"
                />
                <SettingsLink
                  description="Troubleshoot microphone, camera, and room access."
                  icon={Mic2}
                  title="Audio & device help"
                  tone="green"
                  to="/support"
                />
              </div>
              <p className="mt-3 rounded-xl bg-[#f8f9ff] px-4 py-3 text-[12px] leading-5 text-[#777587]">
                Microphone, camera, screen-share, and notification permissions are controlled by
                your browser or operating system.
              </p>
            </section>

            <section
              className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-6 lg:p-8"
              id="settings-privacy"
            >
              <SectionHeading
                description="Review privacy information and jump to your private conversations."
                icon={LockKeyhole}
                title="Privacy & Direct Messages"
              />
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SettingsLink
                  description="Open your one-to-one conversations and message requests."
                  icon={MessageCircleMore}
                  title="Direct messages"
                  to="/homepage/messages"
                />
                <SettingsLink
                  description="See what Pingpong collects and how the service uses it."
                  icon={LockKeyhole}
                  title="Privacy controls & policy"
                  tone="green"
                  to="/privacy-policy"
                />
              </div>
            </section>

            <section
              className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-6 lg:p-8"
              id="settings-connections"
            >
              <SectionHeading
                description="Understand how external sign-in and account connections are handled."
                icon={PlugZap}
                title="Connected Apps"
              />
              <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl bg-[#eff4ff] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#3525cd] shadow-sm">
                    <Link2 className="size-5" />
                  </span>
                  <div>
                    <p className="text-[14px] font-bold">Connection management</p>
                    <p className="mt-1 max-w-2xl text-[12px] leading-4 text-[#777587]">
                      Pingpong supports Google sign-in, but the current app does not provide a
                      self-service page for reviewing or unlinking connected accounts.
                    </p>
                  </div>
                </div>
                <Link
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold shadow-sm hover:bg-[#dce9ff]"
                  to="/support"
                >
                  <CircleHelp className="size-4" /> Get help
                </Link>
              </div>
            </section>

            <section
              className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-6 lg:p-8"
              id="settings-legal"
            >
              <SectionHeading
                description="Policies, product help, and routes for account or data questions."
                icon={BookOpenText}
                title="Legal & Support"
              />
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <SettingsLink
                  description="Rules for using Pingpong."
                  icon={FileText}
                  title="Terms of Service"
                  to="/terms-of-service"
                />
                <SettingsLink
                  description="How information is handled."
                  icon={LockKeyhole}
                  title="Privacy Policy"
                  tone="green"
                  to="/privacy-policy"
                />
                <SettingsLink
                  description="Answers and troubleshooting."
                  icon={CircleHelp}
                  title="Support Center"
                  tone="coral"
                  to="/support"
                />
              </div>

              <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl bg-[#fff7f5] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[14px] font-bold">Account data requests</p>
                  <p className="mt-1 text-[12px] leading-4 text-[#777587]">
                    Self-service account deletion and data export are not currently available. See
                    Support for the latest request guidance.
                  </p>
                </div>
                <Link
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#ae3115] shadow-sm hover:bg-[#ffdad2]"
                  to="/support"
                >
                  <CircleHelp className="size-4" /> Request guidance
                </Link>
              </div>

              <div className="mt-4 flex flex-col justify-between gap-4 border-t border-[#dce9ff] pt-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[14px] font-bold">End this browser session</p>
                  <p className="mt-1 text-[12px] leading-4 text-[#777587]">
                    Log out to disconnect live services and clear local authentication state.
                  </p>
                </div>
                <button
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#ae3115] px-5 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-[#ae3115]/20 transition-colors hover:bg-[#8c1900] disabled:cursor-wait disabled:opacity-60"
                  disabled={isLoggingOut}
                  onClick={() => logout()}
                  type="button"
                >
                  {isLoggingOut ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}
                  {isLoggingOut ? "Logging out…" : "Log out of Pingpong"}
                </button>
              </div>
            </section>
          </main>
        </div>
      </div>

      {editProfileOpen && profile && (
        <EditProfileDialog onClose={() => setEditProfileOpen(false)} profile={profile} />
      )}
    </div>
  );
};

export default SettingsPage;
