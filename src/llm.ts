import OpenAI from "openai";

export interface LLMResponse {
  text: string;
  raw?: unknown;
}

export interface LLMClient {
  generate(prompt: string): Promise<LLMResponse>;
}

export class OpenAIClient implements LLMClient {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async generate(prompt: string): Promise<LLMResponse> {
    const response = await this.client.responses.create({
      model: "gpt-4.1-mini",
      input: prompt,
      max_output_tokens: 300,
      temperature: 0.4
    });

    const text = Array.isArray(response.output)
      ? response.output.map((item) => (item as any).content ?? "").join(" ")
      : String((response.output as any)?.[0]?.content ?? "");

    return {
      text: text.trim(),
      raw: response
    };
  }
}

export class MockLLMClient implements LLMClient {
  async generate(prompt: string): Promise<LLMResponse> {
    return {
      text: JSON.stringify({
        toolNames: [
          "discover-prospects",
          "enrich-firmographics",
          "enrich-technographics",
          "filter-prospects",
          "summarize-prospects"
        ],
        reasoning: "Fallback planner selected the default linear prospect enrichment and filtering pipeline."
      })
    };
  }
}
