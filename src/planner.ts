import { Tool, ToolInput } from "./langgraph";
import { LLMClient } from "./llm";

export type Plan = {
  toolNames: string[];
  reasoning: string;
};

export interface Planner {
  createPlan(context: ToolInput, tools: Tool[]): Promise<Plan>;
}

export class LangPlanner implements Planner {
  constructor(private llm: LLMClient) {}

  async createPlan(context: ToolInput, tools: Tool[]): Promise<Plan> {
    const available = tools
      .map((tool) => `- ${tool.name}: ${tool.description}`)
      .join("\n");

    const prompt = `You are a planning agent for a B2B prospect enrichment workflow.\n` +
      `The current context is: ${JSON.stringify(context, null, 2)}\n\n` +
      `Available tools:\n${available}\n\n` +
      `Generate a JSON object with the following shape:\n` +
      `{
  "toolNames": [array of tool names to run in order],
  "reasoning": "short reasoning for the plan"
}\n` +
      `Use only the tool names exactly as listed. Do not add any additional fields.`;

    const response = await this.llm.generate(prompt);
    return this.parsePlan(response.text, tools);
  }

  private parsePlan(text: string, tools: Tool[]): Plan {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data.toolNames) && typeof data.reasoning === "string") {
        const validNames = data.toolNames.filter((name: string) =>
          tools.some((tool) => tool.name === name)
        );
        return {
          toolNames: validNames.length ? validNames : tools.map((tool) => tool.name),
          reasoning: data.reasoning
        };
      }
    } catch {
      // fallback below
    }

    return {
      toolNames: tools.map((tool) => tool.name),
      reasoning: "Fallback planner could not parse LLM output, using the default tool sequence."
    };
  }
}
