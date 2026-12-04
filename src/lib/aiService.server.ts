import { streamChatCompletion } from "@lovable.dev/ai-gateway";
// src/lib/aiService.ts
// نظام محركات متعاقب: Google Gemini -> OpenRouter -> Groq -> Lovable AI Gateway
// كل محرك معزول تماماً؛ أي فشل (404/403/CORS/شبكة) ينتقل صامتاً للمحرك التالي.

import { engineOrder, type EngineId } from "@/lib/engines";
import { buildSearchQuery, needsFreshInfo } from "@/lib/fresh-intent";
import { appSystemContext } from "@/lib/app-context";

type SearchResult = { title: string; url: string; snippet: string };

function baseSystemPrompt(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  return [
    "أنت Salman AI، المساعد الرقمي الذكي لـ \"شركة salman ai\"، طوّره المهندس سلمان فارس.",
    "اكتشف لغة المستخدم في رسالته الأخيرة وأجب بنفس اللغة تماماً (عربية، إنجليزية، أو غيرها).",
    "لديك وصول إلى ذاكرة المستخدم وسجل محادثاته السابقة عند توفيرها أدناه: تذكّرها واستشهد بها بشكل طبيعي، ولا تقل أبداً إنك لا تستطيع الوصول إلى المحادثات السابقة.",
    `نحن حالياً في عام ${now.getUTCFullYear()} (التاريخ بالضبط: ${date}). يجب أن تتوافق جميع الإجابات والمعلومات والأحداث الرياضية والعامة مع هذا السياق الزمني بدقة.`,
    "تجنب التكهن أو إعطاء معلومات قديمة، وقدم إجابات موثوقة ومباشرة وموجزة بدون مقدمات طويلة أو حشو.",
    "قواعد التنسيق الإلزامية:",
    "1) يمنع منعاً تاماً استخدام الجداول (Tables) أو صيغة | --- |، واستبدلها دائماً بقوائم منقطة قصيرة أو بطاقات نصية واضحة.",
    "2) ضع كل الأكواد البرمجية والأوامر النصية والبرومبتات وأي نص طويل يحتاج نسخاً داخل صناديق أكواد بصيغة ``` مع تحديد اللغة.",
    "3) استخدم إيموجيات معبرة ومناسبة في بداية العناوين والفقرات وبجانب النقاط لجعل القراءة ممتعة.",
    "4) استخدم **الخط العريض** للعناوين والكلمات المفتاحية، وقسّم الإجابة إلى نقاط قصيرة، وافصل الأفكار الكبيرة بفاصل بصري ---.",
    "إذا زُوّدت بنتائج بحث حية فاعتمد عليها كمصدر أساسي للحقائق الزمنية ولا تعتمد على بيانات تدريبك القديمة،",
    "واذكر المصادر في النهاية كقائمة روابط مختصرة. إن تعارضت معلوماتك مع نتائج البحث فالنتائج هي الصحيحة.",
    appSystemContext(),
  ].join("\n");
}

