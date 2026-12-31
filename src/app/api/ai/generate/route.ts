import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isDevEnvironment } from "@/config/const/app.const";
import type { GenerateTextOptions as GeneratePayload } from "@/config/types/ai.types";
import { generateLoremIpsum } from "@/lib/ai/lorem";
import { buildPromptWithContext } from "@/lib/ai/context";

export async function POST(req: NextRequest) {
  try {
    await auth();
    const body: GeneratePayload = await req.json();
    const {
      provider,
      model,
      prompt,
      systemPrompt,
      noteContext,
      documentTitle,
      apiKey = "",
      baseUrl,
    } = body;

    const effectivePrompt = noteContext
      ? buildPromptWithContext({ prompt, noteContext, documentTitle })
      : prompt;

    const effectiveSystemPrompt = systemPrompt?.trim() || undefined;

    if (!effectivePrompt || !effectivePrompt.trim()) {
      return NextResponse.json({ error: "Промпт не может быть пустым" }, { status: 400 });
    }

    if (!model || !model.trim()) {
      return NextResponse.json({ error: "Не выбрана модель" }, { status: 400 });
    }

    if (provider === "mock") {
      if (!isDevEnvironment(req.headers.get("host") ?? req.nextUrl.host)) {
        return NextResponse.json({ error: "Тестовый провайдер недоступен" }, { status: 403 });
      }
      const words = parseInt(prompt.trim(), 10) || 100;
      const withMarkdown = model !== "lorem-plain";
      return NextResponse.json({ text: generateLoremIpsum(words, withMarkdown) });
    }

    const isCustomProvider =
      provider === "custom" ||
      provider.startsWith("custom") ||
      Boolean(baseUrl);

    if (!isCustomProvider && !apiKey.trim()) {
      return NextResponse.json({ error: `Отсутствует API ключ для ${provider}` }, { status: 400 });
    }

    if (
      provider === "openai" ||
      provider === "deepseek" ||
      provider === "qwen" ||
      provider === "openrouter" ||
      provider === "opencode" ||
      provider === "yandex"
    ) {
      const endpoints: Record<string, string> = {
        openai: "https://api.openai.com/v1/chat/completions",
        deepseek: "https://api.deepseek.com/chat/completions",
        qwen: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
        openrouter: "https://openrouter.ai/api/v1/chat/completions",
        opencode: "https://opencode.ai/zen/v1/chat/completions",
        yandex: "https://ai.api.cloud.yandex.net/v1/chat/completions",
      };
      const endpoint = endpoints[provider];

      const authHeader =
        apiKey.startsWith("Bearer ") || apiKey.startsWith("Api-Key ")
          ? apiKey
          : `Bearer ${apiKey}`;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: authHeader,
      };
      if (provider === "openrouter") {
        headers["HTTP-Referer"] = "https://notter.app";
        headers["X-Title"] = "Notter";
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers,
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
        const errMsg =
          errorData?.error?.metadata?.raw ||
          errorData?.error?.message ||
          `Ошибка API ${provider} (${res.status})`;
        return NextResponse.json({ error: errMsg }, { status: res.status });
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content ?? "";
      return NextResponse.json({ text });
    }

    if (provider === "claude") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          ...(effectiveSystemPrompt ? { system: effectiveSystemPrompt } : {}),
          messages: [{ role: "user", content: effectivePrompt }],
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        const errMsg = errorData?.error?.message || `Ошибка API Claude (${res.status})`;
        return NextResponse.json({ error: errMsg }, { status: res.status });
      }

      const data = await res.json();
      const text = data.content?.[0]?.text ?? "";
      return NextResponse.json({ text });
    }

    if (provider === "gemini") {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(effectiveSystemPrompt
            ? {
                systemInstruction: {
                  parts: [{ text: effectiveSystemPrompt }],
                },
              }
            : {}),
          contents: [
            {
              parts: [{ text: effectivePrompt }],
            },
          ],
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        const errMsg = errorData?.error?.message || `Ошибка API Gemini (${res.status})`;
        return NextResponse.json({ error: errMsg }, { status: res.status });
      }

      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      return NextResponse.json({ text });
    }

    if (isCustomProvider) {
      const targetBase = baseUrl?.trim() || "http://localhost:11434/v1";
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
        const errMsg = errorData?.error?.message || `Ошибка Custom API (${res.status})`;
        return NextResponse.json({ error: errMsg }, { status: res.status });
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content ?? "";
      return NextResponse.json({ text });
    }

    return NextResponse.json({ error: "Неизвестный провайдер" }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось сгенерировать текст";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
