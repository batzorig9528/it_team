// Installs the dev-team skill, agents and dashboard into the user's Claude config.
// Safe to re-run. Never touches any project repository.
import { cpSync, mkdirSync, readdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const claude = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const home = join(claude, "dev-team");

mkdirSync(join(claude, "agents"), { recursive: true });
mkdirSync(join(claude, "skills", "dev-team"), { recursive: true });
mkdirSync(home, { recursive: true });

for (const f of readdirSync(join(here, "agents")))
  cpSync(join(here, "agents", f), join(claude, "agents", f));

// The skill calls the tracker by absolute path, so point it at this machine's install.
const toolPath = join(home, "tools", "agent-office", "team.mjs").replaceAll("\\", "/");
const skill = readFileSync(join(here, "skills", "dev-team", "SKILL.md"), "utf8")
  .replaceAll("~/.claude/dev-team/tools/agent-office/team.mjs", toolPath);
writeFileSync(join(claude, "skills", "dev-team", "SKILL.md"), skill);

cpSync(join(here, "tools"), join(home, "tools"), { recursive: true });
cpSync(join(here, "package.json"), join(home, "package.json"));
if (!existsSync(join(home, "node_modules", "three"))) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  execFileSync(npm, ["install", "--omit=dev", "--no-audit", "--no-fund"], { cwd: home, stdio: "inherit" });
}
console.log("\nInstalled to " + claude);
console.log("Dashboard: node " + join(home, "tools", "agent-office", "server.mjs") + "  ->  http://127.0.0.1:18050");
console.log("Open a NEW Claude Code session, then run /dev-team <request>.");
