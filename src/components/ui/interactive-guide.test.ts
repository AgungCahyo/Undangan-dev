import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Interactive guidance panel (Personal, Reseller, Client Share)", () => {
  it("provides dismissible, collapsible, localStorage-persisted guidance with zero external tour libraries", () => {
    const src = readFileSync("src/components/ui/InteractiveGuidePanel.tsx", "utf8");

    expect(src).toContain("window.localStorage.getItem(storageKey)");
    expect(src).toContain("window.localStorage.setItem(storageKey");
    expect(src).toContain("Tutup panduan");
    expect(src).toContain("guide-reopen-");
    expect(src).toContain("guide-panel-");
    expect(src).toContain('steps.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"');
  });

  it("mounts a 3-step real-state guidance flow on Personal dashboard", () => {
    const src = readFileSync("src/components/dashboard/DashboardClient.tsx", "utf8");

    expect(src).toContain('storageKey="kalanikah:guide:personal:v1"');
    expect(src).toContain("Pilih desain & buat draft");
    expect(src).toContain("Lengkapi data & pilih paket");
    expect(src).toContain("Terbitkan & kelola tamu");
    expect(src).toContain('statusKey === "paid_ready"');
  });

  it("mounts a 4-step real-state guidance flow on Reseller home dashboard (hidden when suspended)", () => {
    const src = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");

    expect(src).toContain('storageKey="kalanikah:guide:reseller:v1"');
    expect(src).toContain("!isSuspended ? (");
    expect(src).toContain("Isi WhatsApp usaha");
    expect(src).toContain("Siapkan saldo poin");
    expect(src).toContain("Buat undangan & tautan klien");
    expect(src).toContain("Tinjau & terbitkan");
    expect(src).toContain("Diperbarui setelah diserahkan");
  });

  it("mounts a 3-step scope-aware guidance flow on Client Share editor with partner branding", () => {
    const src = readFileSync("src/components/business/CustomerAssistedEditorClient.tsx", "utf8");

    expect(src).toContain('storageKey="kalanikah:guide:client:v1"');
    expect(src).toContain("accentColor={partnerName ? accentColor : undefined}");
    expect(src).toContain("defaultCollapsed={Boolean(submittedAt && !updatedAfterSubmit)}");
    expect(src).toContain("Lengkapi bagian yang diminta");
    expect(src).toContain("Tersimpan otomatis & cek pratinjau");
    expect(src).toContain("id=\"client-workarea\"");
    expect(src).toContain("id=\"client-handoff-bar\"");
  });
});
