export interface TranslationResult {
  text: string;
  translated: boolean;
}

export interface TranslationProvider {
  translateToSpanish(text: string): Promise<TranslationResult>;
}
