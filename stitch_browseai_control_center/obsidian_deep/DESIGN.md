---
name: Obsidian Deep
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#bbc9cd'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#859397'
  outline-variant: '#3c494c'
  surface-tint: '#2fd9f4'
  primary: '#8aebff'
  on-primary: '#00363e'
  primary-container: '#22d3ee'
  on-primary-container: '#005763'
  inverse-primary: '#006877'
  secondary: '#bcc7de'
  on-secondary: '#263143'
  secondary-container: '#3e495d'
  on-secondary-container: '#aeb9d0'
  tertiary: '#d0ddff'
  on-tertiary: '#002e6a'
  tertiary-container: '#a5c1ff'
  on-tertiary-container: '#004ba5'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#a2eeff'
  primary-fixed-dim: '#2fd9f4'
  on-primary-fixed: '#001f25'
  on-primary-fixed-variant: '#004e5a'
  secondary-fixed: '#d8e3fb'
  secondary-fixed-dim: '#bcc7de'
  on-secondary-fixed: '#111c2d'
  on-secondary-fixed-variant: '#3c475a'
  tertiary-fixed: '#d8e2ff'
  tertiary-fixed-dim: '#adc6ff'
  on-tertiary-fixed: '#001a42'
  on-tertiary-fixed-variant: '#004395'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-xs:
    fontFamily: Geist
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 12px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  sidebar-width: 240px
  chat-width: 600px
  workspace-min: 400px
  gutter: 1px
  padding-page: 16px
  padding-item: 12px
---

## Brand & Style

This design system is engineered for high-performance AI orchestration. It evokes a sense of **industrial precision**, **intellectual focus**, and **technical mastery**. The brand personality is that of a sophisticated "co-pilot"—unobtrusive but incredibly capable.

The visual style is a hybrid of **Minimalism** and **Glassmorphism**, specifically tailored for a pro-grade developer/analyst experience. It utilizes a "Deep Dark" aesthetic where hierarchy is defined by varying levels of charcoal luminescence rather than traditional shadows. The interface prioritizes high-density information display without sacrificing legibility, using thin strokes and subtle gradients to denote interactivity and state changes.

Key attributes:
- **Architectural Integrity:** Strong vertical and horizontal lines create a sense of structural permanence.
- **Translucency:** Subtle background blurs provide context without distraction.
- **Technical Accents:** Cyan and blue highlights evoke digital precision and "active" processing.

## Colors

The palette is anchored in a monochromatic "Deep Dark" spectrum to minimize eye strain during long-term use.

- **Background (#0A0A0A):** The foundation of the entire application. Pure, deep, and absorptive.
- **Surface (#121212):** Used for primary UI panels (sidebar, message column). 
- **Elevated Surface (#1C1C1C):** Used for interactive cards and floating glass elements.
- **Accents:** Cyan (#22D3EE) is reserved for primary actions and "Agent" active states. A muted Blue (#3B82F6) is used for secondary indicators and information logs.
- **Borders (#262626):** Critical for the high-density look. All panels are separated by 1px solid charcoal strokes to maintain crisp structural definition.

## Typography

The typography system relies on variable sans-serif faces to provide a "technical-humanist" feel. 

- **Hanken Grotesk** is used for headers and primary UI titles, offering a modern, sharp geometric profile.
- **Inter** handles the heavy lifting of message logs and body content, chosen for its exceptional legibility at small sizes.
- **Geist** (Monospaced style) is utilized for labels, metadata, and status indicators to reinforce the developer-centric aesthetic.

All weights are kept lean (400 to 600) to maintain a sleek, lightweight visual footprint. Letter spacing is slightly tightened on headlines for a compact feel and loosened on small labels for clarity.

## Layout & Spacing

The layout follows a **Three-Pane Fixed-Fluid Model**:
1. **Left (Navigation):** 240px fixed width. Minimalist, focused on high-level orchestration.
2. **Center (Communication/Log):** 600px fixed width. The primary input/output feed.
3. **Right (Workspace):** Fluid. The expansive area where the AI performs tasks or renders interfaces.

**The Gridless Border System:** Panels are not separated by whitespace, but by **1px solid strokes (#262626)**. This creates a "monolithic" look where the UI feels like a single, integrated piece of hardware. Internal padding is tight (12px - 16px) to maximize information density.

## Elevation & Depth

Depth is achieved through **Luminance Layering** rather than traditional drop shadows:
- **Level 0 (Background):** #0A0A0A.
- **Level 1 (Panels):** #121212.
- **Level 2 (Active States/Modals):** Glassmorphism. Apply `backdrop-filter: blur(12px)` and a semi-transparent surface (#FFFFFF05) with a 1px inner border of #FFFFFF10.

Shadows, when used (e.g., on context menus), must be extremely subtle: 20px blur, 0% offset, and 40% opacity of the #000000 base.

## Shapes

The design system uses a **Soft (Level 1)** roundedness approach. 
- Primary containers and input fields use a **4px (0.25rem)** radius.
- Larger workspace panels or prominent cards use **8px (0.5rem)**.
- This low-radius philosophy maintains the "professional tool" aesthetic, avoiding the overly friendly appearance of high-radius "consumer" apps.
- Interactive icons and small buttons may use "pill" shapes (100px) only when they represent floating actions.

## Components

### Buttons & Inputs
- **Primary Action:** Solid Cyan (#22D3EE) background with dark text. No border.
- **Secondary Action:** Ghost style. Transparent background, 1px charcoal border. Highlighting to #1C1C1C on hover.
- **Input Fields:** Flat #121212 background with a 1px border. Focus state changes border color to Primary Cyan.

### Messaging & Logs
- **Log Items:** Rounded-sm containers with subtle gray borders. 
- **Message Bubbles:** No heavy bubbles. Use a "stream" layout where text is separated by vertical rhythm. The AI response is distinguished by a subtle left-hand accent line or a specific "Agent" icon.

### Floating Panels (Glass)
- Used for "Manus's Computer" or floating toolbars. 
- Must feature a 1px border (#FFFFFF15) and a background blur to maintain readability over the complex workspace background.

### Chips & Badges
- Used for "Status" or "Plugins." Small, capitalized Geist Mono font. Backgrounds are low-opacity versions of their status color (e.g., low-opacity Green for "Success").