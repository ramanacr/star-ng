# Screen reader test script

This is a manual test script for issue #36. It covers what the automated checks cannot:

- what is spoken, and in what order,
- live announcements,
- browse mode compared with focus mode,
- verbosity.

The automated checks are:

- the axe scan (`e2e/a11y.spec.ts`),
- the accessibility tree snapshots (`e2e/aria-snapshots.spec.ts`).

Run them first; this script assumes they pass.

Parts of scenarios 1, 2, 3, 5 and 6 (field, checkbox, radio, switch, select, tabs, menu, dialog, confirm and toast) also run with real screen readers in CI: NVDA with Chromium, VoiceOver with WebKit and Orca with Chromium (`e2e/screen-reader/controls.spec.ts`, workflow `Screen reader`). Each run uploads the spoken text of every step as an artifact. A manual pass is still useful for JAWS, Narrator, VoiceOver on iOS and TalkBack, for the other scenarios and controls, and for how it feels to use.

Site: <https://ramanacr.github.io/star-ng/>, or a local build:

```bash
pnpm build:docs
```

```bash
npx http-server dist/docs/browser
```

## Set-up

Combinations, by priority:

| #   | Screen reader | Browser | System                             |
| --- | ------------- | ------- | ---------------------------------- |
| 1   | NVDA (latest) | Chrome  | Windows 11                         |
| 2   | VoiceOver     | Safari  | macOS (latest)                     |
| 3   | NVDA          | Firefox | Windows 11                         |
| 4   | VoiceOver     | Safari  | iOS (latest)                       |
| 5   | JAWS          | Chrome  | Windows 11 (if you have a licence) |
| 6   | TalkBack      | Chrome  | Android (latest)                   |

A release candidate needs at least combinations 1 and 2.

Settings for every run:

- Default verbosity.
- Punctuation "some".
- NVDA: turn on the speech viewer (NVDA menu, Tools, Speech viewer), so you can copy the exact text.
- VoiceOver: turn on the caption panel.

Keys:

| Action                | NVDA                          | VoiceOver (macOS) |
| --------------------- | ----------------------------- | ----------------- |
| Next / previous item  | ↓ / ↑ (browse mode)           | VO + → / ←        |
| Next form control     | F                             | VO + Cmd + J      |
| Next heading          | H                             | VO + Cmd + H      |
| Interact (focus mode) | Enter, or Tab onto a control  | VO + Shift + ↓    |
| Leave focus mode      | Escape (NVDA + Space toggles) | VO + Shift + ↑    |

Here, VO is Control + Option.

## How to record a result

For every step, write one of:

- **Pass**: what is spoken matches the expected text in meaning. The wording may differ by screen reader.
- **Fail**: give what was spoken, what you expected, and the keys you pressed.

Open one GitHub issue per failure, labelled `a11y`, with the screen reader and its version, the browser, the system, and the page URL. Copy the results table at the end into a comment on #36.

## Scenarios

### 1. Form field with label, hint and error (`/controls/field`)

1. Tab into the first text field.
   - **Expected:** the label, the role "edit" (or "text field"), and the hint as the description.
2. Leave a required field empty and move away.
   - **Expected:** the error is spoken once, as the field's description, or as "invalid entry" followed by the text. It is not repeated on each key press.
3. Type a valid value.
   - **Expected:** the error is not announced again, and the field is no longer "invalid".

### 2. Checkbox, radio and switch (`/controls/checkbox`, `/controls/radio`, `/controls/toggle-switch`)

1. Tab to "Send me product news" and press Space.
   - **Expected:** "checkbox, not checked", then "checked" after Space.
   - **Expected:** the status line "Subscribed: …" is not read aloud uninvited (it is a polite status, so a short announcement is acceptable).
2. "All regions":
   - **Expected:** "half checked" (NVDA) or "mixed" (VoiceOver).
3. Radio group "Plan": Tab in, then use the arrow keys.
   - **Expected:** the group name "Plan", then "Team, radio button, checked, 2 of 3".
   - **Expected:** the arrow keys move and check.
4. Switch "Email alerts":
   - **Expected:** "switch, on" (or "toggle button, pressed"), and it changes with Space.

### 3. Select and autocomplete (`/controls/select`, `/controls/autocomplete`)

1. Tab to "Country".
   - **Expected:** "Country, combo box, collapsed, Select a country".
2. Press Alt + ↓ (or Space).
   - **Expected:** "expanded", then the first option with its position: "Germany, 1 of 6".
3. Press ↓ twice, then Enter.
   - **Expected:** each option is spoken as it gets the highlight. After Enter: "collapsed", and the new value.
4. Press Escape with the list open.
   - **Expected:** the list closes, focus stays on the combo box, and "collapsed" is spoken.
5. In the autocomplete, type "ger".
   - **Expected:** the number of results is announced (polite), and ↓ moves into the suggestions.

### 4. Date picker and calendar grid (`/controls/date-picker`, `/controls/calendar`)

