---
name: Kinetic Horizon
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#464555'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#ae3115'
  on-secondary: '#ffffff'
  secondary-container: '#fd6a49'
  on-secondary-container: '#640f00'
  tertiary: '#005338'
  on-tertiary: '#ffffff'
  tertiary-container: '#006e4b'
  on-tertiary-container: '#67f4b7'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#ffdad2'
  secondary-fixed-dim: '#ffb4a3'
  on-secondary-fixed: '#3d0600'
  on-secondary-fixed-variant: '#8c1900'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-xl:
    fontFamily: DM Sans
    fontSize: 56px
    fontWeight: '700'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-xl-mobile:
    fontFamily: DM Sans
    fontSize: 38px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: DM Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: DM Sans
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: DM Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: DM Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: DM Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: DM Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: 0em
  body-md:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  body-sm:
    fontFamily: DM Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.005em
  label-md:
    fontFamily: DM Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: DM Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.25rem
  gutter-mobile: 0.75rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system embodies a forward-looking 2026 digital atmosphere: kinetic, socially frictionless, responsive, and deeply human. It fuses the rapid responsiveness of synchronous team communication platforms with the discovery, rich media, and personal identity of modern social platforms.

### Aesthetic Paradigm
The visual language merges **Refined Modernism** with **Dynamic Glassmorphic Elevation**:
- **Layered Surfaces:** Airy, soft porcelain surfaces tinted with atmospheric cool slate, floating over subtle structural shadows.
- **Rhythmic Color Play:** The dialogue between primary and secondary accents symbolizes the "ping-pong" interplay—instant messaging, call-and-response, fluid back-and-forth communication.
- **Micro-tactility:** Interactive items evoke subtle physical presence through inner highlights, light borders, and fluid scale transformations (1.00 to 0.98 on press) rather than heavy skeuomorphic textures.
- **Clarity in Velocity:** Information hierarchy is strictly controlled to maintain effortless readability during high-velocity chat streams and multi-stream live video rooms.

## Colors

The palette drives a lively conversational rhythm while guaranteeing AAA accessibility compliance across text streams, status states, and call interfaces.

### Role Mapping
- **Primary (`#4F46E5` / `#6366F1`):** Electric Indigo anchors structural navigation, primary actions, active community indicators, and mention tags. It signals focus, connection, and tech-forward refinement.
- **Secondary (`#FF6B4A` / `#FF5733`):** Radiant Coral provides energetic counterpoints for reactions, hot topics, notification pings, live broadcasting markers, and dynamic interaction highlights.
- **Tertiary (`#10B981`):** Fresh Emerald is reserved for live audio/video indicator rings, member active presence, real-time sync states, and verification indicators.
- **Neutrals (`#0F172A` to `#F8FAFC`):** Balanced, cool-slate neutrals prevent visual fatigue across heavy reading flows. Pure white (`#FFFFFF`) forms the elevated foreground layer, `#F8FAFC` frames main canvases, and `#F1F5F9` differentiates auxiliary sidebars and channel panels.

### Surface Color Logic
- `surface-canvas`: `#F8FAFC` (App base canvas)
- `surface-panel`: `#F1F5F9` (Left/Right sidebars, server rail, channel directories)
- `surface-card`: `#FFFFFF` (Social feed cards, chat bubbles, modal dialogs)
- `surface-overlay`: `rgba(255, 255, 255, 0.82)` with `backdrop-filter: blur(16px)` (Floating call HUDs, top app bars, sticky headers)
- `border-subtle`: `#E2E8F0`
- `border-prominent`: `#CBD5E1`

## Typography

The type system prioritizes rhythm, instant comprehension, and friendly geometry. **DM Sans** delivers geometric crispness balanced with humanist warmth, preventing the sterile feel common in technical chat applications.

### Typographic Hierarchy Guidelines
- **Expressive Titles:** `display-xl` and `headline-lg` feature tight negative letter-spacing for impact in community discovery banners and profile headers.
- **High-Density Messaging:** Chat logs default to `body-md` (14px/22px) to optimize screen real estate while protecting line separation during fast updates.
- **Metadata and Badges:** `label-md` and `label-sm` employ uppercase or bold weights with expanded tracking (`0.02em`–`0.04em`) to ensure instant legibility on micro-surfaces, timestamps, channel topic tags, and pill counters.
- **Tabular Figures:** Number counters, timestamps, and live participant metrics utilize OpenType tabular numbers (`tnum`) to eliminate layout twitching when live data updates.

## Layout & Spacing

The layout balances continuous community navigation with broad, scannable content streams. It is architected on an **Adaptive Multi-Pane Structure** governed by an 8pt base grid with a 4pt sub-grid for micro-alignments.

### Responsive Breakpoints & Composition
- **Desktop (≥ 1280px):**
  - **4-Pane Workspace:** 
    - Server Rail: Fixed `72px`
    - Channel & Conversation Tree: Fixed `260px`
    - Main Dynamic Stage (Feed / Chat Stream / Video Grid): Flexible fluid space (min `600px`)
    - Contextual Sidebar (Active Voice Stage / Member Details / Thread Pane): Fixed `320px`
  - Outer margin is set to `2rem`, and internal column gutters sit at `1.25rem`.
- **Tablet (768px – 1279px):**
  - Contextual sidebar collapses into an overlay slide-out drawer.
  - Channel panel remains collapsible or dockable as a `64px` iconified strip.
  - Gutters settle at `1rem`.
- **Mobile (< 768px):**
  - Single active pane layout driven by a bottom sheet navigation matrix and gesture swipe actions.
  - Canvas margin shrinks to `1rem` with `0.75rem` gutters between feed items.
  - Full edge-to-edge chat views preserve vertical density.

