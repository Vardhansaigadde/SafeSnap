# SafeSnap UI Redesign Checklist (`apps/web/`)

Inventory of all pages, routes/states, and shared components in `apps/web/` to align with the SafeSnap Minimalism & Swiss Style design system (`global.css` tokens, 44px touch targets, visible focus rings, `#F87171` for red text on dark surfaces, `#DC2626` only for fills/borders).

---

## Step 1: Inventory (Audit Findings)

### Pages & Routes
| Item | File / Location | Current State & Gaps Found |
|---|---|---|
| **Upload Screen** (`upload`) | `apps/web/src/pages/UploadPage.jsx` | Uses Swiss 2-column grid, but contains inline `style={{ marginBottom: 0 }}`; needs `#F87171` error text token check and explicit disabled/loading polish. |
| **Camera Screen** (`camera`) | `apps/web/src/pages/CameraPage.jsx` | Uses single-column stack instead of `.swiss-grid` with guidance rail; lacks loading indicator during `starting`; renders empty `<video>` box when in `error` state; lacks retry camera button. |
| **Report & Results Screen** (`report`) | `apps/web/src/pages/ReportPage.jsx` | Uses `.page-stack` without loading/empty/error states when `report` or `tests` is missing; `CopyHashButton` (`btn-small`) is `36px` tall (< `44px` touch target); `Weak`/`fail` use `#fca5a5` instead of `#F87171`; no visual slot for `images.diff_map_url`. |
| **Not Found / Error Route** (`*` / unknown) | `apps/web/src/App.jsx` (missing `NotFoundPage.jsx`) | `App.jsx` uses `activePage` state with no URL path/hash routing and no 404/unknown-route fallback screen. |

### Shared Components & Styling
| Component | File | Current State & Gaps Found |
|---|---|---|
| **Design Tokens & CSS** | `apps/web/src/styles/global.css` | `--color-fail-text` is `#fca5a5` instead of `#F87171`; `--color-fail-border` uses `rgba(248,113,113,0.4)` instead of `#DC2626`; several hardcoded `rgba(...)`, `#475569`, and raw `padding`/`font-size` values; `.btn-small` `min-height: 36px` (< 44px). |
| **App Shell & Nav** | `apps/web/src/App.jsx` | Sticky header, skip link, and nav tabs exist; needs route/hash synchronization + 404 fallback rendering + clean error boundary/state handling. |
| **Icons** | `apps/web/src/components/Icons.jsx` | Outline SVG set exists; missing `ArrowsLeftRightIcon`, `CheckIcon`, `RefreshIcon`, and `XIcon` (slider currently uses Unicode `⇄`). |
| **Before/After Slider** | `apps/web/src/components/BeforeAfterSlider.jsx` | Uses Unicode `⇄` handle instead of SVG icon; lacks empty/missing-image fallback state when `beforeSrc` or `afterSrc` is empty. |
| **Limits Notice** | `apps/web/src/components/LimitsNotice.jsx` | Contains inline `style={{ marginBottom: 0 }}` and `style={{ marginTop: '0.5rem' }}`; should use CSS classes and spacing tokens only. |

---

## Step 2: Shared Pieces Checklist
- [x] `apps/web/src/styles/global.css`: Set `--color-fail-text: #F87171`, `--color-fail-border: #DC2626`, replace all hardcoded colors/spacing with CSS tokens, enforce `min-height: 44px` on all interactive buttons (including `.btn-small`), ensure `min-width: 0` on grid children and `overflow-x: hidden` safety for 375px viewports.
- [x] `apps/web/src/components/Icons.jsx`: Add `SwapIcon`, `CheckIcon`, `RefreshIcon`, `SpinnerIcon` (consistent `1.75px` outline SVGs).
- [x] `apps/web/src/components/BeforeAfterSlider.jsx`: Replace `⇄` with `SwapIcon`, add empty-state fallback when images are missing, preserve 44px range touch target and focus ring.
- [x] `apps/web/src/components/LimitsNotice.jsx`: Remove all inline styles and use shared `.limits-title` / `.limits-summary` token classes.
- [x] `apps/web/src/App.jsx`: Sync route state cleanly (`upload`, `camera`, `report`, plus unknown route 404 fallback) and pass explicit loading/error props cleanly.

---

## Step 3: Screen-by-Screen Redesign Checklist
- [x] **1. Upload Screen** (`apps/web/src/pages/UploadPage.jsx`) — Remove inline styles, verify loading/empty/error/disabled states, `#F87171` errors, 44px targets, run `npm test` & `npm run build`.
- [x] **2. Camera Screen** (`apps/web/src/pages/CameraPage.jsx`) — Apply Swiss 2-column grid with Camera Guidance & Privacy rail, explicit `starting` loading state, empty/error fallback with `Retry Camera` + `Upload Photo Instead`, disabled states, run `npm test` & `npm run build`.
- [x] **3. Report & Results Screen** (`apps/web/src/pages/ReportPage.jsx`) — Add loading, empty (`!report` / empty `tests`), and error states; enforce 44px touch targets on `CopyHashButton`; display `#F87171` for `Weak`/`fail`; support `diff_map_url`; run `npm test` & `npm run build`.
- [x] **4. Not Found / Error Fallback Screen** (`apps/web/src/pages/NotFoundPage.jsx`) — Swiss-styled 404 / unknown-route screen with clear recovery CTAs back to Upload, Camera, or Sample Report; run `npm test` & `npm run build`.

---

## Step 4: Final Verification Pass
- [x] Check responsive layout at `375px` and `1440px` (no unintended horizontal overflow, readable tables/hashes, 44px targets).
- [x] Verify color contrast (`#F87171` on `#192134`/`#10192E` >= 4.5:1, `#DC2626` only on fills/borders, focus rings visible everywhere).
- [x] Verify `npm test` and `npm run build` pass after final edit.
