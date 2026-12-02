---
name: forwhis-maotaui-ui
description: Use when changing the forwhis-new frontend navigation, profile, activity feed, forms, icons, fonts, theme, or responsive layout.
---

# forwhis-new MaoTaUI UI

## Dependency chain

- UI controls use MaoTaUI custom elements and `.mt-*` APIs.
- Icons use `<mao-icon>` or a MaoTaUI component that renders icons internally.
- Never import Lucide or another icon package directly in this project.
- Never hand-author SVG paths or draw functional icons with CSS or Unicode glyphs.
- Web fonts come from `maotaui/styles.css`; do not add a second font source.

## Components

- Use `<mao-card><div class="mt-card-body">...</div></mao-card>`.
- Use `.mt-card-header` and `.mt-card-footer` for card structure.
- Prefer `mao-button`, `mao-segmented`, `mao-text-field`, `mao-text-area`, `mao-reaction`, and `mao-dialog`.
- Boolean custom-element attributes are present/absent; bind `undefined` rather than `false`.
- Check the installed MaoTaUI registry/types when changing attributes or events.

## Product conventions

- Default theme is dark through `lyxy:theme`.
- Typography is Noto Sans SC supplied by MaoTaUI.
- Follow the installed MaoTaUI component and token language over legacy `forestwhisper` page styling.
- Use solid surfaces and spacing for hierarchy. Avoid decorative gradients, oversized watermarks, and animation-heavy page headers unless explicitly requested.
- Sidebar preference is `lyxy:sidebar:open`.
- Desktop sidebar is 240px expanded or 72px compact; mobile starts hidden.
- Keep sidebar icons neutral; only the current destination may use the primary color.
- The top bar must stay visually quieter than the sidebar: use a small brand mark and neutral account control, with no border or promotional subtitle.
- The optional right rail is hidden at `1280px` and below.
- Post actions use 17px icons, 28px control height, and consistent hover backgrounds.
- Posts use the flat X-style layout without whole-post hover highlighting.

## Profiles and activity

- Show only `UID` as profile metadata. Do not add join dates or explanatory account-state copy.
- Render profile bio text only when the user has supplied a real bio.
- Use `mao-metric` for profile statistics rather than custom bordered statistic grids.
- Present activity as a vertical timeline with a rail and nodes. Do not use repeated horizontal rules as row separators.
- Keep page-specific actions few and meaningful. Put secondary account actions such as sign-out in Settings rather than the profile header.
- Treat reference sites as input for information hierarchy, not as layouts to copy unless the user explicitly asks for parity.

## Verification

```bash
pnpm exec vue-tsc --noEmit
pnpm exec vite build
```

- Scan `src` for direct icon imports, `<svg>`, Unicode icon controls, and CSS-drawn controls.
- Check desktop and mobile layouts in a browser.
- Check that the top bar is quieter than the sidebar and that only the active navigation item is accented.
- Check profile pages for unnecessary metadata, filler copy, and repeated horizontal separators.
- Confirm the installed `maotaui` version matches `package.json`.
