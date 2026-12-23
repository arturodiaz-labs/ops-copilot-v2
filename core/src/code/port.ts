import type { Window } from "../telemetry/port.ts";

export type Version = { build: string; commit: string; branch: string; finished?: string };
export type Commit = { commit: string; author: string; date: string; message: string };

export type Code = {
  repos(project: string): Promise<string[]>;
  version(project: string, image: string): Promise<Version>;
  files(project: string, repo: string, commit?: string): Promise<string[]>;
  read(project: string, repo: string, path: string, commit?: string): Promise<string>;
  search(project: string, repo: string | undefined, text: string): Promise<{ repo: string; path: string }[]>;
  commits(project: string, repo: string, window: Window): Promise<Commit[]>;
  changes(project: string, build: string): Promise<Commit[]>;
};
