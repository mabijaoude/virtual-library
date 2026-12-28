import { Children, isValidElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { Hearth } from "./Hearth";
import { advanceRoomTime } from "./roomTime";

const clock = vi.hoisted(() => ({ value: 0 }));
vi.mock("react", async original => ({
  ...await original<typeof import("react")>(),
  useContext: () => clock,
  useMemo: (make: () => unknown) => make(),
}));

describe("Heritage hearth", () => {
  it.each(["lite", "balanced", "cinematic"] as const)("keeps the %s flames on the live room clock", quality => {
    clock.value = 3;
    const children = Children.toArray(Hearth({ quality }).props.children);
    const shader = children.find(child => isValidElement(child) && child.type === "shaderMaterial");
    if (!isValidElement<Record<string, unknown>>(shader)) throw new Error("Missing flame material");

    // A bulk uniforms prop can look live in Node but gets copied in the browser.
    const seconds = shader.props["uniforms-seconds"];
    expect(seconds).toBe(clock);
    advanceRoomTime(clock, 0.05, false);
    expect(seconds).toEqual({ value: 3.05 });
    advanceRoomTime(clock, 0.05, true);
    expect(seconds).toEqual({ value: 3.05 });
    advanceRoomTime(clock, 0.05, false);
    expect(seconds).toBe(clock);
    expect(clock.value).toBeCloseTo(3.1);
  });
});
