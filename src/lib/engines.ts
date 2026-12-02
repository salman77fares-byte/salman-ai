/** المحركات المتاحة للاختيار من الإعدادات (آمن للمتصفح — بلا مفاتيح). */
export const ENGINE_OPTIONS = [
  { id: "gemini", label: "Google Gemini Flash (سريع + بحث حي)" },
  { id: "groq", label: "Groq GPT-OSS (أسرع استجابة)" },
  { id: "openrouter", label: "OpenRouter (Llama / DeepSeek)" },
  { id: "gateway", label: "Salman Cloud (احتياطي مضمون)" },
] as const;

export type EngineId = (typeof ENGINE_OPTIONS)[number]["id"];
export const ENGINE_STORAGE_KEY = "salman-ai-engine";

/** Preserve the selection first; vision-incompatible engines are skipped. Gateway is final. */
export function engineOrder(selected: string | null | undefined, vision: boolean): EngineId[] {
  const order: EngineId[] = vision ? ["gemini", "openrouter"] : ["groq", "gemini", "openrouter"];
  const chosen = order.find((id) => id === selected);
  if (selected === "gateway") return ["gateway"];
  return [...(chosen ? [chosen, ...order.filter((id) => id !== chosen)] : order), "gateway"];
}