1. Tab to "Delivery date".
   - **Expected:** the label, the edit role, and the placeholder or the current date.
2. Tab to "Choose date", then press Enter.
   - **Expected:** "Choose date, dialog". Focus is on the selected day: "Tuesday, 17 November 2026, selected".
3. Move with the arrow keys, Page Up / Page Down (month) and Home / End (week).
   - **Expected:** each day is spoken in full, with its weekday.
   - **Expected:** when you cross into a new month, the grid name "December 2026" is spoken once. The month buttons are not read as one long name. The grid was renamed in 1.0, so check this one.
4. Press Enter on a day.
   - **Expected:** the dialog closes, focus returns to the field or the button, and the new date is spoken.
5. In `/controls/time-picker`, open the clock example.
   - **Expected:** the hour and minute controls are spoken with their values, and the arrow keys change them.

### 5. Tabs, accordion and menus (`/controls/tabs`, `/controls/accordion`, `/controls/menu`)

1. Tabs "Order sections": Tab into the list, then press → .
   - **Expected:** "Items 12, tab, selected, 2 of 4".
   - **Expected:** "Billing" is "unavailable" (dimmed) and is skipped or announced as disabled.
2. Accordion: move with H to "Returns".
   - **Expected:** "Returns, button, collapsed", and Enter expands it.
   - **Expected:** in browse mode, a collapsed section's text is NOT read.
3. Menu: Enter on "File".
   - **Expected:** "menu", then "New file, menu item, 1 of 4". The arrow keys move, and Escape returns focus to "File".
4. Menubar (`/controls/menubar`): → moves between the top items, and ↓ opens a submenu with "submenu" or "has popup" announced.

### 6. Dialog, confirm and toast (`/controls/dialog`, `/controls/confirm`, `/controls/toast`)

1. "Edit order" opens the dialog.
   - **Expected:** "Edit order ORD-1042, dialog", then the first field.
   - **Expected:** browse mode (NVDA ↓) stays inside the dialog.
2. Press Tab past "Save".
   - **Expected:** focus wraps to "Close". The page behind is not reachable.
3. Press Escape.
   - **Expected:** the dialog closes, and focus returns to "Edit order".
4. Confirm dialog:
   - **Expected:** "alert dialog", and the question text is spoken as its description.
5. Toast: trigger one.
   - **Expected:** its text is announced once without moving focus. An error toast interrupts (assertive) and an info toast waits (polite).

### 7. Table and virtual scroll (`/controls/table`, `/controls/table-layout` (example "Virtual scroll"), `/controls/tree`)

1. In table navigation mode (NVDA Ctrl + Alt + arrows):
   - **Expected:** the column header is spoken with each cell when you change columns.
2. Activate a sortable header.
   - **Expected:** "sorted ascending" (or "descending") is announced.
3. Select a row (Space or the checkbox).
   - **Expected:** "selected", and the count of selected rows if the page shows one.
4. Expand a row.
   - **Expected:** "expanded", and the detail content follows in reading order.
5. Virtual table: move down 50 rows.
   - **Expected:** the true row number and the total (from `aria-rowindex` / `aria-rowcount`), not the number of rendered rows.
6. Tree: press → on a closed node.
   - **Expected:** "expanded, level 1, 2 of 5" style information.

### 8. Clock, stopwatch and timer (`/controls/clock`, `/controls/stopwatch`, `/controls/timer`)

1. Move to a world clock with browse mode.
   - **Expected:** "Tokyo, timer", then the time once.
   - **Expected:** the clock does NOT announce every second while you stay on the page.
2. Stopwatch "Run": Start, wait, Lap, then Pause.
   - **Expected:** each button speaks its new name (Pause / Resume).
   - **Expected:** the lap list is "Laps, list", and each item reads "Lap 1: 00:02.00, total 00:02.00".
3. Timer "Quick break": Start, then wait 10 seconds without moving.
   - **Expected:** "Time is up" is announced once, assertively, even if focus is elsewhere.

### 9. Zoom and forced colors (no screen reader)

1. 200 % and 400 % browser zoom at 1280 px wide.
   - **Expected:** no horizontal page scrolling on the pages above, except inside tables and code blocks.
   - **Expected:** popups stay on screen.
2. Windows: Settings, Accessibility, Contrast themes, "Night sky".
   - **Expected:** every focus ring, checkbox mark, switch thumb, slider thumb and selected tab is visible.

## Results table

| Scenario                  | NVDA + Chrome | VoiceOver + Safari | Notes |
| ------------------------- | ------------- | ------------------ | ----- |
| 1 Field                   |               |                    |       |
| 2 Checkbox, radio, switch |               |                    |       |
| 3 Select, autocomplete    |               |                    |       |
| 4 Date picker             |               |                    |       |
| 5 Tabs, accordion, menus  |               |                    |       |
| 6 Dialog, confirm, toast  |               |                    |       |
| 7 Table, tree, virtual    |               |                    |       |
| 8 Clock, stopwatch, timer |               |                    |       |
| 9 Zoom, forced colors     |               |                    |       |
