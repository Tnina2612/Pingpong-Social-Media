---
name: match-ref-ui
description: Match a web page or component to a reference image by looping — open the page in a browser, take a screenshot at the target viewport, compare it to the reference, fix the biggest visual mismatch, and repeat until closely matched. Use when asked to make a React/TypeScript page match a reference screenshot, design, mockup, or existing website.
---

# Match a web page to a reference image

Open the implementation in a browser at the target viewport, take a screenshot, compare it to the reference image, fix the most important visual mismatch, and repeat.

Stay in this loop until the page closely matches the reference or a stopping condition is reached.

Use browser automation whenever available.

For Antigravity:
- Prefer the built-in browser/browser subagent.
- Use browser screenshots and DOM inspection during verification.
- Keep the browser session open between iterations when possible.

For Codex:
- Prefer Playwright or another available browser automation tool.
- Use browser screenshots for visual comparison.
- Use DOM inspection, accessibility snapshots, and computed styles when available.
- Keep the development server and browser session alive between iterations when possible.

Do not replace browser verification with reasoning from source code alone.

## Workflow

1. Start the development server if it is not already running.
2. Open the target page in the browser.
3. Set the browser viewport to the same dimensions as the reference image when known. Otherwise, use the viewport specified by the user or infer the most appropriate desktop/mobile viewport from the reference.
4. Take a screenshot of the page.
5. Compare the implementation screenshot with the reference image region by region, top to bottom.
6. Identify the highest-priority visual mismatch.
7. Inspect the relevant DOM, React component, and CSS/Tailwind styles before changing code.
8. Make the smallest targeted change that fixes the mismatch.
9. Reload the page and take another screenshot.
10. Repeat from step 5.

Do not consider the task complete merely because the page renders correctly. Always visually verify the implementation in the browser after making changes.

## Compare region by region

Do not eyeball the entire page at once.

Break the page into meaningful visual regions, for example:

- navigation/header
- hero
- main content
- cards/lists/grids
- sidebars
- forms
- calls to action
- footer

For each region, compare its outer layout first, then its internal elements.

## Compare everything, in this order

Structure before cosmetics. Do not spend time tuning colors, shadows, or small
spacing while the layout itself is still wrong.

1. **Structure**
   - elements present, missing, or extra
   - element order
   - layout type: block, flex, grid, absolute positioning
   - rows and columns
   - wrapping behavior
   - container hierarchy
   - full-width vs constrained sections

2. **Dimensions & proportions**
   - page/container width
   - max-width
   - section heights
   - element width and height
   - image and media aspect ratios
   - relative proportions
   - viewport-relative sizing

3. **Position & spacing**
   - margins
   - padding
   - flex/grid gaps
   - alignment
   - centering
   - section separation
   - offsets
   - edge-to-edge vs contained layout

4. **Typography**
   - font family
   - font size
   - font weight
   - line height
   - letter spacing
   - text transform/case
   - color
   - alignment
   - wrapping
   - truncation
   - maximum text width

5. **Color**
   - page background
   - section backgrounds
   - text colors
   - borders
   - gradients
   - opacity
   - overlays

6. **Shape & depth**
   - border radius
   - border width/style
   - shadows
   - blur
   - backdrop blur
   - glass effects
   - dividers

7. **Images & media**
   - dimensions
   - aspect ratio
   - object-fit
   - object-position
   - clipping
   - border radius
   - overlays

8. **Icons & controls**
   - correct icon/glyph
   - filled vs outlined
   - dimensions
   - stroke weight
   - color
   - position
   - alignment with text
   - button/input dimensions and states

9. **Responsive behavior**
   - breakpoints
   - wrapping
   - stacking
   - hidden/visible elements
   - responsive padding
   - responsive typography
   - grid column changes

Only investigate responsive behavior beyond the current viewport when the
reference set or user request includes multiple viewport sizes.

## Browser and DOM inspection

Use browser inspection when visual differences are difficult to diagnose.

Prefer measuring actual rendered values instead of guessing:

- bounding boxes
- computed width/height
- padding and margin
- font size and line height
- flex/grid properties
- element positions
- overflow
- computed styles

Use screenshots to determine **what looks wrong** and DOM/computed styles to
determine **why it is wrong**.

Do not repeatedly guess CSS values when they can be measured from the rendered
page.

## React and CSS rules

- Reuse existing components and styles when practical.
- Preserve the project's existing styling approach:
  - Tailwind → use Tailwind
  - CSS Modules → use CSS Modules
  - styled-components → use styled-components
  - plain CSS/SCSS → follow the existing structure
- Do not introduce a new styling library solely to match the reference.
- Avoid unnecessary component rewrites when a targeted style/layout change is
  sufficient.
- Do not hardcode large amounts of absolute positioning merely to match one
  screenshot unless the reference clearly requires absolute positioning.
- Prefer normal responsive layout techniques such as flexbox and CSS Grid.
- Preserve existing functionality while changing presentation.

## Rules

- **Ignore dynamic content differences.**
  Different photos, usernames, counts, timestamps, generated text, or API data
  are not mismatches unless the user explicitly asks to match that content.

- **Do not ignore content-driven layout differences.**
  If different content changes wrapping, height, alignment, or spacing, account
  for the resulting layout difference without unnecessarily replacing the
  content.

- **Use a consistent viewport.**
  Do not compare screenshots taken at different viewport sizes.

- **Fix the biggest mismatch first.**
  A wrong container width or layout structure takes priority over a 2px border
  radius difference.

- **Make targeted changes.**
  Avoid changing unrelated components while fixing a visual mismatch.

- **Verify every meaningful change.**
  After modifying the UI, reload and inspect another screenshot.

- **Watch for regressions.**
  A change that improves one region must not significantly worsen regions that
  already matched.

- **Stop after 6 rounds**, or when a specific mismatch survives two targeted fix
  attempts. Report that mismatch instead of blindly trying a third variation.

- Finish by listing any remaining visible differences and the likely reason for
  each one.

## Completion criteria

The task is complete when:

- page structure matches the reference
- major dimensions and proportions match
- spacing and alignment closely match
- typography closely matches
- colors, borders, radii, and shadows closely match
- no obvious visual regression remains
- the final implementation has been verified with a fresh browser screenshot

Do not claim the page matches the reference without performing the final browser
verification.