import { describe, expect, it } from "vitest";
import { invitation } from "./invitation";
import { COUPLE_SHORT, brideNickname, groomFirstName } from "./couple";

// Guards the C3 adoption: strings must equal the old inline `split(" ")` results.
describe("couple display names", () => {
  const { groom, bride } = invitation.couple;
  it("matches the legacy inline derivations", () => {
    expect(groomFirstName).toBe(groom.name.split(" ")[0]);
    expect(brideNickname).toBe(bride.name.split(" ")[2]);
    expect(COUPLE_SHORT).toBe(`${groom.name.split(" ")[0]} & ${bride.name.split(" ")[2]}`);
  });
});
