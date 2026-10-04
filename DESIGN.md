# Pingpong Social Media — Web Application Design Prompt

## Master Prompt

Design a complete, production-ready responsive web application and cohesive design system for **Pingpong**, a next-generation social platform that combines the personalized content discovery of a modern social feed with the real-time communities, text chat, voice rooms, and video calls of a community platform.

Pingpong helps people discover relevant conversations, publish multimedia posts, build friendships, join topic-based community servers, chat in real time, and move naturally between a public feed and smaller private spaces. Its recommendation system learns from selected interests and meaningful interactions to create a personalized “For You” experience without making the interface feel robotic or opaque.

Create the experience as a **desktop-first responsive web product**, not a stretched mobile app. Show realistic desktop layouts at **1440 × 1024**, compact laptop layouts at **1280 × 800**, tablet adaptations at **768 × 1024**, and representative mobile states at **390 × 844**. Every page should feel connected through one recognizable visual language and should be practical to implement with React, Tailwind CSS, and accessible component primitives.

## Product Goals

The application should let users:

- Discover a personalized mix of text, image, and video posts.
- Switch between “For You” recommendations and a chronological “Following” feed.
- Create posts with text, multiple images, video, audience controls, and topic tags.
- Like, comment, reply, share, save, report, and manage posts.
- Find people, posts, communities, and topics through global search.
- Follow people and manage friend requests, friendships, and blocked accounts.
- Join or create community servers with text, voice, and video channels.
- Send direct messages and participate in live channel conversations.
- Reply to, edit, delete, pin, and react to messages; share files and media.
- See typing indicators, unread states, read receipts, presence, and live notifications.
- Join scalable voice or video rooms, view active speakers, and control devices.
- Select interests during onboarding to bootstrap personalized recommendations.
- Manage a public profile, privacy preferences, notification settings, and appearance.
- Safely report harmful content and understand moderation decisions.
- Give community owners clear tools for roles, permissions, channels, members, mutes, bans, and moderation.

## Brand Idea

The name **Pingpong** represents ideas, messages, and reactions moving quickly between people. Express that idea with subtle paired circles, bouncing-dot motion, conversational rhythm, and two-way visual cues. Avoid literal table-tennis imagery except as an understated easter egg. The product should feel lively and social, but mature enough for professional, creative, gaming, and interest-based communities.

Suggested brand traits:

- Energetic but calm
- Social but not noisy
- Intelligent but human
- Expressive but not childish
- Premium but approachable
- Community-led, safe, and inclusive

## Art Direction

- Ultra-modern 2026 social-product aesthetic.
- Clean, immersive, and content-first with generous negative space.
- Dark mode as the signature experience, with a fully resolved light mode.
- A refined blend of editorial social feeds and focused real-time collaboration tools.
- Layered surfaces rather than heavy outlines; borders should be subtle and purposeful.
- Rounded geometry with mostly 12–16px cards, 10–12px controls, and fully rounded avatars, badges, and chips.
- Soft ambient shadows, restrained translucent surfaces, and selective blur only for overlays, floating controls, and media chrome.
- Dense areas such as chat should remain efficient and scannable; discovery and profile areas can breathe more.
- Use bright color primarily for actions, live status, selected navigation, and key recommendation signals.
- Motion should suggest a quick “ping” and response: short, springy, and never distracting.
- Avoid copying Facebook or Discord visually. Preserve the useful information architecture while giving Pingpong a distinct, contemporary identity.
- Avoid excessive gradients, neon cyberpunk styling, glass on every surface, oversized empty cards, and decorative clutter.

## Color System

Build colors as semantic design tokens and demonstrate both themes.

### Dark theme

- App canvas: `#0B0D12`
- Primary surface: `#12151C`
- Raised surface: `#181C25`
- Hover/selected surface: `#202634`
- Primary text: `#F5F7FB`
- Secondary text: `#A6ADBB`
- Muted text: `#727B8C`
- Subtle border: `#282E3A`

### Light theme

