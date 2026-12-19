import { z } from "zod";
import { MODELS, PROVIDERS } from "@/data/models";

const providerIds = PROVIDERS.map((p) => p.id) as [string, ...string[]];
const modelIds = new Set(MODELS.map((m) => m.id));

export const taskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
]);

export const qualityReqSchema = z.enum([
  "frontier",
  "good_enough",
  "cheapest",
]);

export const latencyReqSchema = z.enum([
  "realtime",
  "balanced",
  "batch_ok",
]);

export const workloadInputSchema = z.object({
  id: z.string().trim().min(1).max(120),
  label: z.string().trim().min(1, "Workload name is required").max(120),
  provider: z
    .string()
    .refine((val) => providerIds.includes(val), "Unsupported provider")
    .optional(),
  modelId: z
    .string()
    .trim()
    .min(1)
    .refine((id) => modelIds.has(id), "Unknown modelId in catalog"),
  requestsPerMonth: z.coerce
    .number()
    .finite()
    .min(1, "Must be at least 1 request/month")
    .max(1_000_000_000),
  avgInputTokens: z.coerce
    .number()
    .finite()
    .min(1, "Must be at least 1 input token")
    .max(2_000_000),
  avgOutputTokens: z.coerce
    .number()
    .finite()
    .min(1, "Must be at least 1 output token")
    .max(2_000_000),
  taskType: taskTypeSchema,
  qualityReq: qualityReqSchema,
  latencyReq: latencyReqSchema,
  repeatedPrefixShare: z.coerce.number().finite().min(0).max(95),
  batchableShare: z.coerce.number().finite().min(0).max(100),
  inferredFields: z.array(z.string()).optional(),
});

export const analyzeRequestSchema = z.object({
  workloads: z
    .array(workloadInputSchema)
    .min(1, "At least one workload is required")
    .max(50, "Maximum 50 workloads per analysis"),
});

export const shareReportRequestSchema = z.object({
  recipientEmail: z.string().trim().email().optional(),
  note: z.string().trim().max(500).optional(),
});

export type ValidatedWorkloadInput = z.infer<typeof workloadInputSchema>;
export type AnalyzeRequestPayload = z.infer<typeof analyzeRequestSchema>;
export type ShareReportRequestPayload = z.infer<typeof shareReportRequestSchema>;

export function parseAnalyzePayload(input: unknown) {
  return analyzeRequestSchema.safeParse(input);
}
