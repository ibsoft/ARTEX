# ARTEX-InsBhrs — English README

ARTEX-InsBhrs is documented in **English** (with a Greek translation in
[README_EL.md](README_EL.md)). The **web console itself** is English by default
and ships with **Greek as the second interface language** — switch it with the
language selector in the top bar, on the sign-in screen, or under
*System → Settings → Search & interface*.

**→ [README.md](README.md)** — the complete build, installation, configuration
and operations guide.

| What you are looking for | Where it is |
| --- | --- |
| Requirements and quick start | [README.md § 1–2](README.md#1-requirements) |
| The five installation options (install script, Docker Compose, prebuilt binaries, source build, local deployment) | [README.md § 3](README.md#3-installation) |
| `build.sh`, cross-platform archives, the frontend build | [README.md § 4](README.md#4-building) |
| `config.json`, the environment variables, the CLI flags | [README.md § 5](README.md#5-configuration) |
| Upgrading, rollback snapshots | [README.md § 6](README.md#6-upgrading) |
| Backup and restore | [README.md § 7](README.md#7-backup--restore) |
| systemd and Docker service units | [README.md § 8](README.md#8-running-as-a-service) |
| Reverse proxy / HTTPS | [README.md § 9](README.md#9-reverse-proxy-https) |
| HTTP Basic Auth | [README.md § 10](README.md#10-http-basic-auth) |
| The MCP endpoint for external agents | [README.md § 11](README.md#11-mcp-server) |
| Local development and the test suites | [README.md § 12](README.md#12-development) |
| Troubleshooting | [README.md § 13](README.md#13-troubleshooting) |
| License and disclaimer | [README.md § 15](README.md#15-license--disclaimer) |

The project-specific documents that used to live here are kept separately:

- [HTTP_USER_AGENT.md](HTTP_USER_AGENT.md) — the HTTP request identity audit
- [web/src/i18n/README.md](web/src/i18n/README.md) — how the localisation layer
  is wired up
- [sidequestion/README.md](sidequestion/README.md) — the side-question feature
- [skills/](skills/) — the bundled skills, one directory per skill

---

This project is a fork of [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX)
and keeps the original commit history and the upstream copyright attribution.
It is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**;
see [LICENSE](LICENSE) for the full terms, and
[README.md § 15](README.md#15-license--disclaimer) for the usage restrictions
and the disclaimer.
