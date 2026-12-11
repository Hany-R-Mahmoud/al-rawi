# Al-Rawi — Review Team triage, 2026-12-11

Baseline: GitHub main and production both at `13f4b2977e81c9c459a13933e74b627e89d6abdf` (Vercel `dpl_9G92agcWgSxkGC67FAevRfHDjWbf`). The report primarily examined initial HTML. The checks below distinguish public HTTP responses, client behavior, and decisions that would change the product.

| # | Disposition | Evidence and outcome |
|---|---|---|
| 1 | Confirmed copy/expectation gap, not a broken web Inbox | HTML led with Android capture and linked to the web. Landing now leads with web links/notes/RSS, offers separate Android information, and explains the boundary in the empty Inbox. Android capture remains native only by design. |
| 2 | Confirmed absence; public distribution deferred | README documents a debug-signed build for testing, not a public release. Help states availability accurately. No APK, public download, or permission change. |
| 3 | Incorrect as reported; discoverability improved | Existing desktop and mobile controls already use the same persistent provider as the reader. Explicit language names replace ambiguous labels; the visitor counter and new pages use the shared language. A separate `/ar` route is not required for this toggle. |
| 4 | Confirmed missing direct links | `/reader/saved` returned 404. The actual workspace now supports `/reader#saved`, `/reader#reading`, and status filters, preserving reload and back navigation without page duplication or conveying item data. |
| 5 | Confirmed and fixed | Both crawler files returned 404. Sitemap lists public information only; local workspace is noindex and is not in the sitemap. |
| 6 | Confirmed and fixed on public routes | Root metadata previously leaked homepage identity onto the reader and errors. Public surfaces now provide distinct titles, canonicals and a consistent 1200×630 card; auth and unknown routes do not advertise the landing page as their canonical. |
| 7 | Confirmed manifest configuration; fixed | Entry changed from `/` to `/reader`; stable app ID remains `/`. Existing offline shell already includes the reader. Actual installed-device launch was not exercised. |
| 8 | Partly factual; optional polish | Added default language/direction. Maskable art and marketing screenshots are optional and not added here; one manifest theme color is expected and runtime light/dark theme colors remain in HTML. |
| 9 | Confirmed location gap; fixed | `/privacy` returned 404; the landing had a short in-page disclosure. Added a linked bilingual privacy page, including from Settings and before OAuth, differentiating local Android data, public fetches, optional RSS backup, and measurements. |
| 10 | Editorial suggestion, improved | The copy was different rather than inherently contradictory. Workspace and landing now describe the same links/notes/RSS experience and its platform boundary. |
| 11 | False/stale navigation claim; density subjective | Exact current source already opens the Sources dialog, not the homepage. The web button is now labeled Sources; Android keeps Captured apps. Preserved named filters because they are working distinct states. |
| 12 | Confirmed discoverability gap; fixed | Added linked bilingual Help with platform expectations and RSS/OPML guidance. |
| 13 | Incorrect about account / pricing is a product decision | Optional Google sign-in and manual RSS backup already exist in the Account section. No paid tier introduced; full live OAuth was not performed. |
| 14 | Editorial suggestion, improved | Help explains who can use the web/native paths; no competitor claims added. |
| 15 | Raw-HTML observation, not evidence of failure | Inbox data lives in the browser, so the server cannot render its rows. Browser hydration and local persistence are the relevant tests; no server-side Inbox or performance claim. |

No changes to native capture, OAuth, database schema/data, or RSS backup handling.

Candidate verification: 32 unit tests, TypeScript, ESLint and production build; isolated Chromium at 390/1440 px exercised switch-to-Arabic and persistence, direct views, browser Back, bilingual Help/Privacy, and overflow. A fictional RSS fixture proved a direct Reading visit refreshes stored subscriptions. A browser-only test saved a fictional note, opened its Saved view, and reloaded the warm PWA offline. Public HTML/HTTP verified distinct canonicals, noindex on the reader and a genuine 404. Capacitor-targeted static export also built and emitted explicit reader/help/privacy/landing files. No physical Android install, real OAuth, or actual notifications were used.