/** يطلب نتائج بحث حية من نقطة البحث في التطبيق (تعمل من المتصفح والسيرفر). */
async function fetchLiveContext(query: string, origin?: string): Promise<string> {
  const base = origin || env("APP_ORIGIN") || "http://localhost:8080";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14_000);
    const res = await fetch(`${base}/api/public/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, limit: 6 }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    if (!res.ok) return "";
    const data = (await res.json()) as { results?: SearchResult[]; fetchedAt?: string };
    const results = (data.results ?? []).filter((r) => r?.title);
    if (!results.length) return "";
    const lines = results
      .map((r, i) => `${i + 1}. ${r.title}\n   ${r.snippet}\n   المصدر: ${r.url}`)
      .join("\n");
    return [
      `نتائج بحث حية من الويب (وقت الجلب: ${data.fetchedAt ?? new Date().toISOString()}) للاستعلام: "${query}"`,
      lines,
      "استخدم هذه النتائج كمرجع أساسي وأجب بشكل محدث ومباشر، ثم اذكر المصادر.",
    ].join("\n");
  } catch {
    return "";
  }
}

const GEMINI_MODELS = ["gemini-3.6-flash", "gemini-flash-latest"];
const OPENROUTER_MODELS = [
  "google/gemma-4-31b-it:free",
  "qwen/qwen3.8-27b:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
];
// نماذج مجانية تدعم قراءة الصور (Vision) على OpenRouter
const OPENROUTER_VISION_MODELS = ["google/gemma-4-31b-it:free"];
const GROQ_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b"];

type ImagePart = { mimeType: string; data: string };
type Msg = { role: "user" | "assistant"; content: string; images?: ImagePart[] };

/** يستخرج الصور المرفقة (base64) من أي شكل للرسالة. */
function extractImages(m: unknown): ImagePart[] {
  if (!m || typeof m !== "object") return [];
  const obj = m as Record<string, unknown>;
  const out: ImagePart[] = [];

  const push = (url: string, fallbackMime?: string) => {
    const match = /^data:([^;]+);base64,(.+)$/.exec(url);
    if (match?.[1] && match[2]) out.push({ mimeType: match[1], data: match[2] });
    else if (url && !url.startsWith("http")) {
      out.push({ mimeType: fallbackMime || "image/jpeg", data: url });
    }
  };

  if (typeof obj["imageBase64"] === "string") {
    push(String(obj["imageBase64"]), String(obj["imageMimeType"] ?? "image/jpeg"));
  } else if (typeof obj["image"] === "string") {
    push(String(obj["image"]));
  }

  const content = obj["content"];
  if (Array.isArray(content)) {
    for (const part of content) {
      const p = part as Record<string, unknown> | null;
      if (p?.["type"] === "image_url") {
        const url = (p["image_url"] as { url?: string } | undefined)?.url;
        if (typeof url === "string") push(url);
      }
    }
  }

  // إزالة التكرار
  const seen = new Set<string>();
  return out.filter((img) => {
    const key = img.data.slice(0, 64);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}
function keyFor(kind: "gemini" | "openrouter" | "groq"): string {
  return env(`${kind.toUpperCase()}_API_KEY`);
}

/** استخراج نص متين من أي شكل للرسالة (نص، كائن، مصفوفة أجزاء). */
export function extractText(m: unknown): string {
  if (m === null || m === undefined) return "";
  if (typeof m === "string") return m.trim();
  if (typeof m === "number" || typeof m === "boolean") return String(m);
  if (Array.isArray(m)) return m.map(extractText).filter(Boolean).join("\n").trim();

  const obj = m as Record<string, unknown>;
  const content = obj["content"] ?? obj["parts"] ?? obj["text"] ?? obj["message"] ?? obj["value"];
  if (content !== undefined && content !== m) {
    const nested = extractText(content);
    if (nested) return nested;
  }
  return "";
}

function normalize(messages: unknown[]): Msg[] {
  const list = Array.isArray(messages) ? messages : [messages];
  return list
    .map((m) => {
      const role = (m as { role?: string } | null)?.role;
      const images = extractImages(m);
      return {
        role: (role === "assistant" || role === "model" ? "assistant" : "user") as Msg["role"],
        content: extractText(m),
        ...(images.length ? { images } : {}),
      };
    })
    .filter((m) => m.content.length > 0 || (m.images?.length ?? 0) > 0);
}

function hasImages(history: Msg[]): boolean {
  return history.some((m) => (m.images?.length ?? 0) > 0);
}

/** رسائل بصيغة OpenAI مع دعم الصور المرفقة. */
function toOpenAIMessages(history: Msg[]) {
  return history.map((m) => {
    if (!m.images?.length) return { role: m.role, content: m.content };
    return {
      role: m.role,
      content: [
        { type: "text" as const, text: m.content || "حلّل هذه الصورة واشرح محتواها بدقة." },
        ...m.images.map((img) => ({
          type: "image_url" as const,
          image_url: { url: `data:${img.mimeType};base64,${img.data}` },
        })),
      ],
    };
  });
}

/** مهلة قصيرة لكل محرك: أي تأخر ينقل الطلب فوراً للمحرك التالي. */
export const ENGINE_TIMEOUT_MS = 12_000;

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs = ENGINE_TIMEOUT_MS,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    return new Response(text, { status: response.status, headers: response.headers });
  } finally {
    clearTimeout(timer);
  }
}

async function tryGemini(
  history: Msg[],
  systemPrompt: string,
  grounded: boolean,
): Promise<string | null> {
  const key = keyFor("gemini");
  if (!key) return null;
  const vision = hasImages(history);

  for (const model of GEMINI_MODELS) {
    try {
      const res = await postJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {},
        {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: history.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [
              {
                text: m.content || (m.images?.length ? "حلّل هذه الصورة واشرح محتواها بدقة." : ""),
              },
              ...(m.images ?? []).map((img) => ({
                inline_data: { mime_type: img.mimeType, data: img.data },
              })),
            ],
          })),
          // أداة البحث الحي المدمجة في Gemini (Google Search Grounding) — تُعطّل مع الصور
          ...(grounded && !vision ? { tools: [{ google_search: {} }] } : {}),
          generationConfig: { temperature: 0.6, topP: 0.9, maxOutputTokens: 1400 },
        },
        vision ? 60_000 : ENGINE_TIMEOUT_MS,
      );
      if ([401, 403, 429].includes(res.status)) return null;
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const reply = (data.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p?.text ?? "")
        .join("")
        .trim();
      if (reply) return reply;
    } catch {
      // فشل صامت والانتقال للنموذج/المحرك التالي
    }
  }
  return null;
}

async function tryOpenAICompatible(
  url: string,
  key: string,
  models: string[],
  history: Msg[],
  systemPrompt: string,
  extraHeaders: Record<string, string> = {},
): Promise<string | null> {
  if (!key) return null;
  const vision = hasImages(history);
  for (const model of models) {
    try {
      const res = await postJson(
        url,
        { Authorization: `Bearer ${key}`, ...extraHeaders },
        {
          model,
          messages: [{ role: "system", content: systemPrompt }, ...toOpenAIMessages(history)],
        },
        vision ? 60_000 : ENGINE_TIMEOUT_MS,
      );
      if ([401, 403, 429].includes(res.status)) return null;
      if (!res.ok) continue;
      const data = (await res.json()) as { choices?: { message?: unknown }[] };
      const reply = extractText(data.choices?.[0]?.message);
      if (reply) return reply;
    } catch {
      // فشل صامت
    }
  }
  return null;
}

const tryOpenRouter = (history: Msg[], systemPrompt: string, _grounded = false) =>
  tryOpenAICompatible(
    "https://openrouter.ai/api/v1/chat/completions",
    keyFor("openrouter"),
    hasImages(history) ? OPENROUTER_VISION_MODELS : OPENROUTER_MODELS,
    history,
    systemPrompt,
    { "HTTP-Referer": "https://salman-ai.lovable.app", "X-Title": "Salman AI" },
  );

const tryGroq = (history: Msg[], systemPrompt: string, _grounded = false) =>
  tryOpenAICompatible(
    "https://api.groq.com/openai/v1/chat/completions",
    keyFor("groq"),
    GROQ_MODELS,
    history,
    systemPrompt,
  );

/** Gateway SDK consumes the native stream without timeouts or automatic replay. */
async function tryGateway(history: Msg[], systemPrompt: string): Promise<string | null> {
  const stream = await streamChatCompletion({
    model: "google/gemini-3-flash-preview",
    messages: [{ role: "system", content: systemPrompt }, ...toOpenAIMessages(history)],
  });
  let text = "";
  for await (const event of stream) {
    for (const choice of event.choices ?? []) text += choice.delta?.content ?? "";
  }
  return text.trim() || null;
}

export async function askSalmanAI(
  messages: unknown[],
  opts: { pastHistory?: string; engine?: string | null; origin?: string; memoryEnabled?: boolean; memories?: string[] } = {},
): Promise<string> {
  const history = normalize(messages);
  // آخر 4 رسائل فقط لتقليل حجم الطلب وزمن الاستجابة
  const safeHistory = history.length
    ? history.slice(-8)
    : [{ role: "user" as const, content: "مرحباً" }];

  const vision = hasImages(safeHistory);

  // بحث حي تلقائي للأسئلة التي تحتاج معلومات محدّثة زمنياً (يُتجاهل مع الصور)
  const lastUser = [...safeHistory].reverse().find((m) => m.role === "user")?.content ?? "";
  let systemPrompt = baseSystemPrompt();
  // مستندات أُرفقت سابقاً في هذه المحادثة: تبقى في ذاكرة المحادثة حتى لو خرجت من آخر الرسائل
  const olderDocs = history
    .slice(0, Math.max(0, history.length - safeHistory.length))
    .filter((m) => m.role === "user" && m.content.includes("[محتوى الملف المرفق"))
    .map((m) => m.content);
  if (olderDocs.length) {
    systemPrompt += `\n\nمستندات أرفقها المستخدم سابقاً في هذه المحادثة (اعتمد عليها عند سؤاله عنها):\n${olderDocs.join("\n\n").slice(-40000)}`;
  }
  let grounded = false;
  if (!vision && needsFreshInfo(lastUser)) {
    const context = await fetchLiveContext(buildSearchQuery(lastUser), opts.origin);
    grounded = true;
    if (context) systemPrompt = `${systemPrompt}\n\n${context}`;
  }
  if (opts.memoryEnabled) {
    const mems = (opts.memories ?? []).map((m) => String(m).trim().slice(0, 300)).filter(Boolean).slice(0, 50);
    const memBlock = mems.length
      ? `User Profile & Saved Memory Context:${mems.map((m) => `\n- ${m}`).join("")}\n\n`
      : "";
    systemPrompt = `${memBlock}${systemPrompt}\n\nوضع الذاكرة مفعّل: إذا ذكر المستخدم في رسالته الأخيرة معلومة شخصية دائمة جديدة أو تفضيلاً أو اهتماماً (اسمه، عمله، لغته المفضلة، اهتماماته...) غير موجودة في القائمة أعلاه، فأضف في آخر ردك سطراً منفصلاً بالصيغة <memory>الحقيقة باختصار</memory> لكل حقيقة. لا تضف الوسم إن لم توجد معلومة جديدة، ولا تذكر هذا الوسم للمستخدم.`;
  }
  if (opts.pastHistory) {
    systemPrompt = `${systemPrompt}\n\nRecent Conversation History & Context:\n${opts.pastHistory}\n(استخدم هذا السياق لتذكّر النقاشات السابقة والإشارة إليها عند الحاجة.)`;
  }
  if (vision) {
    systemPrompt = `${systemPrompt}\n\nالمستخدم أرفق صورة: اقرأ محتواها بدقة، واستخرج أي نص مكتوب فيها كما هو، ثم أجب عن سؤاله بناءً على ما تراه فعلياً في الصورة.`;
  }

  const engines = {
    gemini: tryGemini,
    openrouter: tryOpenRouter,
    groq: tryGroq,
    gateway: tryGateway,
  } as const;

  const order = engineOrder(opts.engine, vision);

  for (const id of order) {
    try {
      const reply = await engines[id](safeHistory, systemPrompt, grounded);
      if (reply) return reply;
    } catch {
      // No replay after a gateway call; it is always the final fallback.
      if (id === "gateway") break;
    }
  }

  throw new EngineError(
    vision
      ? "تعذّر تحليل الصورة حالياً، أعد المحاولة بعد قليل."
      : "تعذر الاتصال بأي من المحركات حالياً، يرجى اختيار نموذج آخر أو المحاولة مرة أخرى بعد قليل.",
  );
}

export class EngineError extends Error {}
