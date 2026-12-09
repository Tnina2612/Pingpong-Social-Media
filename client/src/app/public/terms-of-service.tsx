import { ArrowUpRight, CheckCircle2, CircleAlert, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { AuthFooter, AuthHeader } from "@/components/authentication/signup-form";
import { useDocumentTitle } from "@/hooks";

const sections = [
  { id: "acceptance", label: "Acceptance" },
  { id: "service", label: "The service" },
  { id: "eligibility", label: "Eligibility" },
  { id: "accounts", label: "Accounts" },
  { id: "content", label: "Your content" },
  { id: "conduct", label: "Acceptable use" },
  { id: "communities", label: "Communities" },
  { id: "automation", label: "Automated systems" },
  { id: "third-parties", label: "Third parties" },
  { id: "payments", label: "Payments" },
  { id: "ip", label: "Pingpong IP" },
  { id: "termination", label: "Termination" },
  { id: "disclaimers", label: "Disclaimers" },
  { id: "liability", label: "Liability" },
  { id: "indemnity", label: "Indemnity" },
  { id: "changes", label: "Changes" },
  { id: "law", label: "Governing law" },
  { id: "contact", label: "Contact" },
] as const;

function TermsSection({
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

export const TermsOfService = () => {
  useDocumentTitle("Terms of Service");

  return (
    <div className="min-h-screen bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30] selection:bg-[#e2dfff] selection:text-[#0f0069]">
      <AuthHeader />

      <main className="pt-16">
        <section className="relative overflow-hidden border-b border-[#dce9ff] px-5 py-14 sm:px-8 sm:py-20">
          <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[46rem] -translate-x-1/2 rounded-full bg-linear-to-r from-[#3525cd]/15 via-[#fd6a49]/10 to-[#4f46e5]/15 blur-3xl" />
          <div className="relative mx-auto max-w-5xl">
            <Link
              to="/"
              className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#e5eeff] px-3 py-1.5 text-[12px] font-semibold text-[#3525cd] transition-colors hover:bg-[#d3e4fe]"
            >
              <MessageCircle className="size-4" />
              Pingpong legal
            </Link>
            <div className="grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <h1 className="max-w-3xl text-[40px] leading-[46px] font-bold tracking-[-0.03em] text-[#0b1c30] sm:text-[56px] sm:leading-[62px]">
                  Terms of Service
                </h1>
                <p className="mt-5 max-w-2xl text-[16px] leading-7 text-[#464555]">
                  The rules for using Pingpong&apos;s social feed, communities, messaging, and live
                  voice and video features.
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
              aria-label="Terms of Service sections"
              className="w-full max-w-full overflow-x-auto rounded-2xl bg-[#eff4ff] p-3 lg:overflow-visible"
            >
              <p className="px-3 pt-2 pb-3 text-[11px] font-bold tracking-[0.08em] text-[#777587] uppercase">
                On this page
              </p>
              <ol className="flex min-w-max gap-1 lg:min-w-0 lg:flex-col">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-lg px-3 py-2 text-[13px] font-semibold text-[#464555] transition-colors hover:bg-white hover:text-[#3525cd]"
                    >
                      {index + 1}. {section.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="min-w-0 overflow-hidden rounded-3xl bg-white px-5 py-8 shadow-sm sm:px-10 sm:py-11 lg:px-14">
            <div className="mb-10 rounded-2xl border border-[#f4c9bf] bg-[#fff4f1] p-5 text-[14px] leading-6 text-[#71301f]">
              <div className="flex gap-3">
                <CircleAlert className="mt-0.5 size-5 shrink-0 text-[#ae3115]" />
                <p>
                  <strong>Publication status:</strong> This draft contains bracketed items that the
                  operator must confirm before publication. Those placeholders are not operative
                  legal terms.
                </p>
              </div>
            </div>

            <TermsSection id="acceptance" number="1" title="Acceptance of these Terms">
              <p>
                These Terms of Service (the <strong>“Terms”</strong>) are an agreement between you
                and Tran Thien Phuc, an individual operating from Ho Chi Minh City, Vietnam (
                <strong>“Pingpong,” “we,” “us,”</strong>
                or <strong>“our”</strong>). They govern your access to and use of the Pingpong
                website, applications, APIs, and related services (collectively, the{" "}
                <strong>“Service”</strong>).
              </p>
              <p>
                By creating an account, selecting a sign-up option, or otherwise using the Service,
                you agree to these Terms. If you do not agree, do not use the Service. Our{" "}
                <Link
                  className="font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  to="/privacy-policy"
                >
                  Privacy Policy
                </Link>{" "}
                explains how we handle personal information and is separate from these Terms.
              </p>
            </TermsSection>

            <TermsSection id="service" number="2" title="What Pingpong provides">
              <p>
                Pingpong is a social communication service. Registered users can create a profile,
                select interests, discover and publish posts with media, comment and react, manage
                friendships, create or join community servers, exchange direct and channel messages,
                and participate in live voice or video rooms.
              </p>
              <p>
                The Service is currently a beta product. Features may be incomplete, unavailable,
                changed, or discontinued. We do not promise that every feature will always be
                available or that the Service will be uninterrupted.
              </p>
            </TermsSection>

            <TermsSection id="eligibility" number="3" title="Eligibility">
              <p>
                You must be at least 13 years old and legally able to enter into these Terms where
                you live. If local law requires a higher minimum age or consent from a parent or
                guardian, that requirement applies. If you use the Service for an organization, you
                represent that you have authority to bind it to these Terms.
              </p>
            </TermsSection>

            <TermsSection id="accounts" number="4" title="Accounts and security">
              <p>
                You may register using an email address and password or an eligible Google account.
                Email registrations require one-time-code verification. You must provide accurate
                account information, keep it current, protect your credentials, and promptly notify
                us at tranthienphuc123456789@gmail.com if you believe your account has been
                compromised.
              </p>
              <p>
                You are responsible for activity performed through your account unless applicable
                law says otherwise. Do not share access credentials, create an account for someone
                without permission, or attempt to access an account that is not yours. We may apply
                request limits, verification cooldowns, and security controls to protect accounts
                and the Service.
              </p>
            </TermsSection>

            <TermsSection id="content" number="5" title="Your content and permission to use it">
              <p>
                <strong>“User Content”</strong> means material you submit, upload, publish,
                transmit, or make available through the Service, including profile information,
                posts, attachments, comments, reactions, community names and icons, messages, and
                live audio or video. As between you and Pingpong, you retain ownership of your User
                Content.
              </p>
              <p>
                You grant Pingpong a worldwide, non-exclusive, royalty-free license to host, store,
                reproduce, transmit, display, distribute, format, and technically modify your User
                Content, and to permit our service providers to do the same, only as reasonably
                necessary to operate, secure, moderate, personalize, and improve the Service. This
                license includes processing posts and interactions for content screening,
                categorization, recommendations, and feed ranking. It lasts for as long as the User
                Content is retained in the Service and for a reasonable period in backups, logs, and
                legal records.
              </p>
              <p>
                You represent that you have the rights and permissions needed to submit your User
                Content and grant this license, and that your User Content and our permitted use of
                it will not violate law or another person&apos;s rights. You are responsible for
                your User Content and for choosing what to share.
              </p>
              <p>
                Posts and profile information may be shown to other users through feeds and
                profiles. Community messages are available to authorized server members, direct
                messages to the conversation participants, and live media to people in the relevant
                room. Do not treat any part of the Service as a confidential or end-to-end encrypted
                channel unless we expressly say otherwise.
              </p>
            </TermsSection>

            <TermsSection id="conduct" number="6" title="Acceptable use">
              <p>You may not use the Service to:</p>
              <ul className="space-y-2 pl-1">
                {[
                  "break the law, facilitate unlawful conduct, or violate another person’s intellectual-property, privacy, publicity, or other rights;",
                  "harass, threaten, exploit, impersonate, defraud, or deliberately endanger another person;",
                  "publish toxic, hateful, sexually explicit, or otherwise abusive material, including content designed to evade safety screening;",
                  "send spam, deceptive solicitations, malware, or other harmful code or files;",
                  "gain unauthorized access to accounts, servers, channels, systems, or data, or probe or disrupt the Service’s security or availability;",
                  "scrape, automate, or overload the Service in a way that bypasses access controls or request limits;",
                  "misrepresent your affiliation with Pingpong or use community permissions to deceive or abuse members; or",
                  "use live audio, video, messaging, or media features to record, distribute, or expose another person without any consent required by law.",
                ].map((item) => (
                  <li className="flex gap-3" key={item}>
                    <CheckCircle2 className="mt-1 size-4 shrink-0 text-[#005338]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p>
                Enforcement is not limited to conduct detected automatically. We may investigate and
                act on conduct that we reasonably believe threatens users, communities, third
                parties, or the Service.
              </p>
            </TermsSection>

            <TermsSection id="communities" number="7" title="Communities and moderation">
              <p>
                Users can create community servers and assign role-based permissions. A community
                owner or authorized moderator may manage channels and roles, mute or remove members,
                and ban members from that community. Those actions are taken by the relevant
                community operator, not necessarily by Pingpong.
              </p>
              <p>
                Pingpong may separately reject or remove posts and deactivate accounts. Community
                access does not create ownership of the Service or authority to act for Pingpong. We
                do not guarantee that community moderation decisions will be consistent, error-free,
                or available for appeal. Community-level moderation decisions are handled by the
                relevant community operators; if you believe a platform-level moderation action by
                Pingpong was made in error, you may contact tranthienphuc123456789@gmail.com for a
                case-by-case review.
              </p>
            </TermsSection>

            <TermsSection
              id="automation"
              number="8"
              title="Automated moderation and recommendations"
            >
              <p>
                Pingpong uses automated systems to operate and personalize the Service. Selected
                interests and certain post interactions—including likes, comments, and dwell
                signals—may shape an interest profile. Feed ranking may also consider friendships,
                inferred communities, content similarity, categories, recency, engagement, and
                media.
              </p>
              <p>
                Posts may be automatically analyzed for potentially toxic text or explicit images
                and may be held, rejected, categorized, or ranked as a result. Automated systems can
                be incomplete, inaccurate, or biased and do not understand every context. Feed
                placement, labels, categories, moderation outcomes, and similarity scores are not
                guarantees or professional advice.
              </p>
              <p>
                Pingpong does not currently provide a production generative-AI chatbot. Any summary
                or assistant interface shown in a product preview is illustrative and should not be
                relied on as generated output from the Service.
              </p>
            </TermsSection>

            <TermsSection id="third-parties" number="9" title="Third-party services">
              <p>
                If you choose Google sign-in, you interact with Google and your use of that Google
                service is governed by Google&apos;s applicable terms and privacy policy. Uploaded
                media is hosted and delivered using Cloudinary as a service provider. Sentry may
                process limited error and performance telemetry to help us monitor and troubleshoot
                the Service and feedback or incident reports that you choose to submit. Other
                infrastructure providers may also help us deliver the Service.
              </p>
              <p>
                Third-party services are outside our control. We are not responsible for their
                independent products, terms, availability, or acts, except to the extent applicable
                law provides otherwise. A third-party service may change or stop supporting an
                integration, which may affect the Service.
              </p>
              <p className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                <a
                  className="inline-flex items-center gap-1 font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="https://policies.google.com/terms"
                  rel="noreferrer"
                  target="_blank"
                >
                  Google Terms <ArrowUpRight className="size-4" />
                </a>
                <a
                  className="inline-flex items-center gap-1 font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="https://cloudinary.com/tou"
                  rel="noreferrer"
                  target="_blank"
                >
                  Cloudinary Terms <ArrowUpRight className="size-4" />
                </a>
              </p>
            </TermsSection>

            <TermsSection id="payments" number="10" title="Paid features">
              <p>
                Pingpong does not currently offer a paid plan, subscription, in-app purchase, or
                payment-processing service. Any payment-like interface displayed in a product
                preview is non-transactional. If paid features are introduced, we will present the
                applicable price, billing, cancellation, and refund terms before you purchase them.
              </p>
            </TermsSection>

            <TermsSection id="ip" number="11" title="Pingpong intellectual property">
              <p>
                The Service, including its software, interface, visual design, branding, and content
                provided by Pingpong, is owned by Pingpong or its licensors and is protected by
                applicable intellectual-property laws. Subject to these Terms, we give you a
                limited, personal, non-exclusive, non-transferable, revocable right to access and
                use the Service for its intended purposes.
              </p>
              <p>
                These Terms do not transfer ownership of the Service or other users&apos; content to
                you. If you voluntarily send feedback, you permit us to use it without restriction
                or payment, but we do not take ownership of your underlying inventions or other
                rights merely because you gave feedback.
              </p>
            </TermsSection>

            <TermsSection
              id="termination"
              number="12"
              title="Suspension, termination, and deletion"
            >
              <p>
                You may stop using the Service at any time. You may also permanently delete your
                account through Settings &amp; Preferences by completing the displayed confirmation
                step. Deletion removes the active account and associated content handled by the
                deletion service; communities you own may transfer to another member, and a
                community with no remaining member may be deleted. The operator must still confirm
                backup deletion, legal holds, and any legally required retention before publishing
                these Terms.
              </p>
              <p>
                We may restrict, suspend, or deactivate an account, reject or remove content, or
                limit access to a feature if we reasonably believe you violated these Terms, created
                risk or harm, or if action is needed to protect users, third parties, or the
                Service. Community moderators may separately mute, remove, or ban members within
                communities they manage.
              </p>
              <p>
                Available deletion controls vary by content type. Deleting a post removes the post
                and its associated hosted media through the supported workflow. Message deletion may
                hide content or mark a record as deleted without immediately erasing every stored
                record. Residual copies may remain where reasonably necessary for backups, security,
                legal compliance, or resolving disputes.
              </p>
              <p>
                Sections that by their nature should survive termination—including ownership,
                licenses for retained content, disclaimers, liability limits, indemnity, and dispute
                terms—will survive.
              </p>
            </TermsSection>

            <TermsSection id="disclaimers" number="13" title="Service disclaimers">
              <p className="font-semibold text-[#0b1c30] uppercase">
                To the maximum extent permitted by law, the Service is provided “as is” and “as
                available.” Pingpong disclaims all express, implied, and statutory warranties,
                including merchantability, fitness for a particular purpose, title,
                non-infringement, and any warranty arising from course of dealing or usage of trade.
              </p>
              <p>
                We do not warrant that the Service, user content, recommendations, moderation,
                communications, or live media will be accurate, safe, uninterrupted, secure, or
                error-free. You are responsible for your interactions with other users and for
                backing up content you need. Nothing in these Terms excludes a warranty or consumer
                right that cannot lawfully be excluded.
              </p>
            </TermsSection>

            <TermsSection id="liability" number="14" title="Limitation of liability">
              <p className="font-semibold text-[#0b1c30] uppercase">
                To the maximum extent permitted by law, Pingpong and its affiliates, officers,
                employees, agents, and licensors will not be liable for indirect, incidental,
                special, consequential, exemplary, or punitive damages, or for lost profits,
                revenues, data, goodwill, or opportunities, arising from or related to the Service
                or these Terms, even if advised that such damages were possible.
              </p>
              <p className="font-semibold text-[#0b1c30] uppercase">
                To the maximum extent permitted by law, their total aggregate liability for all
                claims arising from or related to the Service or these Terms will not exceed THE
                GREATER OF US$100 OR THE AMOUNTS YOU PAID TO PINGPONG IN THE PRECEDING 12 MONTHS.
              </p>
              <p>
                These limitations apply regardless of the form of action and do not limit liability
                that cannot lawfully be limited, including where applicable for fraud, willful
                misconduct, or death or personal injury caused by negligence.
              </p>
            </TermsSection>

            <TermsSection id="indemnity" number="15" title="Indemnification">
              <p>
                To the extent permitted by law, you will defend, indemnify, and hold harmless
                Pingpong and its affiliates, officers, employees, and agents from third-party
                claims, damages, losses, liabilities, and reasonable legal costs arising from your
                User Content, your misuse of the Service, or your material violation of these Terms
                or another person&apos;s rights. This obligation does not apply to the extent a
                claim results from Pingpong&apos;s own unlawful conduct, negligence, or breach of
                these Terms.
              </p>
            </TermsSection>

            <TermsSection id="changes" number="16" title="Changes to the Service or these Terms">
              <p>
                We may change the Service and these Terms. If we make a material change to the
                Terms, we will provide notice by [NOTICE METHOD] and state when the revised Terms
                take effect. Changes will not apply retroactively unless required by law. If you do
                not agree to revised Terms, you must stop using the Service before they take effect.
              </p>
            </TermsSection>

            <TermsSection id="law" number="17" title="Governing law and disputes">
              <p>
                These Terms are governed by the laws of Vietnam, without regard to its
                conflict-of-laws rules. Subject to any mandatory rights or forum available under
                applicable law, the courts located in Ho Chi Minh City, Vietnam will have exclusive
                jurisdiction over disputes arising from or relating to these Terms or the Service.
              </p>
              <p>
                Before initiating formal legal proceedings, you and Pingpong agree to try to resolve
                any dispute informally by sending written notice describing the issue (you may
                contact us at tranthienphuc123456789@gmail.com) and allowing at least 30 days for
                good-faith discussion.
              </p>
            </TermsSection>

            <TermsSection id="contact" number="18" title="Contact">
              <p>
                Questions or legal notices about these Terms may be sent to Tran Thien Phuc at{" "}
                <a
                  className="font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="mailto:tranthienphuc123456789@gmail.com"
                >
                  tranthienphuc123456789@gmail.com
                </a>{" "}
                or Ho Chi Minh City, Vietnam. For product help, visit the{" "}
                <Link className="font-semibold text-[#3525cd] hover:text-[#4f46e5]" to="/support">
                  Support page
                </Link>
                . Direct support requests may be sent to{" "}
                <a
                  className="font-semibold text-[#3525cd] hover:text-[#4f46e5]"
                  href="mailto:tranthienphuc123456789@gmail.com"
                >
                  tranthienphuc123456789@gmail.com
                </a>
                .
              </p>
            </TermsSection>

            <section className="mt-4 rounded-2xl bg-[#0b1c30] p-6 text-[#eaf1ff] sm:p-8">
              <p className="text-[11px] font-bold tracking-[0.1em] text-[#aebcdf] uppercase">
                Reviewer notes — remove before publication
              </p>
              <h2 className="mt-2 text-[22px] leading-8 font-bold">
                Items that require confirmation
              </h2>
              <ul className="mt-4 space-y-2 text-[14px] leading-6 text-[#d7e0f3]">
                <li>• Legal entity name, entity type, registered address, and notice contacts.</li>
                <li>• Effective date, minimum user age, and any parental-consent flow.</li>
                <li>• Governing law, venue, and whether to use arbitration or court litigation.</li>
                <li>
                  • Liability cap, warranty posture, and indemnity scope for the chosen market.
                </li>
                <li>
                  • Account-deletion, moderation-appeal, legal-notice, and change-notice processes.
                </li>
                <li>
                  • Resolve the Privacy Policy placeholders and add any community guidelines
                  required for launch.
                </li>
                <li>
                  • Paid terms are intentionally omitted because billing and QuickPay are not
                  implemented; add them only when a real purchase flow exists.
                </li>
              </ul>
              <p className="mt-5 border-t border-white/15 pt-5 text-[13px] leading-6 text-[#aebcdf]">
                This draft is based on the repository as audited on October 6, 2026. It should be
                reviewed and adapted by qualified counsel in each launch jurisdiction before
                publication.
              </p>
            </section>
          </article>
        </div>
      </main>

      <AuthFooter />
    </div>
  );
};
