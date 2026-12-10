import type { ErrorCode } from "./i18n";

/**
 * One place that talks to Google's Gemini API (free tier), shared by recipe
 * upload and recipe translation. Falls back across models when one is retired,
 * over its free quota or overloaded.
 */

export const isAiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

/** `code` picks the message shown to the reader, in their language. */
export class GeminiError extends Error {
  constructor(
    public code: ErrorCode,
    public status = 422,
  ) {
    super(code);
  }
}

/** `-latest` aliases follow Google's newest free Flash models, so this does not go stale. */
function models(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const defaults = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"];
  return configured ? [configured, ...defaults.filter((m) => m !== configured)] : defaults;
}

export type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };

export async function callGemini(
  parts: GeminiPart[],
  { instructions, schema }: { instructions: string; schema: object },
): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("aiNotConfigured", 503);

  let lastStatus = 0;
  for (const model of models()) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            responseSchema: schema,
          },
        }),
      },
    );

    if (res.ok) {
      const data = await res.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!text) throw new GeminiError("aiUnreadable");
      try {
        return JSON.parse(text);
      } catch {
        throw new GeminiError("aiGarbled", 502);
      }
    }

    lastStatus = res.status;
    const detail = await res.text().catch(() => "");
    console.error(`[gemini] ${model} returned ${res.status}: ${detail.slice(0, 500)}`);

    // Bad key or bad request: another model will not help.
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      if (/API key|API_KEY|PERMISSION_DENIED/i.test(detail)) {
        throw new GeminiError("aiKeyRejected", 503);
      }
      throw new GeminiError("aiRejected");
    }
    // 404 (model retired), 429 (free quota), 5xx (overloaded): try the next model.
  }

  if (lastStatus === 429) {
    throw new GeminiError("aiQuota", 429);
  }
  throw new GeminiError("aiBusy", 503);
}
