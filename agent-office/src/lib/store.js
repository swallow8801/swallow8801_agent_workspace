import { promises as fs } from "fs";
import path from "path";

const root = process.cwd();
const dataDir = path.join(root, "data");
const uploadsDir = path.join(root, "public", "uploads", "agents");

export const agentsPath = path.join(dataDir, "agents.json");
export const conversationsPath = path.join(dataDir, "conversations.json");

export async function ensureStorage() {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(uploadsDir, { recursive: true });
}

export async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }
}

export async function writeJson(filePath, value) {
  await ensureStorage();
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function getAgents() {
  return readJson(agentsPath, []);
}

export async function saveAgents(agents) {
  await writeJson(agentsPath, agents);
}

export async function getConversations() {
  return readJson(conversationsPath, {});
}

export async function saveConversations(conversations) {
  await writeJson(conversationsPath, conversations);
}

export function safeUploadName(agentId, originalName) {
  const ext = path.extname(originalName).toLowerCase() || ".png";
  const safeId = agentId.replace(/[^a-z0-9-_]/gi, "-");
  return `${safeId}-${Date.now()}${ext}`;
}

export function uploadPublicPath(filename) {
  return `/uploads/agents/${filename}`;
}

export function uploadDiskPath(filename) {
  return path.join(uploadsDir, filename);
}
