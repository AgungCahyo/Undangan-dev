# T0 — Photo / Photobooth Button Runtime Trace

> **Workspace Disclaimer**: Conducted in authorized controlled non-Git development workspace `/app/applet`. Authoritative Git repository, Playwright Chromium, live Supabase, live Midtrans, and real-device camera verification are unavailable.

## 1. Exact Step-by-Step Guest Trace (Invitation → First Visible Interface)

The Photo/Photobooth button inside an invitation does **NOT** navigate to `/booth` or `/i/[slug]/booth`. It opens an in-page modal via a custom window event and React portal that **escapes** `[data-inv-scope]`.

| Step | Component / File | Mechanism & Evidence |
| --- | --- | --- |
| 1. Visible Button | Template `*Chrome.tsx` (`FloatingBar`), default `src/components/FloatingBar.tsx:107`, and `src/templates/shared/FloatingBarNav.tsx:576` | Renders camera / `Photo Booth` action when `capabilities.photoBooth` & entitlement allow. |
| 2. Event Handler | `triggerPhotoBoothModal()` (`src/templates/shared/hooks.tsx:1106`) | Dispatches `window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))` (`src/lib/floating-bar`). |
| 3. Event Listener | `src/components/PhotoBooth.tsx:29-33` | Mounted by `src/components/invitation/InvitationShell.tsx:430,486,497,574,578`. Sets local `open = true`. |
| 4. Dynamic Import | `src/components/PhotoBooth.tsx:8-14` | Calls `dynamic(() => import("@/src/components/photobooth/PhotoBoothModal"), { ssr: false })` **with NO `loading:` fallback component**. |
| 5. Modal Wrapper | `src/components/photobooth/PhotoBoothModal.tsx:9-43` | Forwards props to `<PhotoboothStudio />`, but `<PhotoBooth />` passes **only** `guestName` and `onClose` — omitting `templateId` and `templateVersion` (relies purely on `useInvitationRuntime()`). |
| 6. Portal Escape | `src/features/photobooth/components/PhotoboothStudio.tsx:969` | Calls `createPortal(modalNode, document.body)`, mounting **outside** `[data-inv-scope]` / `.kn-tpl-*` CSS variables and scoped template fonts. |
| 7. **First Visible Interface** | `src/features/photobooth/components/PhotoboothPermissionState.tsx` inside `PhotoboothStudio.tsx` | Guest sees permission/welcome prompt FIRST — **not** `/booth` and **not** the live camera. |
| 8. Subsequent States | `PhotoboothCamera.tsx`, `PhotoboothCountdown.tsx`, `PhotoboothSlotStrip.tsx`, `PhotoboothLayoutPicker.tsx`, `PhotoboothFilterPicker.tsx`, `PhotoboothFramePicker.tsx`, `PhotoboothToolbar.tsx`, `PhotoboothResult.tsx`, `PhotoboothErrorState.tsx` | All share one single structural shell (header bar → centered card → bottom dock / 320px right sidebar) across all 15 templates. |

## 2. Standalone Routes Comparison (`/booth` and `/i/[slug]/booth`)

- `/booth` (`app/booth/page.tsx`): accepts `?template=`, `?version=`/`?v=`, `?couple=`, `?date=` and renders a template-matched backdrop canvas behind `PhotoboothStudio`. However, `<Suspense>` fallback still hardcodes `#141210`.
- `/i/[slug]/booth` (`app/i/[slug]/booth/page.tsx` → `TenantBoothClient.tsx`): passes resolved `templateId`/`templateVersion` and renders a template-matched backdrop canvas behind the modal portal.
- **Root Gap**: Even when Batches 3–4 themed `/booth`, `TenantBoothClient`, `modal-chrome.ts`, pickers, and countdown, the **in-invitation modal entry** lacked:
  1. A template-aware lazy `loading` state in `PhotoBooth.tsx`.
  2. Explicit forwarding of `templateId` / `templateVersion` / `coupleNames` / `displayDate` / `invitationSlug` / `invitationId` from `PhotoBooth.tsx` (defensive against context gaps).
  3. Consistent `chrome.controlBorderRadius` on desktop `PhotoboothToolbar.tsx` buttons (`Galeri`, `Timer`, `Kamera`) and `PhotoboothResult.tsx` status/input/share controls.
  4. Removal of hardcoded `#141210` / `#FFFDF9` / `#FFFFFF` / `#dc2626` hexes in modal chrome.
  5. Distinct **structural composition variants** (`PhotoboothPermissionState` & `PhotoboothStudio` header/card architecture) per template design language (archive/herbarium, editorial masthead, cinema 35mm, poster ticket, postcard, wax-seal letter, heritage double-rule, minimal gallery index).

## 3. Photo Wall Trace

- Inside invitation: `FloatingBarNav` / `*Chrome` links or opens Photo Wall URL (`/i/[slug]/wall`).
- `/i/[slug]/wall` (`app/i/[slug]/wall/page.tsx`): passes `templateId` + `templateVersion` into `PhotoWall.tsx`.
- `/photowall` (`app/photowall/page.tsx`): passes **NO** `templateId` or `templateVersion`, defaulting unconditionally to `editorial-gold`.
- `PhotoWall.tsx` `CenteredPanel` (`lines 926-932`): only differentiates `poster` and `double-rule`, falling back to `rounded-2xl` for all other templates including sharp `minimal-ivory`, `the-magazine`, `the-atelier`, and `the-noir`.
- `PhotoWall.tsx` `PhotoLightbox` (`lines 1232-1314`): hardcodes `rounded-full border-white/25 bg-black/45 text-white` buttons across all 15 templates.
- `PhotoWall.tsx` empty/loading/error circular icon badges & refresh button (`lines 428,438,468,502`) hardcode `rounded-full`.
