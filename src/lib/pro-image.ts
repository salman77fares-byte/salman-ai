import { z } from "zod";
import { buildPollinationsUrl, type ImageModelId } from "./pollinations";

export type GenerationModelId = ImageModelId | "openai-pro";
export const proImageSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  apiKey: z.string().trim().min(1).max(512).regex(/^[^\s]+$/),
});

// Deliberately session-only: never serialize credentials to storage or gallery.
let sessionKey = "";
export const getImageKey = () => sessionKey;
export const setImageKey = (value: string) => { sessionKey = value.trim(); };
export const defaultImageModel = (key: string): GenerationModelId => key.trim() ? "openai-pro" : "flux";
export const proImageBody = (prompt: string) => ({
  model: "gpt-image-1", prompt, quality: "high", size: "1024x1024", n: 1,
});

/** المحرك الموحّد: كل توليد (جديد أو إعادة توليد لصورة قديمة) يمر بمحرك واحد مباشر بلا مفاتيح. */
export const UNIFIED_IMAGE_MODEL: ImageModelId = "flux";
export async function generateImageUrl(prompt: string, _model?: GenerationModelId): Promise<string> {
  if (!navigator.onLine) throw new Error("لا يوجد اتصال بالإنترنت. يرجى الاتصال لإنشاء الصور.");
  return buildPollinationsUrl(prompt, undefined, UNIFIED_IMAGE_MODEL);
}
