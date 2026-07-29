import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const SESSION_DIR = join(homedir(), ".mini-claude", "sessions");

interface SessionMetadata {
  id: string;
  model: string;
  cwd: string;
  startTime: string;
  messageCount: number;
}

interface SessionData {
  metadata: SessionMetadata;
  anthropicMessages?: any[];
  openaiMessages?: any[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isSessionMetadata(value: unknown): value is SessionMetadata {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.model === "string" &&
    typeof value.cwd === "string" &&
    typeof value.startTime === "string" &&
    typeof value.messageCount === "number"
  );
}

function isSessionData(value: unknown): value is SessionData {
  return (
    isRecord(value) &&
    isSessionMetadata(value.metadata) &&
    (value.anthropicMessages === undefined || Array.isArray(value.anthropicMessages)) &&
    (value.openaiMessages === undefined || Array.isArray(value.openaiMessages))
  );
}

export function parseSessionData(jsonText: string): SessionData | null {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return isSessionData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function ensureDir(sessionDir: string = SESSION_DIR) {
  if (!existsSync(sessionDir)) mkdirSync(sessionDir, { recursive: true });
}

export function saveSession(
  id: string,
  data: SessionData,
  sessionDir: string = SESSION_DIR,
): void {
  ensureDir(sessionDir);
  writeFileSync(join(sessionDir, `${id}.json`), JSON.stringify(data, null, 2));
}

export function loadSession(id: string, sessionDir: string = SESSION_DIR): SessionData | null {
  const file = join(sessionDir, `${id}.json`);
  if (!existsSync(file)) return null;
  try {
    return parseSessionData(readFileSync(file, "utf-8"));
  } catch {
    return null;
  }
}

export function listSessions(): SessionMetadata[] {
  ensureDir();
  const files = readdirSync(SESSION_DIR).filter((f) => f.endsWith(".json"));
  return files
    .map((f) => {
      try {
        const data = parseSessionData(readFileSync(join(SESSION_DIR, f), "utf-8"));
        return data?.metadata ?? null;
      } catch {
        return null;
      }
    })
    .filter(
      (metadata): metadata is SessionMetadata =>
        metadata !== null,
    );
}

export function getLatestSessionId(): string | null {
  const sessions = listSessions();
  if (sessions.length === 0) return null;
  sessions.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  return sessions[0].id;
}
