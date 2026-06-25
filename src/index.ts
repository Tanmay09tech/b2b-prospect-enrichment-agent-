import dotenv from "dotenv";
import { ProspectEnrichmentAgent } from "./agent";

dotenv.config();

async function main() {
  const agent = new ProspectEnrichmentAgent({
    targetIndustries: (process.env.TARGET_INDUSTRIES ?? "SaaS,FinTech").split(",").map((value) => value.trim()),
    requiredTechnologies: (process.env.REQUIRED_TECHNOLOGIES ?? "Salesforce").split(",").map((value) => value.trim()),
    minRevenue: Number(process.env.MIN_REVENUE ?? 20),
    preferredLocation: process.env.PREFERRED_LOCATION ?? "New York"
  });

  const result = await agent.run();

  console.log("Plan:", result.plan ?? "Default linear pipeline");
  console.log("Summary:", result.summary);
  console.log("Filtered prospects:", JSON.stringify(result.prospects, null, 2));
}

main().catch((error) => {
  console.error("Agent run failed:", error);
  process.exit(1);
});