- App canvas: `#F5F7FB`
- Primary surface: `#FFFFFF`
- Raised surface: `#FFFFFF`
- Hover/selected surface: `#EEF2F8`
- Primary text: `#151923`
- Secondary text: `#596273`
- Muted text: `#8B94A5`
- Subtle border: `#E1E6EF`

### Brand and state colors

- Ping blue: `#4F7CFF` — primary actions, active navigation, links
- Electric violet: `#8567FF` — AI/recommendation accent and secondary brand energy
- Aqua: `#2DD4BF` — online state and positive highlights
- Success: `#38C793`
- Warning: `#F5B942`
- Destructive: `#F05D6C`
- Live: `#FF4D7D`

Use a restrained blue-to-violet gradient only for brand moments, onboarding emphasis, AI-assisted surfaces, and active call states. Meet WCAG AA contrast for all functional text and controls; do not rely on color alone to communicate state.

## Typography

- Use **DM Sans** or **Inter** as the primary interface font, with system fallbacks.
- Optional display accent: **Google Sans Flex** for large marketing or onboarding headlines only.
- Use a clear scale: 12px metadata, 14px supporting UI, 16px body, 18–20px section titles, 24–32px page titles, and 48–64px public-page hero text.
- Default body line height: 1.5–1.6. Keep feed posts highly readable with a sensible text measure.
- Use medium and semibold weights for hierarchy rather than relying on extreme size changes.
- Use tabular numerals for statistics, counters, timestamps, and analytics.
- Keep capitalization conversational. Reserve uppercase styling for small channel groups or administrative labels.

## Layout and Responsive Framework

Use a 4px base spacing system with common steps of 8, 12, 16, 20, 24, 32, and 40px.

### Desktop application shell

- A persistent top bar, approximately 64px high, with logo, global search/command field, primary navigation, create action, notifications, and user menu.
- Feed pages use a three-column layout: 240–280px left navigation, a 640–720px central feed, and a 280–320px right rail.
- Keep the center column visually dominant. Sidebars can be sticky and independently scroll where appropriate.
- Messaging uses a purpose-built workspace: compact server rail, channel/conversation sidebar, flexible message area, and optional member/details panel.
- Use max-width containers on discovery, profile, and settings pages so ultra-wide displays do not stretch content excessively.

### Tablet

- Collapse the right rail first.
- Convert the left navigation to an icon rail or slide-over drawer.
- Preserve a focused content column and keep primary creation actions reachable.
- Messaging may show two panes, with details in a drawer.

### Mobile

- Use a bottom navigation for Home, Explore, Create, Messages, and Profile.
- Show one primary pane at a time; channels, conversations, member lists, and details become navigable sheets or full pages.
- Respect safe areas and place composer controls above the virtual keyboard.
- Do not simply shrink desktop sidebars.

## Core Components and States

Design a reusable component library containing:

- Brand mark, wordmark, app icon, and favicon concepts.
- Primary, secondary, ghost, destructive, and icon buttons in all states.
- Inputs, text areas, search fields, selects, sliders, toggles, checkboxes, radio groups, and segmented controls.
- Avatar sizes, avatar groups, online/idle/do-not-disturb/offline indicators, and role badges.
- Topic chips, filter pills, category tags, status badges, and notification counters.
- Cards, media frames, popovers, dropdown menus, tooltips, tabs, accordions, dialogs, drawers, and command palette.
- Toasts and inline feedback for success, warning, error, connection loss, and optimistic actions.
- Skeletons, progress indicators, empty states, first-use hints, permission prompts, and retry states.
- Post cards, comment threads, message rows, reaction chips, attachment previews, link previews, polls, and shared-file tiles.
- Voice/video controls, participant tiles, active-speaker treatment, screen-share layout, and network-quality state.
- Charts and moderation metrics for administrative surfaces.

Show default, hover, focus-visible, active, selected, disabled, loading, unread, error, and destructive-confirmation variants. Use clear focus rings and minimum 44 × 44px touch targets where controls are used on touch devices.

## Screens and Product Flows

### 1. Public Landing Page

