import { stringify } from "yaml";
import { economicAgents, agentContracts, environments } from "../src/agents.ts";

export type Meta = { version: string; description: string };
export type Agent = { name: string; description: string; tools: string[]; body: string };
export type Command = { name: string; description: string; hint: string; body: string };
export type File = { path: string; text: string };
export type Provider = {
  home: string;
  owns: string[];
  copies: string[];
  tools: Record<string, string>;
  text(text: string): string;
  agent(agent: Agent): File;
  command(command: Command): File[];
  skill(file: File): File;
  files(meta: Meta): File[];
};

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const front = (fields: object) => `---\n${stringify(fields, { lineWidth: 0 })}---\n\n`;
const model = (provider: string, agent: string) => {
  const { economico } = environments[provider];
  return economico && economicAgents.includes(agent) ? { model: economico } : {};
};

const agentNames = new RegExp(`\`(${[...Object.keys(agentContracts), "incident-diagrammer"].join("|")})\``, "g");
const permission = 'Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.';
const guide = (text: string, hint = "") =>
  [
    "- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.",
    `- ${permission}`,
    ...(text.includes("<argumentos>") ? [`- \`<argumentos>\` es lo que la persona escribió junto al nombre de esta skill, en este orden: \`${hint}\`.`] : []),
    ...(/`ops-[a-z-]+`/.test(text) ? ["- Esta skill te pide lanzar agentes: usa `spawn_agent` con su nombre en `agent_type`, sin copiarle la conversación. Si `cli context` trae `agents`, no los lances: haz tú su trabajo, uno después de otro."] : []),
  ].join("\n");

export const providers: Record<string, Provider> = {
  codex: {
    home: "plugins/ops",
    owns: ["codex", ".codex-plugin"],
    copies: [],
    tools: { Bash: "exec_command", Read: "exec_command", Write: "apply_patch", Grep: "exec_command", Glob: "exec_command", Skill: "skills" },
    text: (text) =>
      text
        .replace(/^Si `\$\{CLAUDE_PLUGIN_ROOT\}` aparece sin resolver.*\n\n/m, "")
        .replaceAll("${CLAUDE_PLUGIN_ROOT}/agents/<agente>.md", "<raíz>/codex/agents/<agente>.toml")
        .replaceAll("${CLAUDE_PLUGIN_ROOT}", "<raíz>")
        .replaceAll("$ARGUMENTS", "<argumentos>")
        .replaceAll("/ops:", () => "$ops:")
        .replaceAll("claude plugin marketplace add", "codex plugin marketplace add")
        .replaceAll("claude plugin install", "codex plugin add")
        .replace(agentNames, "`ops-$1`"),
    agent: ({ name, description, body }) => ({
      path: `codex/agents/ops-${name}.toml`,
      text: `name = ${JSON.stringify(`ops-${name}`)}\ndescription = ${JSON.stringify(description)}\n${Object.entries(model("codex", name)).map(([key, value]) => `${key} = ${JSON.stringify(value)}\n`).join("")}developer_instructions = '''\n${body}\n${body.includes("cli.mjs") ? `\n${permission}\n` : ""}'''\n`,
    }),
    command: ({ name, description, hint, body }) => [
      { path: `codex/skills/${name}/SKILL.md`, text: `${front({ name, description })}${guide(body, hint)}\n\n${name === "setup" ? body.replace(/^12\. /m, "12. **Codex:** ejecuta `cli agents`, que instala los agentes. Después pide a la persona que abra `/hooks` y apruebe los de `ops`; no los apruebes tú. Sin eso no se bloquea la lectura del token ni un modelo no permitido. Compruébalo con `cli hook check`: si lo bloquea, están activos. Al final, pídele abrir una sesión nueva.\n13. ") : body}\n` },
      { path: `codex/skills/${name}/agents/openai.yaml`, text: stringify({ policy: { allow_implicit_invocation: false } }) },
    ],
    skill: ({ path, text }) => ({ path: `codex/${path}`, text: path.endsWith("SKILL.md") ? text.replace(/^---\n[\s\S]*?\n---\n\n/, (head) => `${head}${guide(text)}\n\n`) : text }),
    files: ({ version, description }) => {
      const hook = (args: string, timeout: number, matcher?: string) => [{ matcher, hooks: [{ type: "command", command: `node "\${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" ${args}`, timeout }] }];
      return [
        { path: ".codex-plugin/plugin.json", text: json({ name: "ops", version, description, skills: "./codex/skills/", hooks: "./codex/hooks/hooks.json" }) },
        { path: "codex/hooks/hooks.json", text: json({ hooks: { SessionStart: hook("session --json", 10, "startup|resume"), PreToolUse: hook("hook command", 10, "Bash"), SubagentStop: hook("hook agent", 10, "^ops-"), PostModelRequest: hook("hook request", 10), Stop: hook("hook stop", 20) } }) },
      ];
    },
  },
  gemini: {
    home: "dist/gemini",
    owns: ["."],
    copies: ["bin", "skills"],
    tools: { Bash: "run_shell_command", Read: "read_file", Write: "write_file", Grep: "grep_search", Glob: "glob", Skill: "activate_skill" },
    text: (text) => text.replaceAll("${CLAUDE_PLUGIN_ROOT}", () => "$HOME/.gemini/extensions/ops").replaceAll("$ARGUMENTS", "{{args}}"),
    agent: ({ name, description, tools, body }) => ({ path: `agents/${name}.md`, text: `${front({ name, description, kind: "local", ...model("gemini", name), tools })}${body}\n` }),
    command: ({ name, description, body }) => [{ path: `commands/ops/${name}.toml`, text: `description = ${JSON.stringify(description)}\nprompt = ${JSON.stringify(body)}\n` }],
    skill: (file) => file,
    files: ({ version, description }) => [
      { path: "gemini-extension.json", text: json({ name: "ops", version, description }) },
      { path: "hooks/hooks.json", text: json({ hooks: { SessionStart: [{ matcher: "startup", hooks: [{ type: "command", command: 'node "${extensionPath}/bin/cli.mjs" session --json', timeout: 10_000 }] }] } }) },
    ],
  },
};
