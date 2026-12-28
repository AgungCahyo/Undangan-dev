# 00 — Workspace Provenance & Authorization Boundaries

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)
> **Baseline Timestamp (UTC):** `20261228T030220Z`
> **Authorization:** Temporary controlled local continuation approved explicitly by user for this development session.

## 1. Repository Gate Result

- `/app/applet` contains **no `.git` directory**.
- Parent `/app` directory contains only: `applet`, `cloudsql`, `cloud_sql_proxy`, `control-plane-api`, `.dev.pid`, and `start.sh`.
- **Authoritative branch, remote origin, and HEAD commit:** **UNAVAILABLE / UNVERIFIED**.
- This workspace is **NOT** confirmed identical to the production repository. All reports and manifests retain this limitation.

## 2. Explicit Boundaries

### Allowed in this session
- Read-only inspection
- Local source modifications & refactoring within scoped objectives
- Local documentation under `docs/photobooth-publishing-renaissance/`
- Unit tests & mock-backed integration checks
- Local TypeScript check (`tsc --noEmit`), ESLint, and HTTP smoke checks
- Controlled backup outside the source tree & SHA-256 change manifest

### Prohibited in this session
- `git init` or inventing a Git remote
- Claiming an authoritative branch or HEAD
- Production deployment, database changes, or migration execution
- Live Midtrans transactions or live reseller point deductions
- Destructive database operations or overwriting another workspace
- Claiming production readiness or real-device/browser verification when tooling/credentials are unavailable

## 3. Verified External Backup

- **Backup directory:** `/tmp/kalanikah-backup-20261228T030220Z`
- **Archive:** `/tmp/kalanikah-backup-20261228T030220Z/workspace-target-snapshot.tar.gz`
- **Files captured:** `69`
- **Archive SHA-256:** `d28aa505b83996fb67563fa521882949c0eb29080709f24af50c65df7ae2121b`
- **File list:** `/tmp/kalanikah-backup-20261228T030220Z/backup-filelist.txt`
- **Checksum file:** `/tmp/kalanikah-backup-20261228T030220Z/backup-sha256.txt`

### Rollback Command
To restore a single file from the verified pre-edit backup:
```bash
tar -xzf /tmp/kalanikah-backup-20261228T030220Z/workspace-target-snapshot.tar.gz -C /app/applet <relative-path>
```

## 4. Environment Limitations
- **Git:** Absent in `/app/applet`.
- **Supabase & Midtrans runtime credentials:** Absent (only `.env.example` present). Authenticated DB flows and live payment callbacks cannot be executed in this container.
- **Playwright Chromium binary:** Absent. Visual browser screenshot verification cannot be executed here.
- **Real mobile devices / live camera hardware:** Not available.
