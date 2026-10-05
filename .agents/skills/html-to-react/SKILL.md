---
name: html-to-react
description: Convert an existing HTML/CSS/JavaScript reference implementation into an equivalent React + TypeScript implementation inside the current codebase. Preserve layout, styling, behavior, assets, and responsive behavior while adapting the reference to the project's component structure, routing, state management, and styling conventions. Use when given an HTML page, static website, exported template, or reference implementation that should be recreated in React/TypeScript.
---

# Convert an HTML reference into React + TypeScript

Recreate the provided HTML reference inside the existing React + TypeScript
codebase.

The HTML reference is the source of truth for:

- visible structure
- layout
- styling
- assets
- responsive behavior
- interactive behavior

Do not redesign the page unless the user explicitly asks for changes.

The goal is not to mechanically paste HTML into JSX.

The goal is to preserve the reference behavior and appearance while producing clean React code that fits the existing project architecture.

When possible, render the original HTML reference and the React implementation at the same viewport and compare screenshots directly.

Core workflow:

INSPECT REFERENCE
→ INSPECT TARGET CODEBASE
→ MAP STRUCTURE
→ PORT ASSETS/STYLES
→ IMPLEMENT COMPONENTS
→ PORT INTERACTIONS
→ RUN
→ VERIFY IN BROWSER
→ FIX DIFFERENCES

# Phase 1 — Inspect the HTML reference

Before editing the React codebase, inspect the reference implementation.

Identify:

- page structure
- semantic sections
- reusable repeated elements
- CSS files
- inline styles
- JavaScript behavior
- assets
- fonts
- icons
- images
- SVGs
- responsive breakpoints
- animations
- transitions
- third-party dependencies

Determine whether the reference is:

- one static HTML file
- several pages
- an exported template
- HTML + CSS + JavaScript
- generated markup from another framework

Do not assume every element in the source should become its own React component.

# Phase 2 — Inspect the React codebase

Before creating files, inspect the existing project conventions.

Determine:

- React version and framework
- TypeScript configuration
- routing system
- styling system
- component organization
- asset organization
- icon library
- state management
- existing UI primitives
- existing layout components
- path aliases
- lint/formatting conventions

Examples may include:

- React + Vite
- Next.js
- React Router
- Tailwind
- CSS Modules
- SCSS
- styled-components
- Zustand
- Redux
- shadcn/ui
- Material UI

Follow the existing project architecture.

Do not introduce a new framework, router, CSS system, or state library merely because the reference uses one.

# Phase 3 — Establish a source-to-target mapping

Before implementing, map major pieces of the HTML reference to the React
codebase.

For example:

HTML reference:

    <header>
    <section class="hero">
    <div class="cards">
    <footer>

Possible React mapping:

    Page
    ├── Header
    ├── HeroSection
    ├── CardGrid
    │   └── Card
    └── Footer

Create components when they improve:

- reuse
- readability
- isolation
- maintainability

Do NOT create components for every trivial wrapper.

Avoid both extremes:

- one giant 1000-line component
- dozens of meaningless 3-line components

# Phase 4 — Convert HTML to JSX correctly

Translate HTML syntax to React JSX/TSX.

Common conversions include:

    class       → className
    for         → htmlFor
    tabindex    → tabIndex
    onclick     → onClick
    onchange    → onChange

Convert inline event handlers into React functions.

Do not preserve patterns such as:

    onclick="toggleMenu()"

Instead use:

    onClick={toggleMenu}

Use valid JSX attribute names.

Preserve semantic elements where appropriate:

- header
- nav
- main
- section
- article
- aside
- footer
- button
- form
- label

Do not unnecessarily replace semantic HTML with div elements.

# Phase 5 — Convert repeated markup into data-driven React

When the reference contains repeated markup, prefer rendering from typed data.

Instead of:

    <Card ... />
    <Card ... />
    <Card ... />

consider:

    const cards: CardData[] = [...]

    cards.map(...)

when the content is structurally repeated.

Define useful TypeScript types/interfaces for repeated data.

Do not over-generalize unique sections into unnecessary abstractions.

# Phase 6 — Preserve styling

The existing React project's styling system takes priority.

If the React project uses Tailwind:

