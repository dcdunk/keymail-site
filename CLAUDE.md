# CLAUDE.md

## Status

Marketing/download website for **Keymail**, a native macOS mail client, served at keymailapp.com (domain on Cloudflare) via Cloudflare Pages. Repo: https://github.com/dcdunk/keymail-site.

## Stack and commands

Plain static HTML/CSS in `public/`, no build step. Nav and footer markup is repeated in each page, so edit every page when you change them. `/terms` is for a free app with no governing-law clause yet; bump its date when edited. `/roadmap` lists planned features with no dates; keep it to things the app doesn't do yet. `icon.png` and `favicon.png` are resized from the app repo's `icon/AppIcon.png`.

Security and caching headers live in `public/_headers` (Cloudflare Pages format). The CSP allows scripts only from this site, so don't add inline `<script>` blocks or `onclick=` attributes: put JS in a file. If you add a new external origin (fonts, images, an API), add it to the CSP or it will be blocked. Test headers locally with `npx wrangler pages dev public` (the Python server ignores `_headers`).

Pages use `icon-192.png` (resized from `icon.png`); `icon.png` stays as the 512px `og:image`.

`/releases` renders the app repo's GitHub releases in the browser. Release notes are written in the GitHub release (`release.sh` uses `--generate-notes`; edit them on GitHub), not in this repo.

- Local preview: `python3 -m http.server 8788 -d public` (also defined in `.claude/launch.json` as `site`)
- Deploy: `npx wrangler pages deploy --branch main` (reads `wrangler.toml`, which points Pages at `public/`). It's a classic Pages project named `keymail-site`, created with `--force` because newer Wrangler versions route Pages commands to Workers. Don't pass `--force` again. Merging does not deploy, so after your PR merges, run this from an up-to-date `main` without asking (owner's choice, 2026-12-28), then check the live site.
- Email: Cloudflare Email Routing forwards hello@keymailapp.com to the owner's Gmail (receive only). It's the contact address on /privacy. Other addresses on the domain bounce.
- Hosting: https://keymail-site.pages.dev, with custom domains keymailapp.com and www.keymailapp.com (proxied CNAMEs to `keymail-site.pages.dev` in the Cloudflare zone).
- Tests: `node scripts/check.mjs` (broken links, download buttons). CI runs it on every PR.
- Check after edits: no horizontal scroll at 375px width, and every shortcut shown on the page exists in the app.

Design: dark, Linear/attnos-inspired, colors taken from the app icon (CSS variables on `:root`).

Only show keyboard shortcuts that exist in `Store+Keyboard.swift` (e.g. j/k move, Tab/Shift+Tab splits, Enter/o open, Esc, e done, h remind me, l label, r/a/f, c, s star, # delete, Shift+U unsubscribe, /, Cmd+K). Reach other actions through "Cmd+K + command name" instead of making up keys.

## The product (source: https://github.com/dcdunk/keymail-app, `SPEC.md`)

Use these facts for site copy. SPEC.md is an old planning note and has been wrong (it listed h/l for splits). The app's Swift source is the source of truth: check `Sources/Email/Store+Keyboard.swift` for shortcuts and `Store+Palette.swift` for command names.

- Native SwiftUI app, macOS 14+. Keyboard-first, Superhuman-style. Gmail (REST API), iCloud Mail (IMAP/SMTP to imap/smtp.mail.me.com) and Outlook in preview (Microsoft Graph; `MicrosoftAuth.swift`, `MicrosoftMail.swift`). Yahoo Mail (IMAP/SMTP with an app password) is also in preview. Label Outlook and Yahoo "Preview" on the site until the owner says they're GA. The Yahoo mark is the app's own path from `BrandLogo.swift` on a #6001d2 tile. Its logo is `public/outlook.svg`, the 2025 Outlook icon from Wikimedia Commons (public domain).
- Gmail sign-in is Google OAuth in the browser (PKCE); multiple accounts. iCloud uses an app-specific password (never the Apple Account password) and supports sending from aliases. Outlook signs in with Microsoft OAuth in the browser (PKCE, `common` authority: personal and work/school accounts). All credentials live in the macOS Keychain.
- v1 features: Cmd+K command palette, j/k/Enter/Esc navigation, Split Inbox (rule-based tabs), Mark Done (archive), Snooze, Send Later, follow-up reminders, snippets, one-key unsubscribe, search.
- Local cache (encrypted JSON files in `~/Library/Application Support/Email`, key in the Keychain; `Sources/Email/Storage.swift`); every keypress hits local data first, sync runs in the background. Speed is the core pitch.
- AI (advertised in the #ai section): summarize thread (i) and instant reply (Shift+R, pick 1-3), run through the user's own signed-in CLI: Claude Code, OpenAI Codex or Gemini CLI (`Sources/Email/AIProviders.swift`), read-only, no API key. Logos are Simple Icons paths (simple-icons@13.21.0, CC0) inlined as SVG.
- MCP server for AI agents (`Sources/KeymailMCP`, `Store+Agents.swift`, Settings → MCP): off by default; read/search/calendar/drafts when on, triage is a separate switch, every send needs approval in Keymail. Shown in the #agents section.
- Deliberately skipped: read receipts / tracking pixels, team features.
- Honest caveats: Send Later and Snooze fire only while the Mac is awake and the app is running. Personal-use Google OAuth in Testing mode forces re-sign-in every 7 days (Workspace "Internal" apps avoid this).

## Privacy policy (/privacy)

Every claim on it was checked against the app source. When app behavior changes, re-check it, especially: network connections (Google, Microsoft, Apple, Yahoo, GitHub for Sparkle, remote images off by default, sender logos fetched from the sender's domain in `SenderLogos.swift`, unsubscribe links, AI CLIs and the per-provider consent prompt in `Store+AICalendar.swift`), agent access in `Store+Agents.swift`, Google scopes in `GoogleAuth.swift` (`gmail.modify`, `gmail.settings.basic`, `calendar.events`), Microsoft scopes in `MicrosoftAuth.swift` (`scopes` plus the separately requested `calendarScopes`), Apple Maps place search for event locations (`CalendarScreen.swift`), Send to Claude Code (`ClaudeCodeLink.swift`: opens Claude Desktop with the email as prompt, writes `.claude/settings.local.json`), what `removeAccount` in `Store+Accounts.swift` deletes, and that there's still no analytics or crash reporting. The website itself (not the app) uses Cloudflare Web Analytics, auto-injected by Cloudflare and disclosed on /privacy; its origins are allowed in the CSP. Bump the "Last updated" date when the text changes. The policy names Danny Chait as the person responsible, with no postal address (the owner's choice; a known GDPR gap). Keep the Google API Services User Data Policy / Limited Use sentence; Google's OAuth review requires it.

## Downloads and versions

The app ships from GitHub Releases on `dcdunk/keymail-app` (`release.sh`), notarized, with Sparkle auto-updates. Every Download button links to `releases/latest`, and `public/download.js` sends a click straight to that release's zip (owner's choice, 2026-12-28), so a new release needs no site change. Never pin a version; `scripts/check.mjs` fails if you do.

- Latest release page: `https://github.com/dcdunk/keymail-app/releases/latest`
- Zip asset is named `Keymail-<VERSION>.zip`; the current version is in the app repo's `VERSION` file.
- Installed apps poll `releases/latest/download/appcast.xml`. The site must not host or rewrite the appcast.

App icon source files: `icon/` in the app repo (`AppIcon.png`, `AppIcon.icns`).
