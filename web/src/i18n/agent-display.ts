import catalog from "./screen-catalog.json";
import type { UITranslate } from "./use-ui-translation";

// These are shipped names, not arbitrary Agent names or prompt content. Match
// both the reserved key and the original value so user edits remain untouched.
//
// The values are the default Agent names seeded by the Go side (db/db.go seeds
// the built-in agents, server/finding_retests.go seeds the retester). Several
// spellings are accepted per key so a slightly different seed wording still
// resolves to the built-in label instead of leaking the raw seed string.
const shippedNames: Record<string, string[]> = {
  goals: ["Goal decomposition", "Goal decomposer"],
  planner: ["Planning", "Planner"],
  mainagent: ["Main", "Main Agent"],
  worker: ["Execution", "Work Agent"],
  auto: ["Auto"],
  asset_mapper: ["Asset mapping", "Asset mapper"],
  pentest: ["Pentest", "Penetration test"],
  retester: ["Finding retest", "Vulnerability retest"],
};

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

export function agentDisplayName(agent: { key: string; name: string }, ui: (key: string) => string): string {
  const aliases = shippedNames[agent.key];
  if (!aliases) return agent.name;
  const name = normalizeName(agent.name);
  return aliases.some((alias) => normalizeName(alias) === name) ? ui(`builtinAgent.${agent.key}.name`) : agent.name;
}

const shippedDescriptions = new Map(
  Object.entries(catalog)
    .filter(([key]) => key.startsWith("builtinAgentDescription."))
    .map(([key, text]) => [text, key]),
);

export function agentDisplayDescription(agent: { key: string; description?: string }, ui: UITranslate): string {
  const text = agent.description ?? "";
  const key = shippedNames[agent.key] ? shippedDescriptions.get(text) : undefined;
  return key ? ui(key) : text;
}
