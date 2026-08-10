import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getMiniClaudeRoot } from "./paths.js";

export type ApiProvider = "anthropic" | "openai";

export interface ProjectSettings {
  provider: ApiProvider;
  apiKey: string;
  baseURL?: string;
  model?: string;
  proxyURL?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(
  value: Record<string, unknown>,
  key: keyof Omit<ProjectSettings, "provider">,
): string | undefined {
  const field = value[key];
  if (field === undefined) return undefined;
  if (typeof field !== "string") {
    throw new Error(`Project setting "${key}" must be a string.`);
  }
  return field.trim() || undefined;
}

export function parseProjectSettings(value: unknown): ProjectSettings {
  if (!isRecord(value)) {
    throw new Error("Project settings must be a JSON object.");
  }

  const provider = value.provider;
  if (provider !== "anthropic" && provider !== "openai") {
    throw new Error('Project setting "provider" must be "anthropic" or "openai".');
  }

  const apiKey = optionalString(value, "apiKey");
  if (!apiKey) {
    throw new Error('Project setting "apiKey" must be a non-empty string.');
  }

  return {
    provider,
    apiKey,
    baseURL: optionalString(value, "baseURL"),
    model: optionalString(value, "model"),
    proxyURL: optionalString(value, "proxyURL"),
  };
}

export function loadProjectSettings(cwd = process.cwd()): ProjectSettings | null {
  const settingsPath = join(getMiniClaudeRoot(cwd), "settings.json");
  if (!existsSync(settingsPath)) return null;

  let value: unknown;
  try {
    value = JSON.parse(readFileSync(settingsPath, "utf-8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot parse ${settingsPath}: ${message}`);
  }

  if (isRecord(value) && value.provider === undefined && value.apiKey === undefined) {
    return null;
  }

  try {
    return parseProjectSettings(value);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid ${settingsPath}: ${message}`);
  }
}

function setOrDeleteEnv(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

export function applyProjectSettings(settings: ProjectSettings): void {
  if (settings.provider === "anthropic") {
    setOrDeleteEnv("ANTHROPIC_API_KEY", settings.apiKey);
    setOrDeleteEnv("ANTHROPIC_BASE_URL", settings.baseURL);
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_BASE_URL;
  } else {
    setOrDeleteEnv("OPENAI_API_KEY", settings.apiKey);
    setOrDeleteEnv("OPENAI_BASE_URL", settings.baseURL);
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_BASE_URL;
  }

  setOrDeleteEnv("MINI_CLAUDE_MODEL", settings.model);
  setOrDeleteEnv("MINI_CLAUDE_PROXY_URL", settings.proxyURL);
}
