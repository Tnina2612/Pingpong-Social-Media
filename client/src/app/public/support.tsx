import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  KeyRound,
  LifeBuoy,
  MessageCircle,
  MessagesSquare,
  Mic2,
  Search,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AuthFooter, AuthHeader } from "@/components/authentication/signup-form";
import { useDocumentTitle } from "@/hooks";

const helpTopics = [
  {
    category: "Account access",
    question: "I did not receive my verification code",
    answer:
      "Verification codes expire after five minutes. Check your spam folder, confirm that you entered the right email address, and wait at least 60 seconds before requesting another code. For privacy, Pingpong returns the same resend response whether or not an account exists.",
    keywords: "otp email verify verification code resend signup register",
  },
  {
    category: "Account access",
    question: "How do I reset my password?",
    answer:
      "Open the password-reset page, enter your account email, and use the one-time code sent to that address. The code expires after five minutes. A successful reset invalidates the stored refresh session, so you will need to sign in again.",
    keywords: "forgot password reset login otp email",
  },
  {
    category: "Account access",
    question: "Can I sign in with Google?",
    answer:
      "Yes. The sign-in and sign-up screens support Google authentication using your Google email and profile. If an account with the same email already exists, Pingpong links the Google identity to that account.",
    keywords: "google oauth login signup account link",
  },
  {
    category: "Profile & feed",
    question: "How do I update my profile?",
    answer:
      "Open your profile and choose Edit profile. You can change your username, biography, and avatar URL. Avatar URLs are loaded from their external host, so only use an image location you trust.",
    keywords: "profile username bio avatar edit photo",
  },
  {
    category: "Profile & feed",
    question: "How are my interests used?",
    answer:
      "You select at least three interests during onboarding. Pingpong stores them on your profile and uses them to initialize feed personalization. The current web interface does not yet provide a settings control for changing or resetting those interests later.",
    keywords: "interests onboarding categories feed personalization settings",
  },
  {
    category: "Profile & feed",
    question: "Why is my post pending or rejected?",
    answer:
      "New posts are processed by automated systems that check text for toxicity and images for explicit content before publication. These systems can make mistakes. The current product does not yet include an in-app moderation appeal workflow.",
    keywords: "post pending rejected moderation toxic nsfw appeal",
  },
  {
    category: "Posts & uploads",
    question: "Why did my upload disappear?",
    answer:
      "An upload remains temporary until it is attached to a post or channel message. Unused temporary uploads are cleaned up after about five minutes. Upload the file again if the draft was left open too long or the attachment was never submitted.",
    keywords: "upload attachment image video audio file disappeared temporary cloudinary",
  },
  {
    category: "Posts & uploads",
    question: "Can I delete a post or message?",
    answer:
      "The server has deletion endpoints for posts and messages, but the audited web interface does not currently expose complete deletion controls. Direct-message deletion clears message text while retaining a deleted record; channel-message deletion currently retains content and marks the record deleted.",
    keywords: "delete remove post direct message dm channel content",
  },
  {
    category: "Messages & communities",
    question: "Why can’t I access or send to a channel?",
    answer:
      "You must be a member of the channel’s community and have the required role permissions. Muted members cannot send messages. A community owner or moderator may also remove or ban members.",
    keywords: "channel server community permission role muted banned send message",
  },
  {
    category: "Messages & communities",
    question: "Who can read my messages?",
    answer:
      "Direct messages are limited to the conversation participants. Channel messages are available to authorized members of that community. Pingpong does not claim that messages or live rooms are end-to-end encrypted.",
    keywords: "privacy direct messages channel read encrypted e2e",
  },
  {
    category: "Voice & video",
    question: "My microphone, camera, or screen share is not working",
    answer:
      "Allow the requested browser permission, confirm that the correct device is selected in your operating system, and check whether another application is using it. Leave and rejoin the room after changing permissions. Screen sharing also requires a browser-provided display-selection prompt.",
    keywords: "microphone mic camera video screen share permission browser webrtc",
  },
  {
    category: "Voice & video",
    question: "Are live rooms recorded or end-to-end encrypted?",
    answer:
      "The audited implementation relays media through Pingpong’s Mediasoup server and does not implement live recording or application-layer end-to-end encryption. Preview labels should not be treated as a recording or encryption guarantee.",
    keywords: "recording rec encrypted encryption e2e live room mediasoup",
  },
  {
    category: "Privacy & security",
    question: "How do I secure a session on a shared device?",
    answer:
      "Log out when you finish. Logout invalidates the stored refresh token, clears the refresh cookie, disconnects live sockets, and clears Pingpong authentication state from the browser. You can also clear site data in your browser settings.",
    keywords: "logout sign out shared device session token cookie local storage security",
  },
  {
    category: "Privacy & security",
    question: "Can I export or delete my account?",
    answer:
      "You can permanently delete your account from Settings & Preferences by opening the Danger Zone and entering the displayed confirmation phrase. Pingpong does not currently provide self-service data export; use the contact details on this page once the operator supplies them.",
    keywords: "delete account export download data privacy request rights",
  },
] as const;

