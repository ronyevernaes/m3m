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
| `Dialog` | modal shell: title, Escape and backdrop close; portalled to `body` |
| `Menu` | "⋯" button with a list of actions; shows on hover of a `group` parent |
| `InlineNameInput` | naming in place; Enter commits, Escape or blur cancels |
| `Accordion` | title, `count` badge, `defaultOpen` (true); state not persisted |

## Dialog pattern

Use `Dialog`: fixed backdrop, closes on backdrop `onMouseDown` and Escape, `print:hidden`.

## Side panels

`layout/SidePanel` wraps the sidebar and context panel, pinned or floating. Children keep their place in the tree in both modes, so panel state survives. A floating panel ignores Escape and outside clicks while an `aria-modal` element is open.
