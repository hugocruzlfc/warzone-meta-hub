import { describe, expect, it } from "vitest";
import { statEffect, statPolarity } from "./stat-polarity";

describe("statPolarity", () => {
  it.each([
    ["Damage Profiles", "Max Damage", "higher"],
    ["Damage Profiles", "Max Damage Range", "higher"],
    ["Location Modifiers", "Head", "higher"],
    ["Stats", "Bullet Velocity", "higher"],
    ["Stats", "Magazine Size", "higher"],
    ["Stats", "Recoil", "lower"],
    ["Stats", "Gun Kick", "lower"],
    ["Stats", "ADS Time", "lower"],
    ["Stats", "Reload Time", "lower"],
    ["Stats", "Sprint to Fire Time", "lower"],
  ] as const)("%s / %s is %s-is-better", (group, stat, expected) => {
    expect(statPolarity(group, stat)).toBe(expected);
  });

  it("does not guess for stats it does not know", () => {
    expect(statPolarity("Stats", "Reload Speed")).toBeNull();
    expect(statPolarity("Stats", "Handling")).toBeNull();
  });
});

describe("statEffect", () => {
  it("combines numeric direction with polarity", () => {
    expect(statEffect("up", "higher")).toBe("buff");
    expect(statEffect("down", "higher")).toBe("nerf");
    expect(statEffect("up", "lower")).toBe("nerf");
    expect(statEffect("down", "lower")).toBe("buff");
  });

  it("is neutral without change and unknown without information", () => {
    expect(statEffect("none", "higher")).toBe("neutral");
    expect(statEffect("none", null)).toBe("neutral");
    expect(statEffect("up", null)).toBe("unknown");
    expect(statEffect("unknown", "higher")).toBe("unknown");
  });
});
