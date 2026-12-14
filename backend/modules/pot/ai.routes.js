import express from 'express';
import { asyncHandler } from '../../middleware/error.js';
import { DEFAULT_GEMINI_MODEL, socraticService } from '../../services/socraticService.js';

export function maskApiKey(key) {
  if (!key || typeof key !== 'string') return '';
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

export async function resolveGeminiConfig(req, potRepo) {
  const headerKey = String(req.headers?.['x-gemini-key'] || '').trim();
  const dbKey = potRepo?.getSetting ? await potRepo.getSetting('gemini_api_key') : null;
  const envKey = String(process.env.GEMINI_API_KEY || '').trim();

  let apiKey = '';
  let source = 'none';
  if (headerKey) {
    apiKey = headerKey;
    source = 'header';
  } else if (dbKey) {
    apiKey = dbKey;
    source = 'database';
  } else if (envKey) {
    apiKey = envKey;
    source = 'env';
  }

  const dbModel = potRepo?.getSetting ? await potRepo.getSetting('gemini_model') : null;
  const model = dbModel || process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  return {
    configured: Boolean(apiKey),
    source,
    model,
    maskedKey: maskApiKey(apiKey),
    apiKey,
  };
}

export function createAiRouter({ potRepo, requireAuth, requireInstructor }) {
  const router = express.Router();

  router.get('/status', requireAuth, asyncHandler(async (req, res) => {
    const cfg = await resolveGeminiConfig(req, potRepo);
    res.json({
      configured: cfg.configured,
      source: cfg.source,
      model: cfg.model,
      maskedKey: cfg.maskedKey,
    });
  }));

  router.post('/test', requireAuth, asyncHandler(async (req, res) => {
    const cfg = await resolveGeminiConfig(req, potRepo);
    const bodyKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
    const bodyModel = typeof req.body?.model === 'string' ? req.body.model.trim() : '';

    const result = await socraticService.testConnection({
      apiKey: bodyKey || cfg.apiKey,
      model: bodyModel || cfg.model,
    });
    res.json(result);
  }));

  router.post('/config', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { apiKey, model } = req.body || {};

    if (apiKey !== undefined) {
      await potRepo.setSetting('gemini_api_key', String(apiKey).trim());
    }
    if (model !== undefined && String(model).trim()) {
      await potRepo.setSetting('gemini_model', String(model).trim());
    }

    const cfg = await resolveGeminiConfig(req, potRepo);
    res.json({
      success: true,
      configured: cfg.configured,
      source: cfg.source,
      model: cfg.model,
      maskedKey: cfg.maskedKey,
    });
  }));

  router.post('/generate-questions', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { title = '', topic = 'General', goal = '', statement = '', constraints = [], count = 3 } = req.body || {};
    if (!String(title).trim() && !String(goal).trim() && !String(statement).trim()) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่อโจทย์หรือเป้าหมายอย่างน้อย 1 อย่าง' },
      });
    }

    const cfg = await resolveGeminiConfig(req, potRepo);
    const result = await socraticService.generateQuestionsWithGemini({
      apiKey: cfg.apiKey,
      model: cfg.model,
      title: String(title).trim(),
      topic: String(topic || 'General').trim(),
      goal: String(goal).trim(),
      statement: String(statement).trim(),
      constraints: Array.isArray(constraints) ? constraints : [],
      count: Number(count) || 3,
    });

    res.json(result);
  }));

  return router;
}
