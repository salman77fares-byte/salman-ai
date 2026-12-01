import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Images as ImagesIcon, Loader2, Sparkles } from "lucide-react";
import { addToGallery } from "@/lib/image-gallery";
import { useState } from "react";
import { toast } from "sonner";

import { GeneratedImage } from "@/components/salman/GeneratedImage";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { generateImageUrl, UNIFIED_IMAGE_MODEL, type GenerationModelId } from "@/lib/pro-image";
import { translateImagePrompt } from "@/lib/image-prompt.functions";

export const Route = createFileRoute("/images")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "إنشاء الصور — Salman AI" },
      { name: "description", content: "اكتب وصفاً وأنشئ صوراً بالذكاء الاصطناعي ثم عاينها وحمّلها." },
      { property: "og:title", content: "إنشاء الصور — Salman AI" },
      { property: "og:description", content: "أنشئ صوراً بالذكاء الاصطناعي مع Salman AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ImagesPage,
});

type Item = { id: number; url: string; prompt: string; model: GenerationModelId };

function ImagesPage() {
  const translate = useServerFn(translateImagePrompt);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const model: GenerationModelId = UNIFIED_IMAGE_MODEL;

  const push = async (english: string, m: GenerationModelId) => {
    const url = await generateImageUrl(english, m);
    const item = { id: Date.now(), url, prompt: english, model: m };
    addToGallery({ ...item, createdAt: item.id });
    setItems((prev) => [item, ...prev]);
  };

  const generate = async () => {
    const text = prompt.trim();
    if (!text || busy) return;
    if (!navigator.onLine) {
      toast.error("لا يوجد اتصال بالإنترنت. يرجى الاتصال لإنشاء الصور.");
      return;
    }
    setBusy(true);
    try {
      let english = text;
      try {
        english = (await translate({ data: { prompt: text.slice(0, 600) } })).prompt || text;
      } catch {
        /* use the original text */
      }
      await push(english, model);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذّر إنشاء الصورة.");
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async (item: Item) => {
    if (busy) return;
    setBusy(true);
    try { await push(item.prompt, model); }
    catch (error) { toast.error(error instanceof Error ? error.message : "تعذّر إعادة التوليد."); }
    finally { setBusy(false); }
  };

  return (
    <div className="h-dvh overflow-y-auto overscroll-contain bg-background">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-background/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <Button asChild size="icon" variant="ghost" className="rounded-full" aria-label="رجوع">
          <Link to="/chat">
            <ArrowRight className="size-5" />
          </Link>
        </Button>
        <h1 className="flex-1 text-lg font-extrabold">إنشاء الصور</h1>
        <Button asChild size="sm" variant="secondary" className="rounded-xl text-xs font-bold">
          <Link to="/gallery">
            <ImagesIcon className="size-3.5" />
            مكتبة الصور
          </Link>
        </Button>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 p-4">
        <div className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
          <p className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <Sparkles className="size-3.5" /> محرك Salman Image الموحّد — جودة عالية وتحسين تلقائي للوصف العربي
          </p>
          <Textarea
            dir="auto"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="صف الصورة التي تريدها... مثال: قلعة على جبل وقت الغروب"
            className="min-h-24 rounded-2xl"
            maxLength={600}
          />
          <Button
            onClick={() => void generate()}
            disabled={busy || !prompt.trim()}
            className="w-full rounded-xl brand-gradient-bg font-extrabold text-primary-foreground hover:opacity-90"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            إنشاء الصورة
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">ستظهر صورك هنا.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {items.map((item) => (
              <GeneratedImage
                key={item.id}
                url={item.url}
                prompt={item.prompt}
                busy={busy}
                onRegenerate={() => void regenerate(item)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