- Distinct Pingpong wordmark and an animated two-way “ping” motif.
- Hero message such as “Find your people. Keep the conversation moving.”
- Product preview combining a personalized feed, community channel, and live call.
- Clear “Create account” and “Sign in” actions.
- Sections for intelligent discovery, communities, real-time conversation, voice/video, and safety.
- Authentic social content previews rather than abstract dashboard charts.
- Trust, privacy, and community-safety messaging in the footer.

### 2. Authentication

Design sign in, sign up, email verification, forgot password, password reset, and OAuth callback states.

- Split-screen desktop composition with expressive community imagery or an abstract conversational collage.
- Focused form card with email, username, password, validation, password visibility, and terms acknowledgement.
- Google OAuth as an alternative sign-in method.
- OTP verification using six clear fields, resend timer, change-email action, and success state.
- Include invalid credentials, expired code, loading, offline, and account-banned states.

### 3. Interest Onboarding

- A short, transparent multi-step flow explaining that selections improve recommendations.
- Selectable topic grid: technology, gaming, music, film, design, sports, books, science, travel, food, fashion, finance, wellness, art, and local communities.
- Suggested creators and communities based on selected interests.
- Profile setup with avatar, display name, username, and short bio.
- Step indicator, back/skip actions, selection minimum, and final personalized preview.
- Provide an explicit “You can change this anytime” reassurance.

### 4. Home Feed

- Tabs for “For You” and “Following,” with a clear but subtle explanation of recommendation mode.
- Inline post composer with avatar and “Share something with your circle…” prompt.
- Rich post cards with author identity, follow state, timestamp, audience, text, topic tags, adaptive media grid, and overflow menu.
- Like, comment, share, and save actions with visible counts and immediate feedback.
- Thread preview, mutual connections, “Why am I seeing this?” control, and recommendation feedback.
- Left navigation for Home, Explore, Friends, Communities, Saved, and Memories/history.
- Right rail for friend requests, online contacts, suggested communities, and trending topics.
- Include long text, image gallery, video, shared post, pending moderation, and removed-content variants.
- Include initial loading, pagination loading, empty Following feed, offline cache, and feed-error states.

### 5. Create Post Flow

- Expand from the inline composer into a modal on desktop and full-screen sheet on mobile.
- Support text, emoji, topic/category selection, multiple image/video attachments, alt text, tagging people, and audience selection.
- Reorder and remove attachments with clear upload progress and failure recovery.
- Live preview for common media arrangements.
- Draft preservation, character guidance, cancel confirmation, and publishing state.
- Show a transparent moderation message if content is processing, rejected, or requires changes.

### 6. Post Detail and Comments

- Focused post presentation with threaded discussion beneath it.
- One-level nested replies displayed clearly without excessive indentation.
- Sort comments by relevant, newest, or oldest.
- Comment composer supporting text and media.
- Like comments, reply, mention, copy link, report, edit, and delete where permitted.
- For media-heavy posts, use a lightbox layout with media on the left and discussion on the right at desktop widths.

### 7. Explore and Search

- Global search with recent searches, autocomplete, keyboard navigation, and grouped results.
- Explore landing with trending topics, recommended creators, popular communities, and curated post collections.
- Search results tabs for Top, People, Posts, Communities, and Media.
- Useful filters such as date, media type, followed accounts, and community.
- Show query corrections, no results, safe-search filtering, and loading states.

### 8. Profile

- Cover image, avatar, display name, username, bio, joined date, mutual friends, follower/following counts, and edit/follow/friend/message actions.
- Tabs for Posts, Replies, Media, and Likes or Saved where privacy permits.
- A clean masonry or structured media view alongside the standard post feed.
- Profile-owner view with completion guidance and privacy preview.
- Other-user variants for friend, pending request, following, blocked, private, suspended, and empty accounts.

### 9. Friends and Social Graph

- Tabs for Friends, Requests, Suggestions, Following, Followers, and Blocked.
- Searchable person cards with mutual friends, shared communities, and contextual actions.
- Accept, decline, cancel request, remove friend, unfollow, block, and report confirmations.
- Friendly empty states and privacy-respecting discovery controls.

