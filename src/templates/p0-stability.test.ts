import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

describe("Plan E P0 Stability Checks (new test, not original Phase 2G)", () => {
  it("keeps all Balai Keraton local image assets present and non-empty on disk", () => {
    const requiredAssets = [
      "public/images/templates/balai-keraton/pendopo-arch.jpg",
      "public/images/templates/balai-keraton/silk-burgundy.jpg",
      "public/images/templates/balai-keraton/bone-paper.jpg",
    ];

    for (const relPath of requiredAssets) {
      const fullPath = path.join(ROOT, relPath);
      expect(existsSync(fullPath), `${relPath} must exist on disk`).toBe(true);
      const stats = statSync(fullPath);
      expect(stats.size, `${relPath} must be non-empty`).toBeGreaterThan(1024);
      const header = readFileSync(fullPath).subarray(0, 3);
      expect(Array.from(header), `${relPath} must be a valid JPEG`).toEqual([
        0xff, 0xd8, 0xff,
      ]);
    }
  });

  it("ensures every local /images/templates/* path referenced by classic-burgundy-v2 exists on disk", () => {
    const filesToScan = [
      "src/templates/classic-burgundy-v2/components/BalaiOpening.tsx",
      "src/templates/classic-burgundy-v2/components/BalaiSectionsA.tsx",
      "src/templates/classic-burgundy-v2/styles.ts",
    ];
    const assetPattern = /\/images\/templates\/[a-zA-Z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg)/g;

    for (const relFile of filesToScan) {
      const source = readFileSync(path.join(ROOT, relFile), "utf8");
      const matches = source.match(assetPattern) ?? [];
      for (const webPath of matches) {
        const diskPath = path.join(ROOT, "public", webPath);
        expect(existsSync(diskPath), `${relFile} references missing ${webPath}`).toBe(true);
      }
    }
  });

  it("eliminates direct unguarded useReducedMotion() calls outside useHydratedReducedMotion", () => {
    const checkedFiles = [
      "src/templates/shared/hooks.tsx",
      "src/templates/shared/motion-presets.tsx",
      "src/components/Opening.tsx",
      "src/components/CatchTheLove.tsx",
      "src/templates/classic-signature-v2/components/primitives/AnimatePlateButton.tsx",
      "src/templates/classic-signature-v2/components/primitives/AtelierMaskFrame.tsx",
      "src/templates/classic-signature-v2/components/primitives/CoutureBlurFade.tsx",
      "src/templates/classic-signature-v2/components/primitives/MotionMonogramComparison.tsx",
    ];

    for (const relFile of checkedFiles) {
      const source = readFileSync(path.join(ROOT, relFile), "utf8");
      expect(source, `${relFile} should use useHydratedReducedMotion`).not.toContain(
        "useReducedMotion()"
      );
      expect(source, `${relFile} should import useHydratedReducedMotion`).toContain(
        "useHydratedReducedMotion"
      );
    }
  });
});
