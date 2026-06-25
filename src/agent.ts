import { LangGraphAgent, Tool } from "./langgraph";
import { LangPlanner } from "./planner";
import { OpenAIClient, MockLLMClient } from "./llm";
import {
  ProspectProfile,
  ProspectSeed,
  sampleProspects,
  fetchCompanyProfile,
  fetchTechnographics,
  fetchProspectsFromConnector,
  applyFilters,
  FilterCriteria
} from "./data-sources";
import { DiscoveryQuery } from "./connectors";

export interface AgentConfig {
  targetIndustries: string[];
  requiredTechnologies: string[];
  minRevenue?: number;
  preferredLocation?: string;
}

export interface AgentResult {
  prospects: ProspectProfile[];
  summary: string;
  plan?: string;
}

export class ProspectEnrichmentAgent {
  private graph: LangGraphAgent;

  constructor(private config: AgentConfig) {
    this.graph = new LangGraphAgent(this.createTools(), this.createPlanner(), console);
  }

  async run(): Promise<AgentResult> {
    const context = await this.graph.execute({ config: this.config });
    const prospects = (context.filteredProspects as ProspectProfile[]) ?? [];
    const summary = String(context.summary ?? "No summary was generated.");
    const plan = String((context.plan as any)?.reasoning ?? "No plan details available.");

    return { prospects, summary, plan };
  }

  private createPlanner() {
    const apiKey = process.env.OPENAI_API_KEY;
    const llmClient = apiKey ? new OpenAIClient(apiKey) : new MockLLMClient();
    return new LangPlanner(llmClient);
  }

  private createTools(): Tool[] {
    return [
      this.createDiscoveryTool(),
      this.createFirmographicTool(),
      this.createTechnographicTool(),
      this.createFilteringTool(),
      this.createSummaryTool()
    ];
  }

  private createDiscoveryTool(): Tool {
    return {
      name: "discover-prospects",
      description: "Find candidate prospects for enrichment using connectors or mock data.",
      run: async (input) => {
        const config = input.config as AgentConfig;
        const useConnector = process.env.USE_CONNECTORS === "true";

        if (useConnector) {
          const query: DiscoveryQuery = {
            industries: config.targetIndustries,
            minRevenue: config.minRevenue,
            location: config.preferredLocation,
            limit: 50
          };
          const discovered = await fetchProspectsFromConnector(query);
          return { discoveredProspects: discovered };
        }

        return { discoveredProspects: sampleProspects as ProspectSeed[] };
      }
    };
  }

  private createFirmographicTool(): Tool {
    return {
      name: "enrich-firmographics",
      description: "Enrich discovered prospects with firmographic metadata.",
      run: async (input) => {
        const prospects = (input.discoveredProspects as ProspectSeed[]) || [];
        const enriched = await Promise.all(
          prospects.map(async (prospect) => {
            const profile = await fetchCompanyProfile(prospect.company);
            return {
              ...prospect,
              revenue: profile.revenue ?? "$0",
              employeeRange: profile.employeeRange ?? "Unknown",
              enrichmentSource: profile.enrichmentSource ?? "Unknown",
              technographics: []
            } as ProspectProfile;
          })
        );
        return { firmographicProspects: enriched };
      }
    };
  }

  private createTechnographicTool(): Tool {
    return {
      name: "enrich-technographics",
      description: "Attach technographic signals to enriched prospects.",
      run: async (input) => {
        const prospects = (input.firmographicProspects as ProspectProfile[]) || [];
        const updated = await Promise.all(
          prospects.map(async (prospect) => ({
            ...prospect,
            technographics: await fetchTechnographics(prospect.company)
          }))
        );
        return { enrichedProspects: updated };
      }
    };
  }

  private createFilteringTool(): Tool {
    return {
      name: "filter-prospects",
      description: "Filter enriched prospects against target criteria.",
      run: async (input) => {
        const prospects = (input.enrichedProspects as ProspectProfile[]) || [];
        const criteria: FilterCriteria = {
          minRevenue: this.config.minRevenue,
          industries: this.config.targetIndustries,
          requiredTechnologies: this.config.requiredTechnologies,
          location: this.config.preferredLocation
        };
        return { filteredProspects: applyFilters(prospects, criteria) };
      }
    };
  }

  private createSummaryTool(): Tool {
    return {
      name: "summarize-prospects",
      description: "Create a brief summary of the filtered prospects.",
      run: async (input) => {
        const prospects = (input.filteredProspects as ProspectProfile[]) || [];
        return {
          summary: this.formatSummary(prospects)
        };
      }
    };
  }

  private formatSummary(prospects: ProspectProfile[]): string {
    if (prospects.length === 0) {
      return "No prospects matched the current filter criteria.";
    }

    return `Found ${prospects.length} qualified prospect(s): ${prospects
      .map((prospect) => `${prospect.name} at ${prospect.company}`)
      .join(", ")}.`;
  }
}
