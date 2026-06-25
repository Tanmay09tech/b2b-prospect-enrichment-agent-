/**
 * Connector interface for B2B prospect discovery and enrichment
 */

export interface DiscoveryQuery {
  industries?: string[];
  minRevenue?: number;
  location?: string;
  limit?: number;
}

export interface EnrichmentQuery {
  company: string;
  domain?: string;
}

export interface CompanyData {
  name: string;
  domain: string;
  industry: string;
  revenue?: string;
  employeeCount?: string;
  location?: string;
  logoUrl?: string;
}

export interface TechStackData {
  company: string;
  technologies: string[];
  confidenceScore?: number;
}

export interface DiscoveryConnector {
  discover(query: DiscoveryQuery): Promise<CompanyData[]>;
}

export interface FirmographicConnector {
  enrich(query: EnrichmentQuery): Promise<Partial<CompanyData>>;
}

export interface TechnographicConnector {
  getTechStack(query: EnrichmentQuery): Promise<TechStackData>;
}

/**
 * Apollo.io stub — Popular B2B database for company and contact data
 */
export class ApolloDiscoveryConnector implements DiscoveryConnector {
  constructor(private apiKey: string) {}

  async discover(query: DiscoveryQuery): Promise<CompanyData[]> {
    console.debug("[Apollo] Discovering prospects:", query);
    // In production, call: https://api.apollo.io/v1/companies/search
    const body = {
      q_organization_industry: query.industries?.[0],
      organization_num_employees_min: this.revenueToEmployeeRange(query.minRevenue)?.[0],
      organization_num_employees_max: this.revenueToEmployeeRange(query.minRevenue)?.[1],
      page: 1,
      per_page: query.limit ?? 10
    };
    console.debug("[Apollo] Request body:", body);
    // Mock response
    return [
      {
        name: "Sample Corp",
        domain: "samplecorp.com",
        industry: query.industries?.[0] ?? "SaaS",
        revenue: "$50M-$100M",
        employeeCount: "200-500",
        location: query.location ?? "US"
      }
    ];
  }

  private revenueToEmployeeRange(minRevenue?: number): [number, number] | null {
    if (!minRevenue) return null;
    if (minRevenue < 10) return [1, 50];
    if (minRevenue < 50) return [50, 200];
    if (minRevenue < 100) return [200, 500];
    return [500, 10000];
  }
}

/**
 * Hunter.io stub — Email finder and domain search
 */
export class HunterEnrichmentConnector implements FirmographicConnector {
  constructor(private apiKey: string) {}

  async enrich(query: EnrichmentQuery): Promise<Partial<CompanyData>> {
    console.debug("[Hunter] Enriching company:", query.company);
    // In production, call: https://api.hunter.io/v2/domain-search
    // Mock enrichment
    return {
      name: query.company,
      domain: query.domain ?? this.guessDomain(query.company),
      industry: "Technology",
      location: "US"
    };
  }

  private guessDomain(company: string): string {
    return company
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[^a-z0-9]/g, "") + ".com";
  }
}

/**
 * Clearbit stub — Firmographics and company intelligence
 */
export class ClearbitFirmographicConnector implements FirmographicConnector {
  constructor(private apiKey: string) {}

  async enrich(query: EnrichmentQuery): Promise<Partial<CompanyData>> {
    console.debug("[Clearbit] Enriching firmographics:", query.company);
    // In production, call: https://company.clearbit.com/v1/domains/find
    // Mock enrichment with more detailed data
    return {
      name: query.company,
      domain: query.domain ?? this.guessDomain(query.company),
      industry: "B2B SaaS",
      revenue: "$10M-$50M",
      employeeCount: "50-200",
      location: "San Francisco, CA",
      logoUrl: `https://logo.clearbit.com/${query.domain}.com`
    };
  }

  private guessDomain(company: string): string {
    return company.toLowerCase().replace(/\s+/g, "") + ".com";
  }
}

/**
 * Stackshare stub — Technographic data and tech stack insights
 */
export class StackshareTechnographicConnector implements TechnographicConnector {
  constructor(private apiKey: string) {}

  async getTechStack(query: EnrichmentQuery): Promise<TechStackData> {
    console.debug("[Stackshare] Fetching tech stack:", query.company);
    // In production, fetch from: https://stackshare.io/api/companies/[company-id]
    // Mock tech stack
    return {
      company: query.company,
      technologies: ["AWS", "React", "NodeJS", "PostgreSQL", "Docker"],
      confidenceScore: 0.85
    };
  }
}

/**
 * G2 Crowd stub — Product usage and tech stack signals
 */
export class G2TechnographicConnector implements TechnographicConnector {
  constructor(private apiKey: string) {}

  async getTechStack(query: EnrichmentQuery): Promise<TechStackData> {
    console.debug("[G2] Fetching tech stack signals:", query.company);
    // In production, query G2 API or web data
    return {
      company: query.company,
      technologies: ["Salesforce", "HubSpot", "Zendesk", "Slack", "Jira"],
      confidenceScore: 0.72
    };
  }
}

/**
 * Factory to instantiate connectors from environment
 */
export class ConnectorFactory {
  static createDiscoveryConnector(): DiscoveryConnector {
    const apiKey = process.env.APOLLO_API_KEY;
    if (apiKey) {
      return new ApolloDiscoveryConnector(apiKey);
    }
    // Fallback to mock
    return {
      discover: async () => {
        console.info("No discovery connector configured; using mock data");
        return [];
      }
    };
  }

  static createFirmographicConnector(): FirmographicConnector {
    const clearbitKey = process.env.CLEARBIT_API_KEY;
    const hunterKey = process.env.HUNTER_API_KEY;

    if (clearbitKey) {
      return new ClearbitFirmographicConnector(clearbitKey);
    }
    if (hunterKey) {
      return new HunterEnrichmentConnector(hunterKey);
    }
    // Fallback to mock
    return {
      enrich: async (query) => ({ name: query.company })
    };
  }

  static createTechnographicConnector(): TechnographicConnector {
    const stackshareKey = process.env.STACKSHARE_API_KEY;
    const g2Key = process.env.G2_API_KEY;

    if (stackshareKey) {
      return new StackshareTechnographicConnector(stackshareKey);
    }
    if (g2Key) {
      return new G2TechnographicConnector(g2Key);
    }
    // Fallback to mock
    return {
      getTechStack: async (query) => ({
        company: query.company,
        technologies: [],
        confidenceScore: 0
      })
    };
  }
}
