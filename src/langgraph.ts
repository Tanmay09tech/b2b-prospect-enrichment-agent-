import { Planner, Plan } from "./planner";

export type ToolInput = Record<string, unknown>;
export type ToolOutput = Record<string, unknown>;

export interface Tool {
  name: string;
  description: string;
  run(input: ToolInput): Promise<ToolOutput>;
}

export class LangGraphAgent {
  constructor(private tools: Tool[], private planner?: Planner, private logger: Console = console) {}

  async execute(initialInput: ToolInput = {}): Promise<ToolInput> {
    let context: ToolInput = { ...initialInput };

    const plan: Plan = this.planner
      ? await this.planner.createPlan(context, this.tools)
      : {
          toolNames: this.tools.map((tool) => tool.name),
          reasoning: "Default sequential execution plan."
        };

    context = { ...context, plan };

    for (const toolName of plan.toolNames) {
      const tool = this.tools.find((item) => item.name === toolName);
      if (!tool) {
        this.logger.warn?.(`Tool not available: ${toolName}`);
        continue;
      }

      this.logger.debug?.(`Running tool: ${tool.name}`);
      const output = await tool.run({ ...context });
      context = { ...context, ...output };
    }

    return context;
  }
}
