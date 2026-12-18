import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "ARTEX-InsBhrs",
  version: packageJson.version,
  copyright: `© ${currentYear}, ARTEX-InsBhrs.`,
  meta: {
    title: "ARTEX-InsBhrs — Autonomous Pentesting Console",
    description: "An LLM-powered autonomous penetration testing console",
  },
};