const categories = [
  { label: "Account access", icon: KeyRound, color: "text-[#3525cd]", surface: "bg-[#e5eeff]" },
  { label: "Profile & feed", icon: UserRound, color: "text-[#005338]", surface: "bg-[#dff5eb]" },
  { label: "Posts & uploads", icon: Upload, color: "text-[#ae3115]", surface: "bg-[#fff0ec]" },
  {
    label: "Messages & communities",
    icon: MessagesSquare,
    color: "text-[#4f46e5]",
    surface: "bg-[#eeeefe]",
  },
  { label: "Voice & video", icon: Mic2, color: "text-[#005338]", surface: "bg-[#e6f4ef]" },
  {
    label: "Privacy & security",
    icon: ShieldCheck,
    color: "text-[#0b1c30]",
    surface: "bg-[#eff4ff]",
  },
] as const;

export const Support = () => {
  const [query, setQuery] = useState("");

  useDocumentTitle("Support");

  const filteredTopics = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return helpTopics;

    return helpTopics.filter((topic) =>
      `${topic.category} ${topic.question} ${topic.answer} ${topic.keywords}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query]);

  const selectCategory = (category: string) => {
    setQuery(category);
    requestAnimationFrame(() => {
      document.getElementById("answers")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <div className="min-h-screen bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30] selection:bg-[#e2dfff] selection:text-[#0f0069]">
      <AuthHeader />

      <main className="pt-16">
        <section className="relative overflow-hidden border-b border-[#dce9ff] px-5 py-14 sm:px-8 sm:py-20">
          <div className="pointer-events-none absolute -top-44 left-1/2 h-[28rem] w-[52rem] -translate-x-1/2 rounded-full bg-linear-to-r from-[#3525cd]/15 via-[#fd6a49]/10 to-[#005338]/15 blur-3xl" />
          <div className="relative mx-auto max-w-4xl text-center">
            <Link
              className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#e5eeff] px-3 py-1.5 text-[12px] font-semibold text-[#3525cd] transition-colors hover:bg-[#d3e4fe]"
              to="/"
            >
              <MessageCircle className="size-4" />
              Pingpong support
            </Link>
            <h1 className="text-[40px] leading-[46px] font-bold tracking-[-0.03em] sm:text-[56px] sm:leading-[62px]">
              How can we help?
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-7 text-[#464555]">
              Find answers for accounts, profiles, posts, messaging, communities, and live rooms.
            </p>

            <label className="relative mx-auto mt-8 block max-w-2xl text-left">
              <span className="sr-only">Search support topics</span>
              <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-[#777587]" />
              <input
                autoComplete="off"
                className="w-full rounded-2xl border border-[#dce9ff] bg-white py-4 pr-5 pl-13 text-[15px] text-[#0b1c30] shadow-[0_12px_35px_rgba(11,28,48,0.08)] outline-none placeholder:text-[#777587] focus:border-[#4f46e5] focus:ring-4 focus:ring-[#e2dfff]"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search verification, uploads, voice, privacy…"
                type="search"
                value={query}
              />
            </label>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(({ label, icon: Icon, color, surface }) => (
              <button
                className="group flex items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525cd]"
                key={label}
                onClick={() => selectCategory(label)}
                type="button"
              >
                <span
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${surface}`}
                >
                  <Icon className={`size-5 ${color}`} />
                </span>
                <span className="min-w-0 flex-1 text-[15px] font-bold">{label}</span>
                <ArrowRight className="size-4 text-[#777587] transition-transform group-hover:translate-x-1 group-hover:text-[#3525cd]" />
              </button>
            ))}
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
            <section className="scroll-mt-24" id="answers">
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.09em] text-[#777587] uppercase">
                    Support library
                  </p>
                  <h2 className="mt-1 text-[28px] leading-9 font-bold tracking-[-0.02em]">
                    Common questions
                  </h2>
                </div>
                <p aria-live="polite" className="text-[13px] text-[#777587]">
                  {filteredTopics.length} {filteredTopics.length === 1 ? "answer" : "answers"}
                </p>
              </div>

              {filteredTopics.length > 0 ? (
                <div className="space-y-3">
                  {filteredTopics.map((topic) => (
                    <details
                      className="group overflow-hidden rounded-2xl border border-[#dce9ff] bg-white shadow-sm open:border-[#c6c0ff]"
                      key={topic.question}
                    >
                      <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 marker:hidden sm:px-6">
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-bold tracking-[0.07em] text-[#777587] uppercase">
                            {topic.category}
                          </span>
                          <span className="mt-1 block text-[16px] font-bold text-[#0b1c30]">
                            {topic.question}
                          </span>
                        </span>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#eff4ff] text-[#464555]">
                          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                        </span>
                      </summary>
                      <div className="border-t border-[#dce9ff] px-5 py-4 text-[14px] leading-6 text-[#464555] sm:px-6">
                        {topic.answer}
                      </div>
                    </details>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#c7c4d8] bg-white px-6 py-12 text-center">
                  <CircleHelp className="mx-auto size-8 text-[#777587]" />
                  <h3 className="mt-3 text-[17px] font-bold">No matching support topic</h3>
                  <p className="mt-1 text-[14px] text-[#777587]">
                    Try a shorter search or browse one of the categories above.
                  </p>
                  <button
                    className="mt-4 rounded-full bg-[#e5eeff] px-4 py-2 text-[13px] font-semibold text-[#3525cd]"
                    onClick={() => setQuery("")}
                    type="button"
                  >
                    Clear search
                  </button>
                </div>
              )}
            </section>

            <aside className="space-y-4 lg:sticky lg:top-24">
              <section className="rounded-2xl bg-[#0b1c30] p-6 text-[#dce9ff] shadow-sm">
                <LifeBuoy className="size-7 text-[#ffb4a3]" />
                <h2 className="mt-4 text-[20px] font-bold text-white">Need more help?</h2>
                <p className="mt-2 text-[14px] leading-6">
                  Can&apos;t find what you need in the guides? Reach out directly by email and
                  include the page or feature you were using:
                </p>
                <p className="mt-4 rounded-xl bg-white/10 px-4 py-3 text-[14px] font-semibold text-white">
                  <a
                    className="break-all underline decoration-white/40 underline-offset-4 hover:text-[#ffb4a3]"
                    href="mailto:tranthienphuc123456789@gmail.com"
                  >
                    tranthienphuc123456789@gmail.com
                  </a>
                </p>
                <p className="mt-4 text-[12px] leading-5 text-[#aebcdf]">
                  Never send your password, one-time code, access token, or refresh token to
                  support.
                </p>
              </section>

              <section className="rounded-2xl bg-[#eff4ff] p-5">
                <h2 className="text-[16px] font-bold">Quick actions</h2>
                <nav aria-label="Support quick actions" className="mt-3 space-y-1">
                  {[
                    ["Sign in", "/login"],
                    ["Reset password", "/reset-password"],
                    ["Create an account", "/signup"],
                    ["Privacy Policy", "/privacy-policy"],
                    ["Terms of Service", "/terms-of-service"],
                  ].map(([label, path]) => (
                    <Link
                      className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold text-[#464555] transition-colors hover:bg-white hover:text-[#3525cd]"
                      key={path}
                      to={path}
                    >
                      {label}
                      <ArrowRight className="size-4" />
                    </Link>
                  ))}
                </nav>
              </section>
            </aside>
          </div>
        </section>
      </main>

      <AuthFooter />
    </div>
  );
};
