import networkQuery from "./schemas/network-query.json" with { type: "json" };
import org from "./schemas/org.json" with { type: "json" };
import team from "./schemas/team.json" with { type: "json" };
import dynatrace from "./schemas/dynatrace.json" with { type: "json" };
import azureDevops from "./schemas/azure-devops.json" with { type: "json" };
import cloudflare from "./schemas/cloudflare.json" with { type: "json" };
import diagnosis from "./schemas/diagnosis.json" with { type: "json" };
import caseFile from "./schemas/case.json" with { type: "json" };
import postmortem from "./schemas/postmortem.json" with { type: "json" };
import prices from "./schemas/prices.json" with { type: "json" };

export type Schema = {
  $ref?: string;
  type?: string | string[];
  const?: unknown;
  enum?: string[];
  default?: unknown;
  description?: string;
  required?: string[];
  properties?: Record<string, Schema>;
  additionalProperties?: boolean | Schema;
  items?: Schema;
  $defs?: Record<string, Schema>;
  "x-recommended"?: boolean;
  "x-required-for"?: string[];
  "x-module"?: string;
  "x-key"?: string;
  "x-sections"?: { required: string[]; all: string[] };
};

export const orgSchema = org as Schema;
export const teamSchema = team as Schema;
export const diagnosisSchema = diagnosis as Schema;
export const caseSchema = caseFile as Schema;
export const postmortemSchema = postmortem as Schema;
export const pricesSchema = prices as Schema;
export const networkQuerySchema = networkQuery as Schema;
export const moduleSchemas: Record<string, Record<string, Schema>> = {
  telemetry: { dynatrace: dynatrace as Schema },
  code: { "azure-devops": azureDevops as Schema },
  network: { cloudflare: cloudflare as Schema },
};

export function deref(schema: Schema): Schema {
  if (!schema.$ref) return schema;
  const { $ref, ...own } = schema;
  return { ...orgSchema.$defs![$ref.split("/").pop()!], ...own };
}
