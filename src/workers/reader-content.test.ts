import { describe, expect, it, vi } from "vitest";

describe("reader section identity", () => {
  it("keeps headings beyond the catalogue and long continuation blocks distinct", async () => {
    const postMessage = vi.fn();
    let send!: (event: { data: unknown }) => Promise<void>;
    vi.stubGlobal("self", {
      addEventListener: (_: string, callback: typeof send) => { send = callback; },
      postMessage
    });
    try {
      await import("./reader-content.worker");
      const markdown = [
        "# A voyage", "Opening text.", "## The quay", "Water. ".repeat(6000),
        "## The estuary", "Starlit Cove"
      ].join("\n\n");
      await send({ data: {
        type: "init", markdown, headings: [{ order: 0, title: "A voyage" }]
      } });
      const { sections } = postMessage.mock.calls[0][0] as { sections: Array<{ id: string }> };
      expect(sections.length).toBeGreaterThan(3);
      expect(new Set(sections.map(s => s.id)).size).toBe(sections.length);

      await send({ data: { type: "search", id: 1, query: "starlit cove" } });
      const last = sections.length - 1;
      expect(postMessage).toHaveBeenLastCalledWith(expect.objectContaining({
        matches: [{ sectionIndex: last, occurrence: 0 }]
      }));
      await send({ data: { type: "render", indexes: [last] } });
      expect(postMessage).toHaveBeenLastCalledWith(expect.objectContaining({
        index: last, html: expect.stringContaining("Starlit Cove")
      }));
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
