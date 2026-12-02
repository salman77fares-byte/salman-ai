import { createFileRoute } from "@tanstack/react-router";
import { buildPollinationsUrl } from "@/lib/pollinations";
import { z } from "zod";

export const Route = createFileRoute("/api/images")({
  server: { handlers: { POST: async ({ request }) => {
    const input = z.object({ prompt: z.string().trim().min(1).max(4000) }).safeParse(await request.json().catch(() => null));
    if (!input.success) return Response.json({ error: "أدخل وصف الصورة." }, { status: 400 });
    return Response.json({ image: buildPollinationsUrl(input.data.prompt) }, { headers: { "Cache-Control": "no-store" } });
  } } },
});
