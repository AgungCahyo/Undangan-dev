import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function collectOpeningFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectOpeningFiles(full));
    } else if (entry.isFile() && /Opening\.tsx$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("Preview vs Production cover parity invariants", () => {
  it("marks every template *Opening.tsx root with data-inv-cover for preview containment", () => {
    const openingFiles = collectOpeningFiles(path.join(ROOT, "src/templates"));
    expect(openingFiles.length).toBeGreaterThanOrEqual(15);

    const missing = openingFiles.filter((file) => {
      const content = fs.readFileSync(file, "utf8");
      return !content.includes("data-inv-cover");
    });

    expect(
      missing.map((f) => path.relative(ROOT, f)),
      "Every template opening component must declare data-inv-cover so contained previews keep the cover aligned with production."
    ).toEqual([]);
  });

  it("keeps MagazineOpening covered on both centered and editorial branches", () => {
    const content = fs.readFileSync(
      path.join(ROOT, "src/templates/the-magazine/components/MagazineOpening.tsx"),
      "utf8"
    );
    const matches = content.match(/data-inv-cover=""/g) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  it("resets --kn-preview-header-h inside InvitationShell contained preview styles", () => {
    const content = fs.readFileSync(
      path.join(ROOT, "src/components/invitation/InvitationShell.tsx"),
      "utf8"
    );
    expect(content).toContain("--kn-preview-header-h: 0px;");
    expect(content).toContain('data-inv-cover-open={openingVisible ? "true" : "false"}');
  });

  it("contains DocumentRenderer inside TemplatePreviewClient and InvitationWorkspaceClient preview mode", () => {
    const tplClient = fs.readFileSync(
      path.join(ROOT, "src/components/templates/TemplatePreviewClient.tsx"),
      "utf8"
    );
    expect(tplClient).toContain("containedInFrame");

    const wsClient = fs.readFileSync(
      path.join(ROOT, "src/components/dashboard/InvitationWorkspaceClient.tsx"),
      "utf8"
    );
    expect(wsClient).toContain("containedInFrame");
  });

  it("prevents vertical clipping on short viewports in shared Opening.tsx", () => {
    const content = fs.readFileSync(
      path.join(ROOT, "src/components/Opening.tsx"),
      "utf8"
    );
    expect(content).toContain("overflow-y-auto overflow-x-hidden");
  });
});
