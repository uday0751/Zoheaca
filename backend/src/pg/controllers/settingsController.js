import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

// Deliberate guardrail: this table is for non-secret product configuration
// only. API keys, provider credentials, and similar secrets must stay in
// environment variables — never here, where any admin-panel bug or a
// future read-only reporting endpoint could leak them.
const SECRET_KEY_PATTERN = /key|secret|password|token|credential/i;

function rejectIfSecretLike(key, res) {
  if (SECRET_KEY_PATTERN.test(key)) {
    res.status(400).json({
      message: `"${key}" looks like it holds a secret (matches /${SECRET_KEY_PATTERN.source}/i). Secrets belong in environment variables, not the database — this endpoint refuses to store them.`,
    });
    return true;
  }
  return false;
}

export const listSystemSettings = asyncHandler(async (req, res) => {
  const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  res.json({ settings });
});

export const upsertSystemSetting = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const { value, description } = req.body;
  if (value === undefined) return res.status(400).json({ message: 'value is required' });
  if (rejectIfSecretLike(key, res)) return;

  const existing = await prisma.systemSetting.findUnique({ where: { key } });
  const setting = await prisma.systemSetting.upsert({
    where: { key },
    create: { key, value, description: description || '', updatedById: req.user.id },
    update: { value, description: description !== undefined ? description : undefined, updatedById: req.user.id },
  });

  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_system_setting', targetType: 'system_setting', targetId: setting.id,
      description: `${existing ? 'Updated' : 'Created'} setting "${key}"`,
      metadata: { key, previousValue: existing?.value ?? null, newValue: value },
    },
  });

  res.json({ setting });
});

export const listFeatureFlags = asyncHandler(async (req, res) => {
  const flags = await prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  res.json({ flags });
});

export const upsertFeatureFlag = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const { enabled, description } = req.body;
  if (typeof enabled !== 'boolean') return res.status(400).json({ message: 'enabled must be a boolean' });
  if (rejectIfSecretLike(key, res)) return;

  const existing = await prisma.featureFlag.findUnique({ where: { key } });
  const flag = await prisma.featureFlag.upsert({
    where: { key },
    create: { key, enabled, description: description || '', updatedById: req.user.id },
    update: { enabled, description: description !== undefined ? description : undefined, updatedById: req.user.id },
  });

  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_feature_flag', targetType: 'feature_flag', targetId: flag.id,
      description: `${existing ? 'Updated' : 'Created'} feature flag "${key}" -> ${enabled}`,
      metadata: { key, previousEnabled: existing?.enabled ?? null, newEnabled: enabled },
    },
  });

  res.json({ flag });
});
