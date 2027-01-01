# 11 — Information Architecture

## Public Discovery
- `/` — Editorial studio landing page (lookbook, workflow, transparent pricing, FAQ)
- `/templates` — Visual template gallery with real preview images and filter rail
- `/templates/[slug]` — Full live template detail & preview
- `/pricing` — Clear personal plan and optional add-on ledger
- `/business` — Reseller & WO prepaid point program overview

## Personal Journey
- `/login`, `/register`, `/forgot-password`, `/reset-password` — Preserves `?template=` selection
- `/onboarding` — Calm first-invitation setup (no repeated template selection)
- `/dashboard` — Invitation-first studio (`Undangan Saya` default when invitations exist; `Pilih Desain` when empty or `?template=` provided)
- `/dashboard/[invitationId]` — Shared guided builder (`Desain`, `Informasi`, `Foto`, `Personalisasi`, `Pratinjau`, `Tinjau & Terbitkan`) + `Tamu & RSVP`
- `/dashboard/[invitationId]/publish` — In-context review, optional PhotoBooth/PhotoWall add-on, Midtrans checkout, confirmation, post-publish sharing
- `/dashboard/billing` — Payment history, renewals, custom domain add-on
- `/dashboard/account` — Profile & security

## Reseller Journey
- `/business/onboarding` — Reseller activation with point packages
- `/business/dashboard` — Client invitations, create draft (0 points), delegated link generation, point ledger
- Shared `/dashboard/[invitationId]` & `/dashboard/[invitationId]/publish` — Context-aware reseller activation (`1 poin = 6 bulan`)

## Delegated Client Journey
- `/share/edit/[token]` — **Ruang Persiapan Undangan** (scope-gated content, media, guests, message, RSVP)