### 10. Community Discovery and Server Creation

- Browse featured, trending, and topic-based public communities.
- Community cards with icon, banner, description, tags, member count, online count, and Join action.
- Community preview with overview, rules, public channel sample, moderators, and member context.
- Creation wizard for name, icon, purpose, visibility, starter template, and initial channels.
- Invite flow with shareable link, expiration, usage limits, and direct invitations.

### 11. Community Workspace and Text Channels

- A compact server rail with unread markers, selected state, folders, add server, and discovery.
- Channel sidebar with community header, collapsible channel groups, text/voice icons, unread counts, mentions, add/invite controls, and current-user panel.
- Main message timeline with grouped authors, date dividers, unread divider, replies, reactions, edited/pinned markers, attachments, and system events.
- Channel header with topic, search, pinned messages, notifications, member list, and call actions.
- Message composer with attachments, emoji, mention autocomplete, reply preview, and permission-aware state.
- Optional right panel for members, online status, roles, shared files, pins, or channel details.
- Include slow mode, read-only channel, lost connection, reconnecting, no permission, empty channel, and new-message jump states.

### 12. Direct Messages

- Conversation list with search, avatars, presence, latest-message preview, timestamp, unread count, pinned conversations, and new-message action.
- One-to-one conversation view reusing the message language without exposing server-specific controls.
- Conversation details with shared media/files, mute, search, nickname, block, and report.
- New conversation flow that searches friends and handles message requests safely.
- Read receipts and typing states should be visible but understated.

### 13. Voice and Video Rooms

- Pre-join device check for microphone, camera, speakers, background, permissions, and selected devices.
- Room layout that gracefully adapts from one speaker to a larger participant grid.
- Strong active-speaker treatment and a compact participant strip during screen sharing.
- Persistent bottom controls: microphone, camera, screen share, participants, chat, more, and leave.
- Show hand raise, muted-by-moderator, speaking, connection quality, camera unavailable, and reconnecting states.
- Allow the channel list or text chat to remain accessible without disrupting the call.
- Provide captions and keyboard-accessible call controls.

### 14. Notifications

- Header popover for quick triage and a full notifications page for history.
- Group by Today, Earlier, and This week.
- Filters for All, Mentions, Social, Communities, and System.
- Rich rows for likes, comments, friend requests, accepted requests, mentions, replies, invites, and moderation updates.
- Mark one or all as read, with a strong but quiet unread signal.
- Clicking a notification must preserve context and deep-link to the relevant object.

### 15. Saved Content and Activity History

- Saved posts organized into optional collections with privacy controls.
- Search and filter by content type or author.
- Activity history for reactions, comments, follows, and recently viewed content.
- Clear empty states, bulk remove controls, and undo feedback.

### 16. User Settings

- Two-pane settings on desktop and stacked navigation on mobile.
- Account: email, username, password, connected OAuth accounts, sessions, and account deletion.
- Profile: avatar, cover, display name, bio, and profile preview.
- Privacy and safety: discoverability, DMs, friend requests, blocked users, muted users/words, sensitive content, and data controls.
- Notifications: granular in-app and email preferences.
- Appearance: light, dark, system, density, motion reduction, and text size.
- Voice and video: input/output devices, test controls, noise suppression, and camera preview.
- Accessibility: captions, contrast, keyboard behavior, and reduced motion.

### 17. Community Administration

- Overview with community health, recent growth, active members, and moderation queue.
- Channel management with reorder, category grouping, channel type, topic, slow mode, and permissions.
- Role editor with color, hierarchy, granular permission groups, and clear warnings for elevated privileges.
- Member management with search, role assignment, timeout, mute, kick, and ban actions.
- Invite management, audit log, banned-user list, automod/rules, and report review.
- Use safe confirmation patterns and make permission inheritance understandable.

### 18. Platform Administration

- Separate, sober administrative workspace rather than consumer styling with extra buttons.
- Overview metrics for users, posts, communities, reports, bans, and system health.
- Searchable user management, content review queue, moderation details, and platform role management.
- Evidence-focused moderation panels with reason, history, reporter context, action selection, notes, and audit trail.
- Do not expose destructive controls casually; require confirmation and show consequences.

