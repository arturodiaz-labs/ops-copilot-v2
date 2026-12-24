import { stringify } from "yaml";

export type Meta = { version: string; description: string };
export type Agent = { name: string; description: string; model?: string; tools: string[]; body: string };
export type Command = { name: string; description: string; body: string };
export type File = { path: string; text: string };
export type Provider = {
  root: string;
  args: string;
  tools: Record<string, string>;
  agent(agent: Agent): File;
  command(command: Command): File;
  files(meta: Meta): File[];
};

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export const providers: Record<string, Provider> = {
  gemini: {
    root: "$HOME/.gemini/extensions/ops",
    args: "{{args}}",
    tools: { Bash: "run_shell_command", Read: "read_file", Write: "write_file", Grep: "grep_search", Glob: "glob", Skill: "activate_skill" },
    agent: ({ name, description, model, tools, body }) => ({
      path: `agents/${name}.md`,
      text: `---\n${stringify({ name, description, kind: "local", ...(model ? { model } : {}), tools }, { lineWidth: 0 })}---\n\n${body}\n`,
    }),
    command: ({ name, description, body }) => ({ path: `commands/ops/${name}.toml`, text: `description = ${JSON.stringify(description)}\nprompt = ${JSON.stringify(body)}\n` }),
    files: ({ version, description }) => [
      { path: "gemini-extension.json", text: json({ name: "ops", version, description }) },
      { path: "hooks/hooks.json", text: json({ hooks: { SessionStart: [{ matcher: "startup", hooks: [{ type: "command", command: 'node "${extensionPath}/bin/cli.mjs" session --json', timeout: 10_000 }] }] } }) },
    ],
  },
};
