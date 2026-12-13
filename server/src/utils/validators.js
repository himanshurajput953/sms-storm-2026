import { z } from 'zod';

/**
 * Strip control characters and trim untrusted text cleanly.
 */
export function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

/**
 * Mask any non-555-01xx phone inputs so zero real personal phone numbers (PII)
 * are stored raw in the database. Reserved fictional 555-01xx demo numbers remain legible.
 */
export function maskDemoPhone(rawPhone) {
  const cleaned = sanitizeText(rawPhone);
  const digits = cleaned.replace(/\D/g, '');

  // Check for standard fictional 555-01xx range (US/NANP reserved fictional range)
  const isFictional555 =
    /^1?55501\d{2}$/.test(digits) || /^55501\d{2}$/.test(digits);

  if (isFictional555) {
    const tail = digits.slice(-4);
    return `+1 (555) 010-${tail.slice(-2).padStart(2, '0')}`.replace(
      `010-${tail.slice(-2).padStart(2, '0')}`,
      `01${tail.slice(-2)}`
    );
  }

  if (cleaned.toUpperCase().startsWith('DEMO-')) {
    return `${cleaned.slice(0, 24)} [VIRTUAL]`;
  }

  const last4 = digits.slice(-4) || '0000';
  return `+XX (•••) •••-${last4} [VIRTUAL-SINK]`;
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().email('Valid email address required').max(120).toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address required').max(120).toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const createSimulationSchema = z.object({
  targetPhone: z
    .string()
    .trim()
    .min(5, 'Demo phone number or node ID must be at least 5 characters')
    .max(32)
    .regex(/^[A-Za-z0-9+\s()\-._]+$/, 'Target demo identifier contains invalid characters'),
  senderName: z
    .string()
    .trim()
    .min(2, 'Sender name must be 2–20 characters')
    .max(20)
    .regex(/^[A-Za-z0-9\-_.\s]+$/, 'Sender name may only contain letters, numbers, spaces, -, _, .'),
  messageTemplate: z.string().trim().min(1, 'Message content is required').max(320),
  quantity: z.coerce.number().int().min(1).max(5000),
  speedMsgPerSec: z.coerce.number().int().min(1).max(500),
  randomize: z.boolean().optional().default(false),
  category: z
    .enum(['custom', 'welcome', 'shopping', 'banking', 'delivery', 'education', 'otp'])
    .optional()
    .default('custom'),
});

export const batchMessagesSchema = z.object({
  messages: z
    .array(
      z.object({
        sequenceNo: z.number().int().min(1),
        senderName: z.string().trim().min(1).max(24),
        body: z.string().trim().min(1).max(400),
        category: z.string().trim().max(24).optional().default('custom'),
        deliveryStatus: z.string().trim().max(24).optional().default('SIM_DELIVERED'),
        simLatencyMs: z.number().int().min(0).max(500).optional().default(1),
        createdAt: z.string().optional(),
      })
    )
    .min(1)
    .max(600),
  elapsedMs: z.number().int().min(0).max(86_400_000).optional(),
  status: z.enum(['running', 'paused', 'stopped', 'completed']).optional(),
});

export const simulationStateSchema = z.object({
  status: z.enum(['running', 'paused', 'stopped', 'completed']),
  elapsedMs: z.number().int().min(0).max(86_400_000).optional(),
});

export const createTemplateSchema = z.object({
  title: z.string().trim().min(2).max(60),
  category: z.enum(['welcome', 'shopping', 'banking', 'delivery', 'education', 'otp']),
  senderName: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .regex(/^[A-Za-z0-9\-_.\s]+$/, 'Sender name contains invalid characters'),
  content: z.string().trim().min(5).max(320),
});

export const updateSettingsSchema = z.object({
  maxSpeedMsgPerSec: z.coerce.number().int().min(10).max(500).optional(),
  maxBatchQuantity: z.coerce.number().int().min(10).max(5000).optional(),
  rateLimitMaxRequests: z.coerce.number().int().min(30).max(2000).optional(),
  enablePublicSimulator: z.boolean().optional(),
  strictDemoPrefixOnly: z.boolean().optional(),
  demoWatermarkLabel: z.string().trim().min(5).max(90).optional(),
});

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120).toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(['operator', 'admin']).default('operator'),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['operator', 'admin']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});
