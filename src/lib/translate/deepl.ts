import type { TranslationProvider, TranslationResult } from "./types";

class DeepLTranslationProvider implements TranslationProvider {
  async translateToSpanish(text: string): Promise<TranslationResult> {
    if (typeof window !== "undefined") {
      throw new Error("TranslationProvider can only run on the server.");
    }

    const clean = text.trim();
    if (!clean) {
      return { text: "", translated: false };
    }

    const apiKey = process.env.DEEPL_API_KEY?.trim();
    if (!apiKey) {
      return { text: clean, translated: false };
    }

    const endpoint = apiKey.endsWith(":fx")
      ? "https://api-free.deepl.com/v2/translate"
      : "https://api.deepl.com/v2/translate";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `DeepL-Auth-Key ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: [clean],
          target_lang: "ES",
        }),
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      });

      if (!response.ok) {
        return { text: clean, translated: false };
      }

      const data = (await response.json()) as {
        translations?: Array<{ text?: string }>;
      };
      const translatedText = data.translations?.[0]?.text?.trim();
      if (!translatedText) {
        return { text: clean, translated: false };
      }

      return { text: translatedText, translated: true };
    } catch {
      return { text: clean, translated: false };
    }
  }
}

export const translationProvider: TranslationProvider =
  new DeepLTranslationProvider();
