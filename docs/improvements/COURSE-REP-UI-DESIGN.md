# Course Rep panel design contract (recorded before UI edits)

Reference lock: `linear.app`, `/.runtime/skills/ui-designer/references/designs/linear.app.md`; read with the UI Designer skill. Existing Academicall tokens and functionality take priority over reference fidelity. This continues the existing cloud sandbox checkout and browser.

- Theme: precise product workspace; calm dark/light surfaces, clear luminance and border hierarchy; no marketing hero.
- Color roles: existing Academicall purple/lavender theme tokens for primary interaction and active selection; primary/secondary theme text; restrained success/error semantics only. No unrelated brand palette or imagery.
- Type: existing Geist family for product continuity; 24px compact heading, 14–16px controls/body, 13px metadata, weight 500–600. Do not add a new font dependency.
- Components: 8px controls, 12px cards, 1px theme borders. Primary actions are rectangular, not oversized pills. Visible keyboard focus, 44px touch targets, labels and polite feedback. Status badges supplement words, not color alone.
- Layout: 8/16/24px rhythm; assigned programme/level header; three clear actions; grouped Materials/People/Courses/Schedule/Requests navigation instead of a long stack. Stack primary actions on mobile; tabs can wrap, no page overflow.
- Depth/interactions: surface luminance and borders, minimal shadow; hover/focus state only, respect reduced motion. Keep working dialogs/forms and permissions.
- Constraints: no backend expansion, no new admin features, no changes to catalogue hierarchy, preserve immediate publication and Programme routing. Never hide an operation's error. Existing course-creation approvals remain explicit.

Implementation checklist: reuse tokens; compact heading/body scale; 8/12px radii; 8/16/24 spacing; border/luminance separation; keyboard section navigation; responsive stacking; current-DOM/CSS assertion before screenshots. Image probe requested below; outcome recorded before styling.

Probe generated before UI edits: `/artifacts/visual-reasoning/academicall-rep-ui-probe.jpg` (gpt-image-2). Calibration target: compact header/action row, five-section navigation, single publishing surface and published list. Keep the actual app sidebar and established fonts/tokens, avoiding new assets or typography dependencies.

Rendered review: the first real capture retained the app's oversized editorial serif headings. Revised these to the recorded compact Geist product-heading scale, then recaptured desktop and mobile after the latest marker/CSS assertions. The implementation keeps the real Academicall navigation and theme tokens rather than the generated probe's imagined controls. Main action row and two-column Materials composition match the probe's hierarchy; mobile intentionally stacks actions and panels with wrapping section navigation. Light/dark themes and no horizontal overflow were checked.

The generated probe is a separate VFS artifact delivered alongside real screenshots. Probe pixels could not be transferred into the local screenshot-composition filesystem with the exposed VFS tools, so a raster probe/render composite was not produced. The probe was reviewed through the image-reading tool and the actual captures were inspected directly; no generated image is presented as real implementation evidence. Raw probe and real rendered images are handed off separately.