- translate reference styles into Tailwind classes where practical
- preserve existing utility conventions
- use arbitrary values only when necessary for fidelity

If it uses CSS Modules:

- move relevant styles into module files
- preserve component scoping

If it uses SCSS:

- adapt the reference CSS to the project's SCSS structure

If plain CSS is already used:

- reuse that approach

Do not install a new styling library solely to port the HTML.

Preserve:

- spacing
- sizing
- colors
- typography
- border radius
- shadows
- gradients
- responsive breakpoints
- hover states
- focus states
- transitions
- animations

# Phase 7 — CSS migration rules

When copying or adapting CSS:

- remove selectors that depend on obsolete source structure
- avoid unnecessary global selectors
- avoid leaking styles into unrelated pages
- preserve CSS variables when useful
- migrate reusable design tokens into existing project tokens when appropriate
- keep responsive media queries equivalent

Watch carefully for HTML-specific selectors such as:

    body > div:nth-child(...)
    .container .item:first-child
    input:checked + label

Ensure they still work after the React component structure changes.

If structure changes invalidate a selector, rewrite the selector intentionally.

Do not blindly paste CSS and assume it still targets the correct elements.

# Phase 8 — Assets

Reuse reference assets when they are available and permitted by the project.

Handle:

- images
- SVG
- fonts
- icons
- background images
- videos
- static files

Move assets into the project's existing asset/public structure.

Update paths appropriately.

Do not leave broken source-relative paths such as:

    ../images/foo.png

when the React build system expects another location.

Prefer the project's existing icon library when it can reproduce the same icon
accurately.

Do not substitute obviously different icons merely for convenience.

# Phase 9 — Convert JavaScript behavior into React

Do not copy imperative DOM manipulation directly unless unavoidable.

Convert patterns like:

    document.querySelector(...)
    element.classList.add(...)
    element.style.display = ...
    addEventListener(...)

into React state and event handling where appropriate.

Prefer:

- useState
- useReducer
- props
- controlled components
- conditional rendering
- derived state

For example:

Reference:

    menuButton.addEventListener("click", () => {
      menu.classList.toggle("open");
    });

React:

    const [open, setOpen] = useState(false);

    <button onClick={() => setOpen(v => !v)} />

    <nav className={open ? "open" : ""} />

Avoid querying DOM elements by ID for normal application state.

# Phase 10 — Effects and browser APIs

Use `useEffect` only when synchronization with an external system is actually
needed.

Examples:

- window event listeners
- ResizeObserver
- IntersectionObserver
- timers
- third-party widgets

Clean up listeners and observers.

Do not use `useEffect` merely to reproduce logic that can be calculated during rendering.

# Phase 11 — Forms

Convert forms into normal React patterns while preserving behavior.

Preserve:

- labels
- placeholders
- validation
- disabled states
- submit behavior
- error states

Use controlled or existing project-standard form handling.

Do not break native form accessibility.

# Phase 12 — Navigation and links

Adapt navigation to the current React project's router.

If the project uses React Router, use its existing navigation primitives.

If the project uses Next.js, use its routing conventions.

Do not leave internal application navigation as plain static HTML page links when routing already exists.

External links may remain normal anchors.

Preserve:

- target behavior
- query parameters
- anchors
- active states

# Phase 13 — Accessibility

Preserve or improve accessible behavior while migrating.

Keep:

- semantic HTML
- labels
- alt text
- button semantics
- keyboard navigation
- focus states
- ARIA attributes when appropriate

Do not convert clickable buttons into clickable divs.

Do not remove accessibility attributes merely because they are not visually
important.

# Phase 14 — Responsive behavior

Match the reference responsive behavior.

Inspect:

- media queries
- responsive grids
- mobile navigation
- breakpoints
- hidden/visible elements
- typography scaling
- image resizing
- overflow behavior

Translate these behaviors into the target styling system.

Do not optimize only for the desktop screenshot if the reference contains
working responsive CSS.

# Phase 15 — Preserve behavior before refactoring

First achieve equivalent behavior and appearance.

Only then perform safe cleanup.

Do not make large architectural refactors while the migration is still
visually or functionally incorrect.

Priority:

1. correct structure
2. correct styling
3. correct behavior
4. correct responsiveness
5. cleanup/refactor

