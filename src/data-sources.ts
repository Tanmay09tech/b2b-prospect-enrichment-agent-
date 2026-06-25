import {
  ConnectorFactory,
  DiscoveryConnector,
  FirmographicConnector,
  TechnographicConnector,
  DiscoveryQuery
} from "./connectors";

export interface ProspectSeed {
  id: string;
  name: string;
  company: string;
  title: string;
  industry: string;
  location: string;
  website: string;
}

export interface ProspectProfile extends ProspectSeed {
  revenue: string;
  employeeRange: string;
  technographics: string[];
  enrichmentSource: string;
}

export type FilterCriteria = {
  minRevenue?: number;
  industries?: string[];
  requiredTechnologies?: string[];
  location?: string;
};

export const sampleProspects: ProspectSeed[] = [
  {
    id: "p-001",
    name: "Ada Chen",
    company: "Vertex Cloud",
    title: "VP of Sales",
    industry: "SaaS",
    location: "San Francisco, CA",
    website: "https://vertexcloud.example.com"
  },
  {
    id: "p-002",
    name: "Miguel Alvarez",
    company: "Finvera Analytics",
    title: "Head of Growth",
    industry: "FinTech",
    location: "New York, NY",
    website: "https://finvera.example.com"
  },
  {
    id: "p-003",
    name: "Priya Singh",
    company: "HealthSync Solutions",
    title: "Director of Operations",
    industry: "HealthTech",
    location: "Austin, TX",
    website: "https://healthsync.example.com"
  }
];

const companyProfiles: Record<string, Pick<ProspectProfile, "revenue" | "employeeRange" | "enrichmentSource">> = {
  "Vertex Cloud": {
    revenue: "$45M-$75M",
    employeeRange: "150-300",
    enrichmentSource: "MockFirmographicAPI"
  },
  "Finvera Analytics": {
    revenue: "$25M-$50M",
    employeeRange: "100-250",
    enrichmentSource: "MockFirmographicAPI"
  },
  "HealthSync Solutions": {
    revenue: "$60M-$90M",
    employeeRange: "200-400",
    enrichmentSource: "MockFirmographicAPI"
  }
};

class ProspectDataSourceManager {
  private discoveryConnector: DiscoveryConnector;
  private firmographicConnector: FirmographicConnector;
  private technographicConnector: TechnographicConnector;

  constructor() {
    this.discoveryConnector = ConnectorFactory.createDiscoveryConnector();
    this.firmographicConnector = ConnectorFactory.createFirmographicConnector();
    this.technographicConnector = ConnectorFactory.createTechnographicConnector();
  }

  async fetchProspectsFromConnector(query: DiscoveryQuery): Promise<ProspectSeed[]> {
    const companies = await this.discoveryConnector.discover(query);
    return companies.map((company, index) => ({
      id: `connector-${index}`,
      name: "Unknown",
      company: company.name,
      title: "Unknown",
      industry: company.industry,
      location: company.location ?? "Unknown",
      website: `https://${company.domain}`
    }));
  }

  async fetchCompanyProfile(company: string): Promise<Pick<ProspectProfile, "revenue" | "employeeRange" | "enrichmentSource">> {
    // Try connector first
    const enriched = await this.firmographicConnector.enrich({ company });
    if (enriched.revenue || enriched.employeeCount) {
      return {
        revenue: enriched.revenue ?? "$0",
        employeeRange: enriched.employeeCount ?? "Unknown",
        enrichmentSource: "ConnectorAPI"
      };
    }

    // Fall back to mock data
    return (
      companyProfiles[company] ?? {
        revenue: "$10M-$20M",
        employeeRange: "50-100",
        enrichmentSource: "MockFirmographicAPI"
      }
    );
  }

  async fetchTechnographics(company: string): Promise<string[]> {
    // Try connector first
    const techStack = await this.technographicConnector.getTechStack({ company });
    if (techStack.technologies.length > 0) {
      return techStack.technologies;
    }

    // Fall back to mock data
    const map: Record<string, string[]> = {
      "Vertex Cloud": ["AWS", "Snowflake", "Zendesk"],
      "Finvera Analytics": ["Stripe", "Tableau", "Salesforce"],
      "HealthSync Solutions": ["Datadog", "Twilio", "HubSpot"]
    };
    return map[company] ?? ["Google Cloud", "Looker"];
  }
}

// Singleton instance
const manager = new ProspectDataSourceManager();

export async function fetchProspectsFromConnector(query: DiscoveryQuery): Promise<ProspectSeed[]> {
  try {
    return await manager.fetchProspectsFromConnector(query);
  } catch (error) {
    console.warn("Connector discovery failed, falling back to sample data:", error);
    return sampleProspects;
  }
}

export async function fetchCompanyProfile(company: string): Promise<Pick<ProspectProfile, "revenue" | "employeeRange" | "enrichmentSource">> {
  return new Promise((resolve) => {
    setTimeout(async () => {
      const result = await manager.fetchCompanyProfile(company);
      resolve(result);
    }, 120);
  });
}

export async function fetchTechnographics(company: string): Promise<string[]> {
  return new Promise((resolve) => {
    setTimeout(async () => {
      const result = await manager.fetchTechnographics(company);
      resolve(result);
    }, 120);
  });
}

export function applyFilters(prospects: ProspectProfile[], criteria: FilterCriteria): ProspectProfile[] {
  return prospects.filter((prospect) => {
    if (criteria.minRevenue) {
      const numeric = Number(prospect.revenue.replace(/[^0-9]/g, "")) || 0;
      if (numeric < criteria.minRevenue) {
        return false;
      }
    }
    if (criteria.industries && criteria.industries.length) {
      if (!criteria.industries.includes(prospect.industry)) {
        return false;
      }
    }
    if (criteria.requiredTechnologies && criteria.requiredTechnologies.length) {
      const matchesTech = criteria.requiredTechnologies.every((tech) => prospect.technographics.includes(tech));
      if (!matchesTech) {
        return false;
      }
    }
    if (criteria.location) {
      return prospect.location.toLowerCase().includes(criteria.location.toLowerCase());
    }
    return true;
  });
}
