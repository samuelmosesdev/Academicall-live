# Sidebar follows the app theme

Student/Course Rep, admin and agent sidebars now automatically follow the existing app theme. Light mode uses Academicall's paper surface, dark purple text, lavender active/hover surfaces, violet icons and readable borders. Dark mode keeps the existing midnight surface and reversed logo; small section labels are slightly brighter for readability. The shared mobile drawer inherits the same treatment.

The existing ThemeProvider and `uofa-theme` preference are reused. No independent sidebar color picker or preference is introduced. Existing light/dark logo assets are selected by theme; no new branding assets are required. Footer/theme buttons and logout states have matching light variants, and keyboard focus stays visible.

Current evidence: 28 desktop light, 29 desktop dark, 30 mobile light drawer, 31 mobile dark drawer, 32 admin light, 33 agent light. Browser checks used the actual local app/API and synthetic accounts, confirmed both theme toggles, preference persistence across reloads, logo selection, mobile Programme/Library navigation and no horizontal drawer overflow. Navigation/active/section text contrast was checked against 4.5:1; student light normal navigation measured 8.26:1, active item 7.57:1. Passing run had zero uncaught page exceptions. See `evidence/sidebar-theme-result.json` for computed colors and samples.

Reproduce with the documented disposable local API fixture and Vite, then `node docs/improvements/run-browser.mjs --sidebar`. The local fixture now includes a synthetic agent account to cover the agent sidebar. Production integration remains unverified; no deployment was performed.

Install the cumulative overlay, including `src/index.css`, `src/dark-theme.css` and all three shared sidebar components. Existing logo files are already in the base repository. No new dependency, backend API change, database migration or data rewrite. Rollback restores those source files from backup and rebuilds. All prior cumulative fixes remain included. Earlier UI screenshots record earlier checkpoints; 28–33 show the current sidebar behavior.
