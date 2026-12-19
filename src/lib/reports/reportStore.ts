import fs from "node:fs/promises";
import path from "node:path";
import type { PortfolioAnalysis } from "@/lib/calculations/costEngine";

export interface ReportShareEntry {
  id: string;
  createdAt: string;
  recipientEmail?: string;
  note?: string;
}

export interface StoredReport {
  id: string;
  createdAt: string;
  updatedAt: string;
  portfolio: PortfolioAnalysis;
  shares: ReportShareEntry[];
}

type ReportMap = Record<string, StoredReport>;

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "reports.json");

const globalForReports = globalThis as typeof globalThis & {
  __tokenpilotReports?: ReportMap;
};

const memoryStore: ReportMap = globalForReports.__tokenpilotReports ?? {};
globalForReports.__tokenpilotReports = memoryStore;

async function readStoreMap(): Promise<ReportMap> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as ReportMap;
    Object.assign(memoryStore, parsed);
    return { ...memoryStore };
  } catch {
    return { ...memoryStore };
  }
}

async function writeStoreMap(nextMap: ReportMap): Promise<void> {
  Object.assign(memoryStore, nextMap);
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_FILE, JSON.stringify(nextMap, null, 2), "utf8");
  } catch {
    // Read-only serverless fallback: memoryStore remains populated for current instance
  }
}

export async function getReport(id: string): Promise<StoredReport | null> {
  const map = await readStoreMap();
  return map[id] ?? null;
}

export async function upsertReport(
  id: string,
  portfolio: PortfolioAnalysis
): Promise<StoredReport> {
  const map = await readStoreMap();
  const now = new Date().toISOString();
  const existing = map[id];

  const record: StoredReport = existing
    ? { ...existing, updatedAt: now, portfolio }
    : { id, createdAt: now, updatedAt: now, portfolio, shares: [] };

  map[id] = record;
  await writeStoreMap(map);
  return record;
}

export async function recordReportShare(
  id: string,
  meta: { recipientEmail?: string; note?: string }
): Promise<{ shareId: string; shareCount: number } | null> {
  const map = await readStoreMap();
  const existing = map[id];
  if (!existing) return null;

  const shareId = `shr_${Date.now().toString(36)}`;
  const updated: StoredReport = {
    ...existing,
    updatedAt: new Date().toISOString(),
    shares: [
      ...existing.shares,
      {
        id: shareId,
        createdAt: new Date().toISOString(),
        recipientEmail: meta.recipientEmail,
        note: meta.note,
      },
    ],
  };

  map[id] = updated;
  await writeStoreMap(map);
  return { shareId, shareCount: updated.shares.length };
}