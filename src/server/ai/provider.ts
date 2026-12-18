import "server-only";
import { GoogleGenAI } from "@google/genai";

/**
 * AI 제공자 추상화. 기본은 Google Gemini 무료 등급(GEMINI_API_KEY).
 * 다른 모델로 바꾸려면 이 파일에 provider 하나만 추가하면 된다.
 */
export type JsonRequest = {
  system?: string;
  prompt: string;
  /** JSON Schema (draft 2020-12 subset) */
  schema: Record<string, unknown>;
  temperature?: number;
  /** 무거운 작업(문제 생성)은 true → 더 좋은 모델 사용 가능 */
  heavy?: boolean;
};

export interface AiProvider {
  name: string;
  json<T>(req: JsonRequest): Promise<T>;
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI 키가 설정되지 않았어요. 관리자에게 GEMINI_API_KEY 설정을 요청하세요.");
  }
}

class GeminiProvider implements AiProvider {
  name = "gemini";
  private client: GoogleGenAI;
  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }
  async json<T>(req: JsonRequest): Promise<T> {
    const model = (req.heavy ? process.env.GEMINI_MODEL_HEAVY : undefined) || process.env.GEMINI_MODEL || "gemini-2.5-flash";
    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await this.client.models.generateContent({
          model,
          contents: req.prompt,
          config: {
            systemInstruction: req.system,
            temperature: req.temperature ?? 0.7,
            responseMimeType: "application/json",
            responseJsonSchema: req.schema,
          },
        });
        const text = res.text ?? "";
        return JSON.parse(text) as T;
      } catch (e) {
        lastErr = e;
        const msg = String((e as Error)?.message ?? e);
        // 무료 등급 분당 한도(429) → 잠깐 기다렸다 재시도
        if (/429|RESOURCE_EXHAUSTED|503|UNAVAILABLE/.test(msg)) {
          await new Promise((r) => setTimeout(r, 2000 * (attempt + 1) ** 2));
          continue;
        }
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
    throw lastErr;
  }
}

let cached: AiProvider | null | undefined;
export function getAi(): AiProvider | null {
  if (cached !== undefined) return cached;
  const key = process.env.GEMINI_API_KEY;
  cached = key ? new GeminiProvider(key) : null;
  return cached;
}

export function requireAi(): AiProvider {
  const ai = getAi();
  if (!ai) throw new AiNotConfiguredError();
  return ai;
}

export function aiAvailable() {
  return !!process.env.GEMINI_API_KEY;
}
