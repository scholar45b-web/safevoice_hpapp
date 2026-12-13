# SafeVoice design notes for the coded app

Save this as `docs/DESIGN_NOTES.md`. These rules turn the Task 3 wireframes into a consistent app. Where a wireframe and these notes disagree, these notes win: they include the usability fixes from the Task 3 evaluation.

## 1. Tokens (`mobile/src/theme/tokens.ts`)

| Token | Value | Use |
| --- | --- | --- |
| `color.primary` | #216A67 | Primary buttons, dashboard tiles, active states, links |
| `color.primaryPressed` | #1A5553 | Pressed state of primary (about 15% darker) |
| `color.primaryTint` | #D6E8E6 | Consent screen background, selected chips (match the consent wireframe) |
| `color.bg` | #F8FFFF | Screen background |
| `color.surface` | #FFFFFF | Inputs, cards on forms |
| `color.text` | #203238 | Body text and headings |
| `color.textMuted` | #5B6B70 | Helper text, subtitles (check ≥ 4.5:1 on bg) |
| `color.border` | #D6E0DF | Input borders, dividers |
| `color.toolCard` | #D9D9D9 | Cards in Three Houses, Elderly and Special tools |
| `color.bannerBg` | #FAF0DA | Offline banner background |
| `color.bannerText` | #865A15 | Offline banner text |
| `color.danger` | #C8384A | Exit, delete, recording dot, "Mental disability" tag |
| `color.warning` | #C9B83C | Home pill in the floating menu |
| `color.info` | #8FB8E6 | Back pill in the floating menu |
| `radius.sm / md / lg / pill` | 8 / 12 / 20 / 999 | Inputs and buttons use 8; dashboard tiles 20; chips and End Session use pill |
| `space` | 4, 8, 12, 16, 24, 32 | Screen padding is 16; gaps between form fields are 16 |
| `touch.min` | 48 | Minimum tap target in dp |

The Task 2 style guide lists "Light Silver" with the dark text hex #203238 by mistake. Use #D9D9D9 for tool cards.

## 2. Typography

- **Inter** (`@expo-google-fonts/inter`) for every admin screen. Sizes:
  - screen title 28 semibold
  - section heading 18 semibold
  - body 16
  - label 13 medium
  - helper 12
- **Fjord One** (Google Fonts, through the matching `@expo-google-fonts` package) only inside the Home Visit tools: Three Houses, Elderly, Special. The font change tells the client "this part is a conversation, not a form". Size 18 to 22 there, because elderly clients need large type.
- Use letter-spaced small caps for the "OFFLINE DATABASE" label: 11, letterSpacing 2, primary colour.
- Respect the system font scale. Do not set `allowFontScaling={false}`.

## 3. Shared components (build these first)