## Elevation & Depth

Depth in this design system is created through **Luminous Stratification**—a combination of soft atmospheric drop shadows, crisp border definition, and frosted translucent overlays.

### Elevation Hierarchy
- **Level 0 (Flat / Canvas):** `#F8FAFC`. Base background container; no shadow.
- **Level 1 (Panels & Sub-tracks):** `#F1F5F9` with a single separating outline of `1px solid #E2E8F0`.
- **Level 2 (Interactive Cards & Stream Cards):** `#FFFFFF`, `box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05), 0 2px 6px -1px rgba(15, 23, 42, 0.02)`, bordered by `1px solid #F1F5F9`.
- **Level 3 (Dropdowns, Popovers, Active Hover States):** `#FFFFFF`, `box-shadow: 0 12px 32px -4px rgba(79, 70, 229, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.04)`. Introduces a subtle indigo-tinted atmospheric bloom.
- **Level 4 (Floating Call HUD & Modals):** Translucent white surface `rgba(255, 255, 255, 0.88)` with `backdrop-filter: blur(20px)`, `border: 1px solid rgba(255, 255, 255, 0.60)`, and `box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.14)`.

### Lighting & Highlight Signatures
Every elevated card and floating component utilizes an ultra-fine internal top-edge highlight (`inset 0 1px 0 0 rgba(255, 255, 255, 0.8)`) to catch perceived ambient light, creating depth without heavy outlines.

## Shapes

The design system employs a refined geometric hierarchy rooted in friendly, modern curvatures. 

- **Containers & Feed Cards:** Standardized on `rounded-2xl` (`1rem` / `16px`) for structural stability and balanced content containment.
- **Interactive Modals & Large Canvas Overlays:** Standardized on `rounded-3xl` (`1.5rem` / `24px`) to produce soft, modern focal framing.
- **Badges, Action Chips, and Call Controls:** Fully pill-shaped (`rounded-full` / `9999px`) to invite touch, convey fluid momentum, and distinguish interactive metadata from structured cards.
- **Inner Micro-Elements (Input Fields, Nested Media):** Set to `rounded-lg` (`0.5rem` / `8px`) or `rounded-xl` (`0.75rem` / `12px`) preserving proportional corner geometry (nested radius = parent radius minus padding).

## Components

### Buttons
- **Primary:** Filled with Electric Indigo (`#4F46E5`), high-contrast white text (`#FFFFFF`), `font-weight: 600`, pill-shaped (`rounded-full`) or smooth rounded (`rounded-xl` for compact inline toolbars). On hover: scales up to `1.02` with an ambient glow (`box-shadow: 0 8px 20px -4px rgba(79, 70, 229, 0.35)`). Active: scale `0.98`.
- **Secondary / Action ("Bounce"):** Filled with Warm Coral (`#FF6B4A`), white text. Used for "Go Live", "Raise Hand", and primary reaction events.
- **Ghost & Neutral:** Surface `#FFFFFF` with `1px solid #E2E8F0`, slate text (`#334155`). On hover: background shifts to `#F1F5F9`.

### Chips & Badges
- **Pill Badges:** Capsule form (`rounded-full`), `space-xs` vertical padding, `space-sm` horizontal padding.
- **Status Indicator Badges:** 
  - Live/Online: Mint green dot (`#10B981`) paired with soft emerald background (`rgba(16, 185, 129, 0.12)`). Includes a subtle CSS pulse animation for live voice/video channels.
  - Ping Counters: Radiant coral (`#FF6B4A`) with white text, font size `11px`, bold weight.

### Cards & Feed Items
- **Structure:** Background `#FFFFFF`, radius `rounded-2xl`, border `1px solid #E2E8F0`. Padding `space-lg`.
- **Header:** Left-aligned avatar with status ring, handle, time distance token (`body-sm`, neutral text), right-aligned action menu trigger.
- **Media Containers:** Clamped radius `rounded-xl` with an ultra-subtle dark inner outline (`inset 0 0 0 1px rgba(0, 0, 0, 0.05)`) to cleanly separate user-generated media from card surfaces.
- **Footer Interaction Bar:** Pill-shaped pill clusters for comments, reshares, and threaded reactions with dynamic counters.

### Input Fields & Chat Composer
- **Input Field:** Rounded `rounded-xl`, background `#F8FAFC`, border `1px solid #E2E8F0`. Focus state: border shifts to `#4F46E5` accompanied by an indigo glow ring (`box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15)`).
- **Rich Chat Composer:** Floating container nested at bottom of view. Features pill-shaped utility actions (voice memo, emoji picker, attachment clip) and an expanding multi-line text input with instant send button transition.

### Checkboxes, Toggles & Radios
- **Toggles:** Pill form (`44px` width, `24px` height). Unchecked: `#E2E8F0`. Checked: `#4F46E5`. Knob: Pure white with elevation shadow sliding with spring physics.
- **Checkboxes:** `rounded-md` (`6px`), border `#CBD5E1`. Checked: Filled `#4F46E5` with clean white micro checkmark.

### Specialized Component: Floating Call & Video HUD
- A floating capsule-dock (`rounded-full`) anchored `24px` from bottom viewport center.
- Background: Translucent frosted white `rgba(255, 255, 255, 0.88)` with `backdrop-filter: blur(20px)` and shadow elevation Level 4.
- Contains circular control buttons (`44px` diameter) for Mute, Camera Toggle, Screen Share, and a dedicated Red-Coral End Call button (`#EF4444`).