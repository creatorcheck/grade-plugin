import { z } from 'zod';

const id = z.string().trim().min(1).max(128);
const cutoffAt = z.string().datetime({ offset: true }).optional();
const reason = z.string().trim().min(3).max(1000);
const approval = z
  .object({
    recordId: id,
    version: z.string().uuid(),
    confirmFinancial: z
      .boolean()
      .describe('True only after explicit user confirmation of payment history, cutoff and final earnings.'),
    acceptChanges: z.boolean().describe('True only if the user accepted the exclusions and Tracking changes.'),
  })
  .strict();
const confirm = z.object({ rows: z.array(approval).min(1).max(10) }).strict();
const batchId = z.string().uuid();
const day = z.string().date();

export const trackingMoveShapes: ReadonlyMap<string, z.ZodRawShape> = new Map<string, z.ZodRawShape>([
  [
    'grade_get_tracking_move_options',
    {
      query: z.object({ campaignId: id, hiddenIds: z.array(id).max(200).optional() }).strict(),
    },
  ],
  ['grade_get_tracking_move', { batchId }],
  [
    'grade_preview_tracking_move',
    {
      body: z
        .object({
          campaignId: id,
          collectionId: id.optional(),
          reason: reason.optional().describe('Required for reviewing offboarding.'),
          cutoffAt,
          rows: z
            .array(
              z
                .object({
                  recordId: id.describe('Campaign membership ID, not creator profile ID.'),
                  skip: z.boolean().optional(),
                  groupName: z.string().trim().min(1).max(255).optional(),
                  includePrevious: z.boolean().optional(),
                  reviewEarnings: z.boolean().optional(),
                  cutoffAt,
                })
                .strict(),
            )
            .min(1)
            .max(200),
        })
        .strict(),
    },
  ],
  ['grade_apply_tracking_move', { batchId, body: confirm }],
  ['grade_finish_tracking_move', { batchId, body: confirm }],
  [
    'grade_preview_creator_external_settlement',
    {
      campaignCreatorRecordId: id,
      body: z
        .object({
          cutoffExclusive: day,
          reason,
          monthlyPeriods: z
            .array(z.object({ startDate: day, endDateExclusive: day }).strict())
            .max(120)
            .optional(),
        })
        .strict(),
    },
  ],
  [
    'grade_confirm_creator_external_settlement',
    {
      campaignCreatorRecordId: id,
      body: z
        .object({
          previewId: z.string().regex(/^creator-external-[0-9a-f-]{36}$/),
          planHash: z.string().regex(/^[a-f0-9]{64}$/),
          confirmed: z.literal(true),
        })
        .strict(),
    },
  ],
]);
