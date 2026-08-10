---
name: Luminous DTF
colors:
  surface: '#f7fafc'
  surface-dim: '#d7dadc'
  surface-bright: '#f7fafc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f4f6'
  surface-container: '#ebeef0'
  surface-container-high: '#e5e9eb'
  surface-container-highest: '#e0e3e5'
  on-surface: '#181c1e'
  on-surface-variant: '#594139'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eef1f3'
  outline: '#8d7168'
  outline-variant: '#e1bfb5'
  surface-tint: '#ab3500'
  primary: '#ab3500'
  on-primary: '#ffffff'
  primary-container: '#ff6b35'
  on-primary-container: '#5f1900'
  inverse-primary: '#ffb59d'
  secondary: '#585e6c'
  on-secondary: '#ffffff'
  secondary-container: '#dde2f3'
  on-secondary-container: '#5e6473'
  tertiary: '#555f71'
  on-tertiary: '#ffffff'
  tertiary-container: '#909aae'
  on-tertiary-container: '#283243'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbd0'
  primary-fixed-dim: '#ffb59d'
  on-primary-fixed: '#390c00'
  on-primary-fixed-variant: '#832600'
  secondary-fixed: '#dde2f3'
  secondary-fixed-dim: '#c1c6d7'
  on-secondary-fixed: '#161c27'
  on-secondary-fixed-variant: '#414754'
  tertiary-fixed: '#d9e3f9'
  tertiary-fixed-dim: '#bdc7dc'
  on-tertiary-fixed: '#121c2c'
  on-tertiary-fixed-variant: '#3d4759'
  background: '#f7fafc'
  on-background: '#181c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '800'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: '1.3'
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-bold:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1'
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-desktop: 64px
  margin-mobile: 20px
---

## Brand & Style
The brand personality is **Professional, Energetic, and Precise**. As a DTF (Direct to Film) printing service, the UI must reflect technical excellence while maintaining the vibrant creativity of the print industry. The target audience includes local Algerian entrepreneurs, clothing brands, and creative individuals who value speed and quality.

The design style is **Corporate Modern with a High-Contrast Edge**. It utilizes generous whitespace to allow product photography to breathe, paired with aggressive primary accents to guide the user's eye toward conversion points. The aesthetic is "premium industrial"—clean enough for B2B trust, but bold enough for the fashion world.

## Colors
The palette is built on high-energy contrast. **Energetic Orange** is the "action" color, reserved exclusively for primary buttons, alerts, and active states. **Deep Navy** provides the structural grounding, used for headers, typography, and heavy-weight icons to establish authority.

The background uses a cool-toned **Neutral White (#F7FAFC)** to differentiate from the pure white cards (#FFFFFF) used in product grids. This subtle shift creates a layered effect that reduces eye strain during long customization sessions.

## Typography
This design system uses **Inter** exclusively to lean into its systematic, utilitarian nature. High-weight headings (700-800) are used to create clear information hierarchy in the shopping experience.

- **Display levels** use tight tracking and leading for a compact, editorial feel.
- **Body copy** uses a slightly increased line-height (1.6) to ensure technical printing specifications are easy to digest.
- **Labels** are often uppercase with increased tracking to distinguish metadata from content.

## Layout & Spacing
The layout follows a **12-column fluid grid** for desktop and a **single-column stack** for mobile. 

A **Product-Focused Grid** logic is applied: product cards should always maintain a consistent aspect ratio (preferably 4:5) to showcase the verticality of t-shirt prints. 

Spacing follows a strict 8px linear scale. Section vertical padding should be aggressive (80px–120px) on landing pages to emphasize the "Premium" positioning. On functional dashboard pages (order tracking), spacing should tighten to 48px to improve information density.

## Elevation & Depth
Depth is achieved through **Tonal Layering** and **Soft Ambient Shadows**. 

1. **The Base Layer:** The #F7FAFC background.
2. **The Content Layer:** White (#FFFFFF) cards with a 1px border (#E2E8F0) and a very soft, diffused shadow (0px 4px 20px rgba(26, 32, 44, 0.05)).
3. **The Interaction Layer:** Hovered states increase shadow spread and lift the element slightly (2px) to provide tactile feedback.

Avoid heavy black shadows; use the Deep Navy (#1A202C) at 5-10% opacity for shadow tints to keep the design looking "expensive."

## Shapes
In alignment with the "2xl" requirement, the shape language is distinctly friendly but structured. 

- **Standard Elements:** Buttons and small cards use 0.5rem (8px).
- **Large Containers:** Product cards and hero images use "rounded-2xl" (1.5rem / 24px).
- **Search Bars & Input:** Use 0.5rem (8px) to maintain a sense of precision and "tool-like" functionality.

## Components

### Buttons
- **Primary:** Solid #FF6B35 with white text. High-contrast, 0.5rem roundedness. No gradient.
- **Secondary:** Transparent background with a 2px #1A202C border.
- **Action Icons:** Encased in circular (#FFFFFF) containers with a subtle shadow.

### Input Fields
- Use a 1px #E2E8F0 border that transitions to #FF6B35 on focus.
- Labels sit above the input in `label-bold` style for maximum clarity.

### Product Cards
- Large 24px corner radius.
- Imagery should be isolated on light gray or white backgrounds.
- Price is always displayed in `headline-sm` using the Deep Navy color.

### Customization Progress Bar
- A specific component for the DTF order flow. Uses a thin #E2E8F0 track with a #FF6B35 fill to indicate step completion.

### Status Chips
- For order tracking (e.g., "Printing", "Shipped"). Use low-saturation background tints of the status color with high-saturation text to ensure they don't compete with the Primary Action buttons.