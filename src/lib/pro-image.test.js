import { describe, it, expect } from "bun:test";
import { UNIFIED_IMAGE_MODEL } from "./pro-image";
import { APP_CONTEXT_POLICY } from "./app-context";
import { buildPollinationsUrl } from "./pollinations";
import { engineOrder } from "./engines";
import { mergeDictation, speechSnapshot } from "./voice-input";

describe("unified image engine", () => {
  it("uses one engine for every generation", () => expect(UNIFIED_IMAGE_MODEL).toBe("flux"));
  it("builds a direct url without keys", () => { const u = new URL(buildPollinationsUrl("a tree", 1)); expect(u.searchParams.get("model")).toBe("flux"); expect(u.searchParams.has("key")).toBe(false); });
});
describe("chat fallback order", () => {
  it("tries the selected engine first", () => expect(engineOrder("openrouter", false)[0]).toBe("openrouter"));
  it("falls back through all four engines", () => expect(engineOrder("gemini", false)).toEqual(["gemini", "groq", "openrouter", "gateway"]));
  it("skips groq for images", () => expect(engineOrder("groq", true)).not.toContain("groq"));
});
describe("voice dictation", () => {
  it("does not duplicate interim results", () => expect(speechSnapshot({ results: [Object.assign([{ transcript: "مرحبا" }], { isFinal: true })] })).toBe("مرحبا"));
  it("appends to existing text", () => expect(mergeDictation("اهلا", "بك")).toBe("اهلا بك"));
});
describe("assistant product knowledge policy", () => {
  it("does not announce features in greetings", () => expect(APP_CONTEXT_POLICY.announceOnGreeting).toBe(false));
  it("allows help on explicit app questions", () => expect(APP_CONTEXT_POLICY.explainOnExplicitAppQuestion).toBe(true));
});
