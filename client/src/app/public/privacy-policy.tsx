import { ArrowUpRight, CheckCircle2, Cookie, MessageCircle, ShieldCheck } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthFooter, AuthHeader } from "@/components/authentication/signup-form";
import { useDocumentTitle } from "@/hooks";
import { useStorageNotice } from "@/hooks/useStorageNotice";

const sections = [
  { id: "scope", label: "Scope" },
  { id: "information", label: "Information we collect" },
  { id: "sources", label: "Sources" },
  { id: "uses", label: "How we use information" },
  { id: "automation", label: "Automation & profiling" },
  { id: "sharing", label: "How information is shared" },
  { id: "storage", label: "Storage & retention" },
  { id: "cookies", label: "Browser storage" },
  { id: "security", label: "Security" },
  { id: "controls", label: "Your controls" },
  { id: "rights", label: "Privacy rights" },
  { id: "children", label: "Children" },
  { id: "transfers", label: "International transfers" },
  { id: "changes", label: "Policy changes" },
  { id: "contact", label: "Contact" },
] as const;

function PolicySection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 border-t border-[#dce9ff] py-9 first:border-0 first:pt-0"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e5eeff] text-[12px] font-bold text-[#3525cd]">
          {number}
        </span>
        <h2 className="text-[22px] leading-8 font-bold tracking-[-0.015em] text-[#0b1c30]">
          {title}
        </h2>
      </div>
      <div className="space-y-4 text-[15px] leading-7 text-[#464555]">{children}</div>
    </section>
  );
}

function DataGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#f8f9ff] p-5">
      <h3 className="mb-2 text-[16px] font-bold text-[#0b1c30]">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