### 19. System and Edge States

Create polished designs for:

- 404 and unexpected-error pages.
- Planned maintenance and degraded real-time service.
- Offline mode and reconnection banners.
- Empty feed, no communities, no friends, no messages, no notifications, and no search results.
- Loading skeletons that match final geometry.
- Expired session, insufficient permission, banned account, deleted post, removed message, and unavailable media.
- Image/video upload failure, microphone/camera denied, call reconnecting, and unsupported browser.

## Interaction and Motion Direction

- Use 120–180ms transitions for hover and selection; 180–260ms for overlays and layout changes.
- Use spring motion selectively for reactions, notification arrival, composer expansion, and the brand “ping.”
- Provide optimistic feedback for likes, saves, reactions, and message sending, with graceful rollback on failure.
- New real-time content should appear smoothly without shifting the user’s reading position.
- Use badges and subtle edge indicators for unread content rather than aggressive animation.
- Honor `prefers-reduced-motion`; all meaning must survive with animation disabled.

## Accessibility and Inclusive Design

- Target WCAG 2.2 AA.
- Make the entire product usable by keyboard, including menus, dialogs, feeds, message actions, and calls.
- Always show a strong `:focus-visible` treatment.
- Use semantic landmarks, logical heading structure, and descriptive labels.
- Provide alt-text entry for uploaded images and captions/transcripts for video and calls.
- Announce new messages and notifications thoughtfully without overwhelming screen-reader users.
- Do not encode presence, moderation severity, or call state with color alone.
- Support 200% zoom, text enlargement, reduced motion, high contrast, and narrow reflow.
- Keep destructive actions visually distinct and reversible where possible.

## Content and Data Realism

Use realistic, diverse names, avatars, communities, interests, post copy, comments, timestamps, media ratios, and message histories. Include a healthy mix of technology, gaming, music, design, film, sports, travel, food, books, science, and local topics. Show international users and varied content lengths. Avoid lorem ipsum, repetitive placeholder names, fake engagement at implausible scale, or exclusively influencer-style content.

Example community names may include “Indie Makers,” “Night Shift Gamers,” “Saigon Street Photography,” “Design Systems Lab,” and “Weekend Runners.” Example topic labels may include React, UI Design, Lo-fi, Street Food, Premier League, Sci-Fi Books, and Machine Learning.

AI-powered recommendations should be framed with transparent, human language such as “Popular in topics you follow” or “Because you liked UI Design,” with controls to tune or dismiss suggestions. Do not present the system as sentient, and do not invent a general-purpose AI chatbot as a core finished feature.

## Deliverables

Generate a complete design presentation containing:

1. Brand foundation: logo directions, app icon, color, typography, iconography, imagery, and motion principles.
2. Token sheet: colors, spacing, radii, shadows, type scale, breakpoints, and semantic states for dark and light themes.
3. Component library with variants and interaction states.
4. High-fidelity desktop designs for every major screen and flow listed above.
5. Key tablet and mobile adaptations demonstrating true responsive behavior.
6. Click-through flow examples for onboarding, publishing a post, joining a community, starting a DM, and joining a call.
7. Empty, loading, error, offline, permission, and moderation states.
8. Accessibility annotations, focus order, responsive behavior, and interaction notes.
9. A concise handoff page describing reusable patterns and layout rules.

Present screens in organized product-flow groups, not as a random wall of mockups. Use consistent sample users and communities so the system feels like one believable product. Prioritize hierarchy, information density, readable conversation, responsive behavior, and production feasibility over decorative spectacle.

## Final Quality Bar

The result should look like a credible, funded social technology product ready for engineering handoff in 2026. It should be more refined and welcoming than a gaming-first chat client, more focused and community-oriented than a broad legacy social network, and more expressive than an enterprise collaboration tool.

The complete experience should feel **fast, alive, intelligent, safe, social, and unmistakably Pingpong**.
