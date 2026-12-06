# API review before the 1.0 freeze

This review covers the inputs, models and outputs of every component and directive in `api/star-ng-ui.api.json`. It uses a scan that groups names by spelling, prefix and type. It records what changed before 1.0 and what stays as it is, with the reason.

## Changed

| Where                                                           | Before                    | 1.0              | Kind                                                                                                           |
| --------------------------------------------------------------- | ------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------- |
| `star-dialog`, `star-drawer` (`StarDialogBase`), `star-popover` | `ariaLabelledby`          | `ariaLabelledBy` | Deprecated alias: the old name still works and is removed in 2.0. The other 24 controls use `ariaLabelledBy`.  |
| `star-time-picker`                                              | `panel` (not released)    | `timePanel`      | Renamed before release, to match the date pickers and `provideStarDatePickerDefaults`.                         |
| `star-timer`                                                    | `complete` (not released) | `completed`      | Renamed before release. Outputs are past tense, as `completed` already is on the input mask and the OTP input. |

## Kept on purpose

- **Open and close outputs.** Three families exist:
  - `opened` / `closed`: the select family, the date inputs, the accordion, the color picker, the window and the toast.
  - `shown` / `hidden`: the dialog, the drawer and the popover.
  - `show` / `hide`: the menu, the image preview, the speed dial and the cascade select, as in PrimeNG.

  Each family is consistent inside itself. Renaming any family would break released code for no gain in behaviour, so 1.0 keeps all three. Merging them into one pair is a 2.0 candidate.

- **`autoplay` (carousel, a number in milliseconds) and `autoPlay` (galleria, a boolean with `transitionInterval`).** These are different types with different meanings, and each follows the PrimeNG control it replaces. The carousel family (`autoplay`, `autoplayReducedMotion`, `showAutoplayButton`) is consistent inside itself.
- **`size`.**
  - Most controls take `'sm' | 'md' | 'lg'`.
  - Controls that have no large form take `'sm' | 'md'`.
  - A few take `'xl'` too.
  - The type is always a subset of `'sm' | 'md' | 'lg' | 'xl'`, and `provideStarNg({ size })` maps to the nearest supported value.
- **`onLabel` / `offLabel` / `onIcon`** (toggle button, toggle switch). These are PrimeNG names, and they read as "label when on". They are not event handlers.
- **`hasMore`** (chat) and **`hasLabel`** (toggle switch). These are booleans that describe content. No other control has a matching name to align with.
- **Shared names with different types** (`items`, `mode`, `position`, `variant`, `selectionMode`, `columns`, and others). The type is specific to each control on purpose: each control declares its own union or item type.

## How to check again

```bash
node tools/api-report.mjs
```

The report is the snapshot of the frozen API. `tools/api-report.test.mjs` fails on any change that is not in the snapshot. After 1.0, a change to it needs a semver decision: an addition is a minor version, while a removal or a narrowed type is a major version.