const policyList = (items: string[]) => (
  <ul className="space-y-2 pl-1">
    {items.map((item) => (
      <li className="flex gap-3" key={item}>
        <CheckCircle2 className="mt-1 size-4 shrink-0 text-[#005338]" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export const PrivacyPolicy = () => {
  const { hash } = useLocation();
  const openStorageDetails = useStorageNotice((state) => state.openDetails);

  useEffect(() => {
    // Links such as the cookie notice's "/privacy-policy#cookies" arrive before this lazy
    // route renders, so the browser cannot scroll to the section on its own.
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  useDocumentTitle("Privacy Policy");

  return (
    <div className="min-h-screen bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30] selection:bg-[#e2dfff] selection:text-[#0f0069]">
      <AuthHeader />

      <main className="pt-16">
        <section className="relative overflow-hidden border-b border-[#dce9ff] px-5 py-14 sm:px-8 sm:py-20">
          <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[46rem] -translate-x-1/2 rounded-full bg-linear-to-r from-[#3525cd]/15 via-[#005338]/10 to-[#fd6a49]/15 blur-3xl" />
          <div className="relative mx-auto max-w-5xl">
            <Link
              className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#e5eeff] px-3 py-1.5 text-[12px] font-semibold text-[#3525cd] transition-colors hover:bg-[#d3e4fe]"
              to="/"
            >
              <MessageCircle className="size-4" />
              Pingpong legal
            </Link>
            <div className="grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <h1 className="max-w-3xl text-[40px] leading-[46px] font-bold tracking-[-0.03em] text-[#0b1c30] sm:text-[56px] sm:leading-[62px]">
                  Privacy Policy
                </h1>
                <p className="mt-5 max-w-2xl text-[16px] leading-7 text-[#464555]">
                  How Pingpong handles account, profile, social, content, messaging, live-media, and
                  personalization information.
                </p>
              </div>
              <div className="rounded-2xl bg-white px-5 py-4 text-[13px] leading-5 text-[#464555] shadow-sm">
                <p className="font-semibold text-[#0b1c30]">Effective date</p>
                <p>December 9, 2026</p>
                <p className="mt-2 font-semibold text-[#0b1c30]">Version</p>
                <p>1.0</p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto grid min-w-0 max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:py-14">
          <aside className="min-w-0 max-w-full lg:sticky lg:top-24 lg:h-fit">
            <nav
              aria-label="Privacy Policy sections"
              className="w-full max-w-full overflow-x-auto rounded-2xl bg-[#eff4ff] p-3 lg:overflow-visible"
            >
              <p className="px-3 pt-2 pb-3 text-[11px] font-bold tracking-[0.08em] text-[#777587] uppercase">
                On this page
              </p>
              <ol className="flex min-w-max gap-1 lg:min-w-0 lg:flex-col">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      className="block rounded-lg px-3 py-2 text-[13px] font-semibold text-[#464555] transition-colors hover:bg-white hover:text-[#3525cd]"
                      href={`#${section.id}`}
                    >
                      {index + 1}. {section.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="min-w-0 overflow-hidden rounded-3xl bg-white px-5 py-8 shadow-sm sm:px-10 sm:py-11 lg:px-14">
            <PolicySection id="scope" number="1" title="Scope and who is responsible">
              <p>
                This Privacy Policy explains how Tran Thien Phuc, an individual operating from Ho
                Chi Minh City, Vietnam (<strong>“Pingpong,” “we,” “us,”</strong> or{" "}
                <strong>“our”</strong>) collects, uses, discloses, and retains personal information
                when you use the Pingpong website, applications, APIs, and related social and
                communication services (the <strong>“Service”</strong>).
              </p>
              <p>
                Tran Thien Phuc is the individual responsible for the practices described here. This
                Policy does not govern third-party services that have their own privacy notices.
              </p>
            </PolicySection>

            <PolicySection id="information" number="2" title="Information we collect">
              <div className="grid gap-4">
                <DataGroup title="Account and authentication information">
                  <p>
                    We process your email address, username, password, account role, activation
                    status, account timestamps, last-seen time, session tokens, and verification or
                    password-reset codes. We store passwords, one-time codes, and refresh tokens in
                    hashed form where the implementation calls for storage.
                  </p>
                  <p>
                    If you use Google sign-in, we receive your Google account identifier, email
                    address, display name, and profile photo from Google. We do not receive your
                    Google password.
                  </p>
                </DataGroup>

                <DataGroup title="Profile, interests, and social graph">
                  <p>
                    We process your username, optional biography and avatar URL, selected interest
                    topics, account creation date, friend requests, accepted friendships, blocks,
                    community memberships, roles, nicknames, mute status, bans, mutual connections,
                    and community ownership.
                  </p>
                </DataGroup>

                <DataGroup title="Posts, files, and communications">
                  <p>
                    We process posts, attachments, comments, likes, reactions, server and channel
                    names and icons, channel messages, replies, direct messages, notifications, and
                    related timestamps and identifiers. Uploaded-file records include the filename,
                    URL, hosting identifier, type, MIME type, byte size, and attachment status.
                  </p>
                </DataGroup>

                <DataGroup title="Live audio, video, screen sharing, and presence">
                  <p>
                    When you choose to join a live room, the Service processes your microphone audio
                    and, if you enable them, camera video or screen share. It also processes room
                    membership, participant identity, active-speaker status, WebRTC connection data,
                    and online/offline presence. Your browser asks for the relevant device
                    permission.
                  </p>
                  <p>
                    The audited implementation relays live media through Pingpong&apos;s Mediasoup
                    server and keeps room/transmission state in memory. It does not implement live
                    recording or application-layer end-to-end encryption. Do not assume a room is
                    recorded or end-to-end encrypted merely because a preview label says so.
                  </p>
                </DataGroup>

                <DataGroup title="Usage, personalization, and moderation data">
                  <p>
                    We process selected interests, post categories, content embeddings, a user
                    interest embedding, inferred social-community membership, moderation status and
                    reasons, feed-ranking signals, and engagement such as likes and comments. The
                    server can also accept dwell events for personalization when a client submits
                    them; the audited web client does not currently submit dwell events.
                  </p>
                </DataGroup>

                <DataGroup title="Device, network, and operational data">
                  <p>
                    We process IP addresses to apply request-rate limits and process the technical
                    request, socket, WebRTC, and browser data needed to operate the Service. Server
                    logs may contain user IDs, usernames, socket IDs, post IDs, action identifiers,
                    counts, timing data, and error details. In production, container logs rotate at
                    10 MB across five files, and host-level logs are retained until the host&apos;s
                    log rotation removes them.
                  </p>
                  <p>
                    The browser app, API server, and Redis Streams worker send application errors,
                    stack traces, operation and request-performance timing, release and environment
                    labels, and ordinary network metadata to Sentry for error diagnosis and
                    performance monitoring. Redis operation names and timing may be included, but
                    queue payload collection is disabled. Pingpong&apos;s SDK configuration also
                    disables automatic collection of inferred user identity, cookies, HTTP headers
                    and bodies, URL query values, generative-AI content, database query data, and
                    stack-frame local variables.
                  </p>
                  <p>
                    If you choose to submit the feedback form, Sentry receives the description you
                    enter, the current page URL, ordinary technical request data, and any optional
                    name or email address you provide. Pingpong disables screenshot capture in this
                    form and does not automatically fill it with your Pingpong account details.
                  </p>
                </DataGroup>
              </div>
              <p>
                The audited Service does not collect payment-card or billing information and does
                not contain an advertising, session-replay, or third-party product-analytics SDK.
                Sentry error and performance monitoring is operational telemetry, not advertising or
                product analytics. Update this Policy before introducing any such additional
                feature.
              </p>
            </PolicySection>

            <PolicySection id="sources" number="3" title="Where information comes from">
              {policyList([
                "Directly from you when you register, complete onboarding, edit your profile, post, upload, message, react, join a community, or use live media.",
                "From Google when you choose Google sign-in.",
                "From your use of the Service, including social connections, content interactions, presence, and technical requests.",
                "From other users when they interact with you, mention you, send you messages, add you to communities, or submit content that concerns you.",
                "From automated analysis of posts, images, interests, interactions, and friendship relationships as described below.",
                "From you when you choose to submit a feedback or incident report through the Sentry-powered form.",
              ])}
            </PolicySection>

            <PolicySection id="uses" number="4" title="How we use information">
              {policyList([
                "Create, verify, authenticate, secure, and recover accounts and sessions.",
                "Provide profiles, feeds, posts, media hosting, comments, reactions, friendships, communities, messages, notifications, presence, and live rooms.",
                "Personalize and rank feeds using interests, content similarity, connections, engagement, recency, media, and inferred communities.",
                "Screen posts for potentially toxic text or explicit imagery, categorize content, and apply moderation outcomes.",
                "Send transactional verification and password-reset emails.",
                "Apply permissions, membership checks, rate limits, fraud-abuse controls, error diagnosis, performance monitoring, troubleshooting, and service maintenance.",
                "Receive and investigate feedback and incident reports that you choose to submit.",
                "Comply with applicable legal obligations and valid legal requests, including responding to lawful requests from competent authorities where required by law.",
              ])}
              <p>
                Where applicable law requires a legal basis for processing, we rely on the
                performance of our agreement with you (providing the Service), our legitimate
                interests in operating, securing, moderating, and improving the Service where those
                interests are not overridden by your rights, your consent where we ask for it, and
                compliance with legal obligations. If you are in a jurisdiction whose law recognizes
                additional or different legal bases, the corresponding basis applies to the relevant
                processing.
              </p>
            </PolicySection>

            <PolicySection id="automation" number="5" title="Automated moderation and profiling">
              <p>
                Pingpong uses automated systems to analyze and organize content and personalize
                feeds. New post text can be analyzed for toxicity, and uploaded images can be
                analyzed for explicit content. A post can be rejected based on a configured score
                threshold. Safe posts can receive a mathematical content embedding and one or more
                topic categories.
              </p>
              <p>
                Your selected topics are converted into an interest embedding. If the interaction
                endpoint receives a like, comment, or dwell event, it can update that embedding
                toward the relevant post. Feed ranking can consider this similarity, your selected
                topics, accepted friendships, an inferred cluster based on the friendship graph,
                post age, engagement, and attached media.
              </p>
              <p>
                These systems can be inaccurate or biased and may misunderstand context. They affect
                whether a post is published and the order in which content is shown. The current
                Service does not provide a personalization opt-out, interest-vector reset,
                explanation request, or automated-moderation appeal. If you believe an automated
                decision was wrong, you can email us at tranthienphuc123456789@gmail.com and we will
                review the matter on a case-by-case basis.
              </p>
              <p>
                The models run in Pingpong&apos;s Python worker after their model files are
                obtained; the audited code does not send user content to a hosted generative-AI or
                Hugging Face inference API.
              </p>
            </PolicySection>

            <PolicySection id="sharing" number="6" title="How information is disclosed">
              <p>Information is disclosed in the following ways:</p>
              <div className="grid gap-4">
                <DataGroup title="To other people using Pingpong">
                  <p>
                    Authenticated users can see profile information including username, avatar,
                    biography, selected interests, limited communities, connections, and activity
                    counts. Posts and interactions appear in feeds and profiles. Server members can
                    access their permitted channels and messages; direct messages are available to
                    the conversation participants; live media and participant information are
                    available to people in the relevant room. Community owners and moderators can
                    process member, role, mute, and ban information.
                  </p>
                </DataGroup>

                <DataGroup title="To service providers">
                  <p>
                    Google supports optional sign-in, account email delivery, and remotely hosted
                    fonts. Cloudinary receives and hosts uploaded media. Sentry receives limited
                    application-error and performance telemetry and processes feedback or incident
                    reports that users choose to submit. Amazon Web Services (AWS), in the Asia
                    Pacific (Singapore) region, provides the production compute, networking, and
                    storage on which the Service runs, and PostgreSQL and Redis run on that host.
                    Docker Hub hosts the container images used to deploy the Service. These
                    providers process information only as needed to provide their services to us.
                  </p>
                </DataGroup>

                <DataGroup title="At your direction or through external content">
                  <p>
                    If you use an external avatar URL, viewers&apos; browsers contact that host.
                    Pingpong also requests fallback avatars from DiceBear, as described below. Your
                    browser sends ordinary request metadata to those hosts.
                  </p>
                </DataGroup>
              </div>
              <p>
                We do not sell or share personal information as those terms are defined by
                applicable law, and the audited code contains no advertising exchange, data-broker,
                or cross-context behavioral-advertising integration.
              </p>
              <p>
                We may disclose information when we believe in good faith that disclosure is
                required by law or a valid legal process; to protect the safety, rights, or property
                of users, the public, or Pingpong; to professional advisers such as lawyers and
                accountants acting under confidentiality obligations; and as part of a merger,
                acquisition, financing, or sale of assets, subject to appropriate confidentiality
                protections.
              </p>
            </PolicySection>

            <PolicySection
              id="storage"
              number="7"
              title="Where information is stored and for how long"
            >
              <p>
                Core account, content, social, messaging, moderation, and personalization records
                are stored in PostgreSQL. Short-lived authentication records, feed caches,
                background-job streams, and clustering state are stored in Redis. Uploaded media is
                stored by Cloudinary. Access-token state is stored in your browser, and live-room
                state is held in browser/server memory while in use. When configured, browser,
                server, and worker error and performance telemetry is stored by Sentry according to
                the operator&apos;s Sentry project settings and service agreement.
              </p>
              <div className="overflow-hidden rounded-2xl border border-[#dce9ff]">
                {[
                  ["Verification/reset codes and attempt windows", "5 minutes"],
                  ["Resend cooldown and Google exchange code", "60 seconds"],
                  ["Unused temporary uploads", "Deleted after about 5 minutes"],
                  ["Feed cache", "Up to 7 days unless invalidated earlier"],
                  ["Clustering graph state", "No code-defined expiry"],
                  ["Account, content, message, and log data", "[CONFIRM RETENTION SCHEDULE]"],
                  [
                    "Sentry error/performance telemetry and submitted feedback",
                    "[CONFIRM SENTRY RETENTION SETTINGS]",
                  ],
                  ["Backups and disaster-recovery copies", "[CONFIRM BACKUP RETENTION]"],
                ].map(([label, value], index) => (
                  <div
                    className={`grid gap-1 px-4 py-3 sm:grid-cols-[1.2fr_1fr] sm:gap-5 ${index > 0 ? "border-t border-[#dce9ff]" : ""}`}
                    key={label}
                  >
                    <span className="font-semibold text-[#0b1c30]">{label}</span>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
              <p>
                Most database records have no automatic expiry in the audited code. Deleting a post
                through the API deletes its database record and attempts to delete its Cloudinary
                attachments. Deleting a direct message clears its text but retains a deleted message
                record and metadata. Deleting a channel message currently marks it deleted without
                clearing its stored content. The account-deletion control removes the active user
                record and associated relational data, removes channel messages authored through the
                deleted memberships, transfers owned communities to a remaining member when
                possible, and attempts to remove identified Cloudinary assets.
              </p>
              <p>
                [CONFIRM HOW RETENTION, LEGAL HOLDS, BACKUPS, SERVICE-PROVIDER DELETION, AND DORMANT
                OR UNACTIVATED ACCOUNTS ARE HANDLED IN PRODUCTION.]
              </p>
            </PolicySection>

            <PolicySection
              id="cookies"
              number="8"
              title="Cookies, local storage, and external requests"
            >
              <div className="rounded-2xl bg-[#eff4ff] p-5">
                <div className="flex gap-3">
                  <Cookie className="mt-0.5 size-5 shrink-0 text-[#3525cd]" />
                  <p>
                    Pingpong uses an authentication refresh cookie and stores an access token plus a
                    limited current-user object in browser local storage. The refresh cookie is
                    HTTP-only, strict-same-site, scoped to token refresh, and marked secure in
                    production. Local-storage data is accessible to scripts running on the same
                    origin and persists until it is cleared or replaced. After you dismiss the
                    cookie notice, Pingpong also stores a small local-storage value recording that
                    you have seen the current version of the notice.
                  </p>
                </div>
              </div>
              <p>
                All of this storage is strictly necessary to provide the Service you request.
                Pingpong does not use functional, analytics, or marketing cookies, so the cookie
                notice informs you rather than asking for consent. You can review it at any time
                from the site footer or from Settings &amp; Preferences.
              </p>
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[#e5eeff] px-4 py-2 text-[13px] font-semibold text-[#3525cd] transition-colors outline-none hover:bg-[#d3e4fe] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40"
                onClick={openStorageDetails}
                type="button"
              >
                <Cookie className="size-4" /> Review cookies &amp; browser storage
              </button>
              <p>
                The audited Service does not include a third-party product-analytics, advertising,
                session-replay, or cookie-consent SDK. When configured, it uses Sentry for error and
                performance monitoring and user-initiated feedback as described above. It also loads
                fonts from Google Fonts, fallback avatars from DiceBear, and any external avatar URL
                chosen by a user. Those requests can disclose your IP address, browser/request
                information, and the requested URL to the relevant provider; DiceBear&apos;s URL
                seed can include the post author&apos;s username.
              </p>
              <p className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                <a
                  className="inline-flex items-center gap-1 font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="https://policies.google.com/privacy"
                  rel="noreferrer"
                  target="_blank"
                >
                  Google Privacy Policy <ArrowUpRight className="size-4" />
                </a>
                <a
                  className="inline-flex items-center gap-1 font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="https://cloudinary.com/privacy"
                  rel="noreferrer"
                  target="_blank"
                >
                  Cloudinary Privacy Policy <ArrowUpRight className="size-4" />
                </a>
                <a
                  className="inline-flex items-center gap-1 font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="https://www.dicebear.com/introduction/"
                  rel="noreferrer"
                  target="_blank"
                >
                  DiceBear privacy information <ArrowUpRight className="size-4" />
                </a>
                <a
                  className="inline-flex items-center gap-1 font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="https://sentry.io/privacy/"
                  rel="noreferrer"
                  target="_blank"
                >
                  Sentry Privacy Notice <ArrowUpRight className="size-4" />
                </a>
              </p>
            </PolicySection>

            <PolicySection id="security" number="9" title="How we protect information">
              <div className="rounded-2xl border border-[#c8e6dc] bg-[#f1fbf7] p-5 text-[#244b3f]">
                <div className="flex gap-3">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#005338]" />
                  <p>
                    The implementation uses measures including hashing for passwords, one-time
                    codes, and stored refresh tokens; short-lived verification records; attempt
                    limits and request throttling; HTTP-only refresh cookies; bearer-token
                    authentication; authenticated API and socket guards; membership and permission
                    checks; CORS configuration; and request-field validation.
                  </p>
                </div>
              </div>
              <p>
                No system is completely secure. The repository does not establish production TLS,
                encryption at rest, backup security, formal audit logging, a content-security
                policy, an incident-response program, or any security certification. It also stores
                the access token in browser local storage. We therefore do not make an encryption or
                certification promise beyond the controls stated above. [CONFIRM PRODUCTION SECURITY
                SAFEGUARDS AND INCIDENT-CONTACT PROCESS.]
              </p>
            </PolicySection>

            <PolicySection id="controls" number="10" title="Controls available to you">
              {policyList([
                "Edit your username, biography, and avatar URL from the profile interface.",
                "Choose interests during onboarding; those interests are visible on your profile.",
                "Grant or deny browser microphone, camera, and screen-capture permissions; mute, stop video or screen sharing, and leave a live room.",
                "Mark notifications as read.",
                "Choose whether to submit a feedback or incident report and whether to include an optional name or email address.",
                "Log out to invalidate the stored refresh token, clear the refresh cookie, disconnect sockets, and clear Pingpong’s browser authentication state.",
                "Review the cookies and browser storage Pingpong uses at any time from the site footer or Settings & Preferences.",
                "Permanently delete your account from Settings & Preferences after entering the displayed confirmation phrase.",
              ])}
              <p>
                The current web interface does not provide data export, Google-account unlinking, a
                consent dashboard, personalization opt-out, interest-vector reset, or moderation
                appeal. Browser or operating-system settings can control device permissions and
                clear local storage or cookies.
              </p>
            </PolicySection>

            <PolicySection id="rights" number="11" title="Privacy rights and requests">
              <p>
                Depending on where you live, law may give you rights to request access, correction,
                deletion, restriction, portability, or information about disclosures, and to object
                to or opt out of certain processing. These rights can have exceptions and do not all
                apply in every location.
              </p>
              <p>
                Apart from the self-service account-deletion control, the Service does not currently
                provide a general privacy-request workflow. To exercise another right that applies
                to you, contact tranthienphuc123456789@gmail.com. We will [CONFIRM
                IDENTITY-VERIFICATION METHOD, AUTHORIZED-AGENT PROCESS, RESPONSE TIMES, APPEAL
                PROCESS, AND NON-DISCRIMINATION COMMITMENT] before this Policy is published.
              </p>
              <p>
                [IF APPLICABLE, IDENTIFY THE RELEVANT DATA-PROTECTION AUTHORITY AND THE RIGHT TO
                LODGE A COMPLAINT.]
              </p>
            </PolicySection>

            <PolicySection id="children" number="12" title="Children and age limits">
              <p>
                You must be at least 13 years old (or meet any higher minimum age required by the
                laws of your jurisdiction) to use the Service. The Service is intended for a general
                audience of all eligible ages (13 and older) and is not specifically directed to
                children under 13. The audited Service has no age gate, date-of-birth field, or
                parental-consent flow. If you are a parent or guardian and believe a child under 13
                (or under the applicable age of digital consent) has provided personal information,
                please contact us at tranthienphuc123456789@gmail.com so we can review the matter
                and delete the account and associated data.
              </p>
            </PolicySection>

            <PolicySection id="transfers" number="13" title="International data transfers">
              <p>
                Pingpong&apos;s production compute, PostgreSQL database, and Redis instance are
                hosted on Amazon Web Services (AWS) in the Asia Pacific (Singapore) region, and the
                Service is operated from Ho Chi Minh City, Vietnam. Google, Cloudinary, and Sentry
                may also process information in more than one country under their own service
                arrangements. [IDENTIFY ANY STANDARD CONTRACTUAL CLAUSES, ADEQUACY DECISIONS,
                CERTIFICATIONS, OR OTHER TRANSFER MECHANISMS RELIED UPON FOR INTERNATIONAL
                TRANSFERS.]
              </p>
            </PolicySection>

            <PolicySection id="changes" number="14" title="Changes to this Policy">
              <p>
                We may update this Policy when the Service or our practices change. The updated
                Policy will show a new effective date. [CONFIRM HOW MATERIAL CHANGES WILL BE
                COMMUNICATED AND HOW MUCH ADVANCE NOTICE, IF ANY, WILL BE PROVIDED.]
              </p>
            </PolicySection>

            <PolicySection id="contact" number="15" title="Contact us">
              <p>Questions or requests about this Policy can be sent to:</p>
              <address className="not-italic">
                Tran Thien Phuc
                <br />
                Privacy Contact: Tran Thien Phuc
                <br />
                Ho Chi Minh City, Vietnam
                <br />
                <a
                  className="font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="mailto:tranthienphuc123456789@gmail.com"
                >
                  tranthienphuc123456789@gmail.com
                </a>
              </address>
            </PolicySection>

            <section className="mt-3 rounded-2xl bg-[#0b1c30] p-6 text-[14px] leading-6 text-[#dce9ff] sm:p-7">
              <h2 className="text-[18px] font-bold text-white">
                Reviewer notes — remove before publication
              </h2>
              <ul className="mt-4 space-y-2">
                <li>• Resolve every bracketed placeholder and confirm the effective date.</li>
                <li>
                  • Confirm legal entity, launch jurisdictions, age rule, legal bases, rights
                  workflow, retention schedule, hosting locations, processors, and contact details.
                </li>
                <li>
                  • Remove or substantiate UI claims concerning recording, end-to-end encryption,
                  256-bit SSL, GDPR alignment, and SOC 2 alignment.
                </li>
                <li>
                  • Implement or remove the onboarding promise that interests can be changed in
                  settings.
                </li>
                <li>
                  • Re-audit production infrastructure, vendor contracts, logs, backups, and
                  deployed configuration; they are not determinable from source code alone.
                </li>
                <li>
                  • This draft is based on the repository as of October 6, 2026 and must be reviewed
                  by qualified privacy counsel before publication. It is not legal advice.
                </li>
              </ul>
              <Link
                className="mt-5 inline-flex items-center gap-1 font-semibold text-[#ffb4a3] hover:text-white"
                to="/terms-of-service"
              >
                Read the Terms of Service <ArrowUpRight className="size-4" />
              </Link>
            </section>
          </article>
        </div>
      </main>

      <AuthFooter />
    </div>
  );
};