# Phase 16 — Browser verification

After implementation, run the React application in a real browser.

Verify:

- the route loads
- assets load
- no relevant console errors appear
- layout matches the HTML reference
- interactions work
- hover/focus states work
- responsive behavior remains correct

If browser automation is available, use it proactively.

For Antigravity:

- prefer the browser/browser subagent
- open both the reference and React implementation when possible
- compare screenshots and rendered structure
- inspect DOM when differences are unclear

For Codex:

- prefer Playwright or available browser tooling
- open both implementations when possible
- use screenshots plus DOM inspection
- verify relevant viewport sizes

Do not declare the migration complete solely because TypeScript compiles.

# Phase 17 — Visual equivalence loop

When the original HTML can be rendered locally, treat it as the visual source of
truth.

Recommended loop:

REFERENCE HTML
      ↓
REFERENCE SCREENSHOT

REACT IMPLEMENTATION
      ↓
REACT SCREENSHOT

REFERENCE SCREENSHOT
      ↓
COMPARE
      ↑
REACT SCREENSHOT
      ↓
IDENTIFY LARGEST DIFFERENCE
      ↓
INSPECT DOM / CSS
      ↓
FIX
      ↓
RELOAD
      ↺

Compare:

1. structure
2. dimensions
3. spacing
4. typography
5. colors
6. borders/shadows
7. media
8. responsive behavior

Use the `match-ref` workflow when appropriate.

# Phase 18 — Functional equivalence

Visual fidelity is not sufficient when the HTML reference contains interaction.

Test relevant behavior such as:

- dropdowns
- modals
- tabs
- accordions
- carousels
- forms
- menus
- search
- filters
- animations
- navigation

The React implementation should behave equivalently unless the user explicitly requests different behavior.

# React/TypeScript rules

Use TypeScript rather than falling back to JavaScript.

Avoid unnecessary `any`.

Type:

- component props
- state where inference is insufficient
- event handlers when useful
- repeated data models
- callback parameters
- API-like structures from the reference

Do not add complicated generic types merely for theoretical purity.

Keep types proportional to the complexity of the page.

# Preserve existing application behavior

The migration must not unnecessarily break:

- authentication
- routing
- API calls
- global state
- theme handling
- existing layouts
- other pages

If the target route already exists, modify it carefully rather than replacing unrelated application infrastructure.

# Anti-patterns

Do NOT:

- paste the entire HTML into one React component without adapting it
- use `dangerouslySetInnerHTML` to avoid doing the migration
- embed the old page in an iframe unless explicitly requested
- recreate the whole project from scratch
- install unnecessary libraries
- retain imperative DOM manipulation for ordinary UI state
- create a component for every div
- make everything generic prematurely
- replace working project infrastructure
- remove responsiveness
- ignore console/runtime errors
- claim success because the page compiles
- redesign the reference without permission
- change visible content unnecessarily
- replace assets with arbitrary placeholders when the original assets exist

# Handling conflicts with the existing codebase

When the HTML reference conflicts with current project conventions:

1. preserve visible behavior and design
2. adapt implementation details to the current project
3. reuse existing infrastructure
4. avoid duplicating existing shared components

Examples:

Reference uses Bootstrap but target uses Tailwind:

    Reproduce the Bootstrap appearance using Tailwind.
    Do not install Bootstrap unless explicitly requested.

Reference uses jQuery:

    Reimplement the behavior with React.
    Do not add jQuery.

Reference uses a static `<a href="/profile.html">`:

    Adapt it to the project's router.

Reference manipulates the DOM directly:

    Convert that state into React state where practical.

# Completion criteria

The conversion is complete when:

- the page is implemented in React + TypeScript
- the original HTML is no longer required at runtime
- structure matches the reference
- styling closely matches the reference
- assets render correctly
- interactions behave equivalently
- responsive behavior is preserved
- the implementation follows the current project's conventions
- no relevant runtime or TypeScript errors remain
- browser verification has been performed

# Final response

Report:

- which page/route was migrated
- major React components created or reused
- how reference JavaScript behavior was converted
- how styles/assets were migrated
- whether browser verification was performed
- any remaining visual or functional differences

If browser verification was not possible, state that explicitly.

Do not claim equivalence without verifying the rendered React page.