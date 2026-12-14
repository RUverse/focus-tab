# New tab for the focused

[Chrome Web Store](https://chromewebstore.google.com/detail/new-tab-focus-clock/dhkapihaomieoiihekjdnncdekhmfgaj) · [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/new-tab-focus-clock/)

inspired by WHA Quotes & Clock New Tab Clone (not maintained anymore)

A Chrome and Firefox extension inspired by the old WHA Quotes & Clock New Tab extension. Its packaged runtime is self-contained and works offline; only the optional dictionary gadget goes online, and only when you look something up. Development uses esbuild, the published `@ruverse/waves` package for animated backgrounds, and Moment.js for customizable date formatting.

## Features

- Chrome new-tab override
- Automatic light and dark modes that follow the operating system
- Four curated animated wave backgrounds—Soft Arc, Glitched, Mood, and Signal
  Bloom—with Off and Custom choices; Mood is the default
- Live local clock with optional seconds and 24-hour format
- Custom accent color, with a reset to the theme default
- Optional progress bars for the day, month, and year
- Optional new-tab gadgets: motivational quotes, fidget toys, a sticky note list, a Pomodoro timer, and a dictionary
- Greeting and date with a customizable Moment.js format
- Rotating motivational quotes
- **No distractions**: a button below the quote enables website blocking. Sites on your block list redirect to this page.
- **Distraction breaks**: from the focused view, open the break picker and drag
  the dial to set 1 minute – 4 hours. During a break the blocked sites open
  normally and the new tab shows a `DISTRACTED` indicator counting down.
- **Lock content breaks**: pick days and a time range (for example Monday to
  Friday, 8 AM to 6 PM) under **Settings → Block list**. During those hours the
  "Let's consume some content" break shows a lock icon, can't be started, and
  its tooltip says when it unlocks. Moving and meditating stay available.
- **For later**: when a tab is parked on the focus page by the blocker, it shows
  the blocked page's title (falling back to its host) and sets the tab title to
  match, so blocked tabs stay identifiable in the tab strip. The original page
  is reopened automatically once a break starts or focus ends.
- **Now playing**: a panel (top-right) listing tabs currently playing sound,
  each with its favicon and title. Click one to switch to it, or mute/unmute it
  in place. Updates live and hides when nothing is playing.
- Gear button (bottom-right) to edit the block list and other settings at any time.
- Each blocked site has **Include children** checked by default, blocking its
  subdomains too. Uncheck it to block only the displayed hostname (all paths).
  `www.example.com` is a child of `example.com`. This setting is locked while
  No distractions is active, like removing a site.
- Settings saved with `chrome.storage.local`; blocking enforced by a background
  service worker that watches navigations (`webNavigation`/`tabs`) and redirects
  any blocked page — including tabs that are already open — to the focus page.

## Permissions

The extension keeps its permissions minimal and requests **no host permissions**,
so it does not trigger the Chrome Web Store's in-depth host-permission review:

- `storage` — save your settings locally.
- `alarms` — re-enable blocking when a timed break ends.
- `tabs` — read tab URLs to enforce blocks, and read the title/icon/audio state
  of audible tabs for the "Now playing" panel.
- `webNavigation` — catch navigation to a blocked site before it loads.

No data is collected, and settings stay on your device. The one exception is
the dictionary gadget: when you look something up, it sends that word or phrase
to Wiktionary and, for phrases, possibly to MyMemory (see
[Dictionary gadget](#dictionary-gadget)). These are ordinary CORS requests, so
no host permissions are needed. The
"Now playing" panel shows playing tabs but cannot read media metadata (song,
artist, artwork) or pause playback, since that would require injecting code
into pages and broad host access.

## How focus mode works

- Clicking **No distractions** the first time opens the block-list editor. Add sites and
  press *Start focus*.
- While blocking is enabled, the page shows **No distractions.** plus a button
  to start a break. **Focused.** appears only during a running Pomodoro focus interval.
- Starting a break sets `distractionUntil`; the background worker drops the
  blocking rules until it elapses, then restores them automatically.
- Clicking **No distractions** during a break ends it early and resumes blocking.
- **Lock content breaks** stores the selected weekdays and a From/To time. A
  "To" earlier than "From" runs overnight into the next day, and equal times
  lock the whole day. A content break started before the lock begins keeps
  running until its timer ends.

Spinner, sticky note, Pomodoro, and dictionary are enabled but hidden by default.
Use their bottom icons to show them. Enabled gadgets have visibility buttons beside
the settings gear. Click an icon to hide or show its gadget. Visibility is saved
without clearing gadget content, position, or timer state.

**Fidget scale** defaults to 2× and changes only the fidget size. Sticky notes
and Pomodoro stay at 1×. Their text stays fully visible while borders and move
handles brighten on hover or keyboard focus.

## Pomodoro gadget

Enable **Pomodoro** in **Settings → Gadgets** for 25-minute focus intervals and
5-minute breaks. Start or pause the timer, reset the current interval, or select
Focus/Break to switch. Each completed interval cues the next one; press Start
when ready. The timer survives reloads and stays in sync across new tabs. Drag
its line handle (or use arrow keys while the handle is focused) to move it.
The progress bar has one segment per focus session, filled as sessions finish,
with a default goal of six. Adjust
the goal (1–24) in **Settings → Gadgets → Pomodoro sessions**. Progress survives
reloads.
Resetting an interval or switching Focus/Break does not count as a completed session.
Starting or resuming a Pomodoro focus interval automatically enables **No distractions**
and ends any active distraction break. Pausing, resetting, or finishing the timer
leaves website blocking enabled. Pomodoro breaks do not unblock websites.

## Dictionary gadget

Show the dictionary with its icon beside the settings gear, or switch it on or
off in **Settings → Gadgets → Dictionary**. Pick the language you are reading
with the language code beside the box (English, German, French, Spanish, Italian,
Dutch, or Portuguese), type a word or phrase, and press Enter. Each result row
shows the word, its English translation, and a definition in the original
language below. English words show their parts of speech and English
definitions instead. The history scrolls and keeps up to 100 lookups; drag the
bottom-right corner to resize the box (double-click the corner to reset it).
Looking up a saved word again moves it to the top without going online. Hover
or focus a row to remove it.

- Words and short set phrases (up to three words) are looked up on
  [Wiktionary](https://www.wiktionary.org/): English glosses come from English
  Wiktionary, and definitions from the Wiktionary edition in that language.
- English lookups use English Wiktionary only; sentences are not translated.
- Other sentences, and words with no English Wiktionary entry, are machine translated.
  Chrome uses its built-in on-device Translator when the language model is
  installed; the first lookup starts downloading it. Otherwise the text is sent
  to the free [MyMemory](https://mymemory.translated.net/) API, about 5,000
  characters a day, and the row is marked as a machine translation.
- Lookups that fail (no match, offline, or the service is down) show a message
  under the box and are not saved.
- Firefox asks for permission to send lookups (optional "search terms" data
  collection) the first time you look up a new word; nothing is sent until you
  allow it.

The history is stored with your other settings in `chrome.storage.local`. Drag
the line handle, or focus it and use the arrow keys, to move the gadget.

## Install locally

1. Run `npm install` and `npm run build:chrome`.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose Load unpacked.
5. Select `dist/chrome`.

The extension will replace Chrome's new tab page after it is loaded.

## Custom wave backgrounds

Choose **Custom waves** under **Background** in either settings surface, then
paste a compact `waves:v1:` config copied from the Share menu at
[waves.ruverse.ai](https://waves.ruverse.ai/) and press **Apply**. Focus Tab
validates and stores the value locally, preserves the shared wave geometry and
animation, and applies its own transparent background and light/dark wave color
for readability. Invalid or unsupported values do not replace the active
background.

Custom config support requires the published `@ruverse/waves@^0.2.0` package.
The codec and renderer are bundled into each extension target; no wave config
or other personal setting is sent over the network.

## Building from source (Chrome & Firefox)

The published packages are produced from the source in this repository by
`build.mjs`. Application source is copied verbatim except for the wave renderer,
compact-config adapter, and Moment.js date formatter, which are bundled locally.
The script also generates `manifest.json` for each target (the Firefox build
swaps the background to module scripts and adds the
`browser_specific_settings.gecko` block, which declares no required data
collection and optional `searchTerms` for dictionary lookups).

### Build environment

- **OS:** any (macOS, Linux, or Windows) — the script uses only the Node
  standard library and the system `zip` command.
- **Node.js:** 18 or newer (developed and tested on Node 22.23.0).
- **npm:** any version bundled with the above Node. Dependencies resolve from
  the public npm registry and are locked by `package-lock.json`.
- **`zip`:** the Info-ZIP `zip` CLI, used to package the output. Present by
  default on macOS and most Linux distros.

### Steps

```sh
# 1. Install the locked build dependencies:
npm install

# 2. From the repository root, build both targets:
npm run build            # or: node build.mjs

# Build a single target instead:
npm run build:firefox    # or: node build.mjs firefox
npm run build:chrome     # or: node build.mjs chrome
```

This writes the unpacked extension to `dist/<target>/` and a store-ready
archive to `dist/<target>.zip`. `dist/firefox.zip` is the file uploaded to
AMO; `dist/firefox/` contains the exact, human-readable files it holds.

## Releases

Releases are prepared on `dev` and moved to the release-only `main` branch by a
release pull request. `npm version <version> --no-git-tag-version` synchronizes
the npm and extension-manifest versions before that pull request is merged.
After the merge, release notes are prepared and an annotated numeric tag
matching `manifest.json` triggers the GitHub Actions release workflow.

The workflow builds and tests both extension targets, attests
`dist/chrome.zip` and `dist/firefox.zip`, and attaches them to a draft GitHub
Release. A maintainer pastes in the prepared release notes, reviews the draft,
and publishes it manually. Publishing a stable GitHub Release triggers a
separate workflow that submits the matching packages to the Chrome Web Store
and Firefox Add-ons for review. Approved Chrome submissions publish
automatically; approved Firefox listed versions become public through AMO.
Tags created before the store-publishing workflow was introduced must still be
submitted to the browser stores manually.
See
[`AGENTS.md`](./AGENTS.md) for the complete release procedure.
