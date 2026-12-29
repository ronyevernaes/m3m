# UI components

## Component rules

- Every UI element is a React component. One component per file. Reuse and refactor patterns; keep code clean, without repetition or verbosity. Apply SOLID where it makes sense.
- Every component accepts a `className` prop for consumer overrides.

## Styling rules (Tailwind CSS v4)

- No inline styles or CSS Modules. Use Tailwind utilities; extract Tailwind components when patterns emerge.
- Colours come from theme tokens (`bg-brand-500`, never `bg-[#3B82F6]`). Tokens are defined with `@theme` in `src/index.css`.
- Conditional classes use `cn()` from `src/lib/cn.ts`. Variants use `cva()`, not inline ternaries.
- Dark mode via the `dark:` prefix (class strategy).
- Spacing follows the 4px grid (`p-2`, `gap-6`); no arbitrary values unless truly one-off.

## Theme

`Theme` sets a `light` or `dark` class on `<html>`; "system" sets neither. Semantic tokens (`background`, `foreground`, `heading`, `border`, `muted`, `accent`) map to CSS variables that follow it, so prefer them.

## Primitives (`src/components/ui/`)

| Component | Notes |
|---|---|
| `Button` | CVA. `intent`: primary, secondary, ghost, danger. `size`: sm, md, lg |
| `Select` | native select with custom chevron, same height as `Button sm`; use for dropdowns |
| `FormInput` | text input, `py-2.5 text-sm` |
| `TagPill` | CVA variants `default`, `interactive`, `removable` |
| `FieldLabel` | uppercase section label |
| `ConfirmDialog` | destructive actions |
| `Accordion` | title, `count` badge, `defaultOpen` (true); state not persisted |

## Dialog pattern

Fixed backdrop, close on backdrop `onMouseDown` and Escape, `print:hidden` where it could be open while printing. See `SettingsDialog`.
