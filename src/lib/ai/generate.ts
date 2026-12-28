import { GenerateTextOptions } from "@/config/types/ai.types";
import { isDevEnvironment } from "@/config/const/app.const";
import { generateLoremIpsum } from "./lorem";
import { buildPromptWithContext } from "./context";

export type { GenerateTextOptions };

export async function generateAiText(options: GenerateTextOptions): Promise<string> {
  const {
    provider,
    model,
    prompt,
    systemPrompt,
    noteContext,
    documentTitle,
    apiKey = "",
    baseUrl,
    signal,
  } = options;

  if (provider === "mock") {
    if (!isDevEnvironment()) {
      throw new Error("Тестовый провайдер недоступен");
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (signal?.aborted) {
      const err = new Error("Aborted");
      err.name = "AbortError";
      throw err;
    }
    let words = parseInt(prompt.trim(), 10);
    if (!words || isNaN(words)) {
      const lower = prompt.toLowerCase();
      if (lower.includes("короче") || lower.includes("кратк")) {
        words = 40;
      } else if (lower.includes("подробн") || lower.includes("длинн") || lower.includes("больше")) {
        words = 200;
      } else {
        words = 85;
      }
    }
    const withMarkdown = model !== "lorem-plain";
    return generateLoremIpsum(words, withMarkdown);
  }

  const effectivePrompt = noteContext
    ? buildPromptWithContext({ prompt, noteContext, documentTitle })
    : prompt;

  const effectiveSystemPrompt = systemPrompt?.trim() || undefined;

  const isLocalCustom =
    (provider === "custom" || provider.startsWith("custom") || Boolean(baseUrl)) &&
    baseUrl &&
    (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1"));

  if (isLocalCustom) {
    const targetBase = baseUrl.trim() || "http://localhost:11434/v1";
    const endpoint = `${targetBase.replace(/\/+$/, "")}/chat/completions`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey.trim()) {
      headers["Authorization"] = `Bearer ${apiKey.trim()}`;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        model,
        messages: [
          ...(effectiveSystemPrompt ? [{ role: "system", content: effectiveSystemPrompt }] : []),
          { role: "user", content: effectivePrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => null);
      throw new Error(errorData?.error?.message || `Ошибка локального агента (${res.status})`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
  }

  const res = await fetch("/api/ai/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal,
    body: JSON.stringify({
      provider,
      model,
      prompt: effectivePrompt,
      systemPrompt: effectiveSystemPrompt,
      apiKey,
      baseUrl,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data?.error || `Ошибка генерации (${res.status})`);
  }

  return data.text ?? "";
}