| Component | Rules |
| --- | --- |
| `AppHeader` | "SafeVoice" wordmark left (primary, 16 semibold). Right side holds one text action ("Back to visit", "Fieldwork"). That action must be a 48 dp touch area, not just the small text. |
| `OfflineBanner` | Full width at the very top, bannerBg with bannerText. Reads "OFFLINE · Saved on device" with the pending count, for example "OFFLINE · 2 waiting to sync". Hide it when online and the count is 0. When online with a count above 0, show "Syncing…". |
| `PrimaryButton` | Full width, height 52, radius 8, primary fill, white Inter semibold 16. Pin it to the bottom of the screen above the safe area: the thumb zone. Variants: `secondary` (white fill, primary border and text) and `danger`. Show a spinner and disable it while saving. |
| `TextField` | Label above the field (never as placeholder only), white fill, 1 px border, radius 8, height 52. Error text in danger colour under the field. |
| `Tile` | The dashboard tiles. SCHEDULE is the large tile (full width, about 140 tall, 28 bold caps). The other four are a 2×2 grid, square, radius 20, white caps 13 centred. |
| `ClientCard` | Name 22 semibold, "Client ID · SV-0014", area line muted, avatar circle right, tags row under the name. Tap opens the client profile. Fixes the Task 3 problem of the profile icon not responding. |
| `Tag` | Pill chips: Low Income Family (dark #203238, white text), Special needs (pink tint), Mental disability (danger, white text). Tags take their colour from a map in tokens, never inline. |
| `FloatingNav` | The "⋯" circle button, bottom right, 56 dp. Tapping it expands three pills above it, Back (info), Home (warning) and Exit (danger), and turns the button into a red ✕. This is the Task 3 fix for getting lost, so put it on **every sub-screen**. Exit opens the Log out? dialog. |
| `ConfirmDialog` | Used for log out ("Log out? Are you sure you want to log out?" with Cancel and Log out) and for deleting a booking. |
| `ToolCard` | Grey card, radius 12, subtle shadow, Fjord One title and helper text. The "Drop a drawing or note here" link opens a note or drawing sheet. |
| `RecordingIndicator` | Red dot with "Recording in progress" text at the top of the tools screens while audio is running. |
| `Toast` | A 1-second confirmation after saves, such as "Profile verified". This is the Task 3 fix for unclear feedback after verify and submit. |

## 4. Screen-specific subtleties

- **Login (p1):** the "Before heading into the field" note stays at the bottom. Show password works. Disable Log in until both fields are filled.
- **Dashboard (p2, p28, p29):**
  - officer name and role in the footer
  - Log out lives in the profile screen only (Task 3 fix: accidental log outs)
  - tapping the officer name opens My Workspace (p27)
- **Field day (p3, p4):**
  - the three counters at the top come from the database
  - the calendar collapses into the header
  - each visit row has a trash icon that opens a confirm dialog
  - "Add Booking" is the bottom primary button
- **Client database (p19, p20):**
  - the search bar filters as you type (name, client no, IC)
  - tags show on cards
  - "Register New" is the bottom button
  - the footer note reads "Available offline · Record stored on device"
- **New client profile (p17):**
  - "Verify Details" is a secondary button that runs validation, including a 12-digit IC and a duplicate IC check against local data
  - on success the footer says "Verification successful · Ready to submit" and Submit Profile is enabled
- **Visit scheduler and time matcher (p18, p24):** one address with several clients and time slots, then a "Client confirmed the address, date and time by phone" checkbox. Confirm Visit stays disabled until it is ticked.
- **Home visit form (p7):**
  - client name and location are prefilled and read-only
  - "Add Family" opens a sheet (name, IC, relationship)
  - safety notes are a multiline field with an attach icon (stretch goal)
  - "Save Locally" is the bottom button
- **Interview consent (p10):**
  - primaryTint background, a white card with the consent statement and three plain-language lines, and Agree / Disagree
  - Start Recording stays disabled until Agree is tapped
  - store the consent row first, then navigate
- **Voice note (p25) and recordings (p26):**
  - one big round Record button (about 140 dp) that becomes a Stop button with a timer
  - "Voice will transcribe when online" stays as helper text
  - the recordings list shows durations ("40:39"), or "Pending" until synced
- **Home visit tools (p5, p11, p13 to p15):** Standard Procedure is the big tile, with Children, Elderly and Special as three equal tiles. Under the title it says "Take your time. There are no right or wrong answers."
- **Three Houses (p12):** three ToolCards (Worries, Good Things, Dreams), the translator round button bottom left, and End Session as a pill bottom right. End Session saves the notes and returns to the visit.
- **Elderly (p21):** large Fjord One prompts. The current question is a dark primary bubble and the next one is a grey bubble. Tapping moves to the next question.
- **Special (p22, p23):** Triage & Safety, then Systems & Support, then Strengths, as staggered bubbles. A mood bar with three faces (sad, neutral, happy) on an orange strip saves `mood` to the visit notes.
- **Workspace (p27) and Profile (p31):** activity counters, ongoing tasks list, app lock toggles (Fingerprint unlock, 6-digit PIN), and Log out at the bottom.

## 5. Accessibility checks before the final build

- All text at least 4.5:1 contrast on its background. White on #216A67 passes. Muted grey on #F8FFFF must be checked.
- All touchables at least 48 dp, with `accessibilityLabel` on icon-only buttons (trash, ⋯, translator, record).
- Screen reader order follows the visual order. The offline banner is announced with `accessibilityLiveRegion="polite"`.
