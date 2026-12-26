# 02 — Runtime Integration Map

```
DocumentRenderer.tsx (editor | preview | published)
  └─ InvitationShell.tsx
       ├─ buildInvitationNavigationRegistry(doc)  ← src/templates/shared/navigation.ts
       ├─ MusicProvider (renderMode, audioSrc)    ← src/context/MusicContext.tsx
       ├─ OpeningComp / FooterComp / MusicWidgetComp (per-template overrides)
       ├─ FloatingBarComp → FloatingBarNavButton  ← src/templates/shared/FloatingBarNav.tsx
       ├─ PhotoBooth (lazy next/dynamic modal)    ← src/components/PhotoBooth.tsx
       └─ COMPONENT_REGISTRY                      ← src/modules/invitations/registry.tsx
            ├─ EventDetails → useResolvedEvents() → normalizeEventsList()
            ├─ RSVP / template RSVP → resolveFeatureAdapter()
            ├─ Wishes / template Wishes → resolveFeatureAdapter()
            └─ CatchTheLove → resolveFeatureAdapter() + visibilitychange pause
```

Every active template keeps its own presentation files under `src/templates/<slug>/` while consuming shared logic from `src/templates/shared/`.
