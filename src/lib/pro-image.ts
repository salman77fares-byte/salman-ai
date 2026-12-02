import { buildPollinationsUrl, type ImageModelId } from "./pollinations";

export type GenerationModelId = ImageModelId | "openai-pro";
/** المحرك الموحّد: كل توليد (جديد أو إعادة توليد لصورة قديمة) يمر بمحرك واحد مباشر بلا مفاتيح. */
export const UNIFIED_IMAGE_MODEL: ImageModelId = "flux";
export async function generateImageUrl(prompt: string, _model?: GenerationModelId): Promise<string> {
  if (!navigator.onLine) throw new Error("لا يوجد اتصال بالإنترنت. يرجى الاتصال لإنشاء الصور.");
  return buildPollinationsUrl(prompt, undefined, UNIFIED_IMAGE_MODEL);
}
