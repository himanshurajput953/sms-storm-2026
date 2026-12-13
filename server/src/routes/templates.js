import crypto from 'node:crypto';
import express from 'express';
import { recordActivity } from '../db/database.js';
import { buildSimulatedMessage } from '../utils/messageGenerator.js';
import { createTemplateSchema, sanitizeText } from '../utils/validators.js';

export function createTemplatesRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const category = req.query.category;
    let rows;
    if (category && category !== 'all') {
      rows = db
        .prepare(`
          SELECT id, title, category, sender_name as senderName, content, is_default as isDefault, created_at as createdAt
          FROM templates
          WHERE category = ?
          ORDER BY is_default DESC, created_at DESC
        `)
        .all(String(category));
    } else {
      rows = db
        .prepare(`
          SELECT id, title, category, sender_name as senderName, content, is_default as isDefault, created_at as createdAt
          FROM templates
          ORDER BY category ASC, is_default DESC, created_at DESC
        `)
        .all();
    }

    res.json({ templates: rows });
  });

  router.get('/random-sample', (_req, res) => {
    const sample = buildSimulatedMessage({
      sequenceNo: crypto.randomInt(10, 999),
      randomize: true,
    });
    res.json({ sample });
  });

  router.post('/', (req, res, next) => {
    try {
      const parsed = createTemplateSchema.parse(req.body);
      const id = `tpl-custom-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO templates (id, title, category, sender_name, content, is_default, created_at)
        VALUES (?, ?, ?, ?, ?, 0, ?)
      `).run(
        id,
        sanitizeText(parsed.title),
        parsed.category,
        sanitizeText(parsed.senderName),
        sanitizeText(parsed.content),
        now
      );

      recordActivity(db, {
        eventType: 'TEMPLATE_CREATED',
        severity: 'info',
        actor: req.user?.email || 'Sandbox Operator',
        message: `Created custom demo template "${parsed.title}" [${parsed.category}]`,
      });

      const template = db
        .prepare(
          'SELECT id, title, category, sender_name as senderName, content, is_default as isDefault, created_at as createdAt FROM templates WHERE id = ?'
        )
        .get(id);

      return res.status(201).json({ template });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', (req, res) => {
    const existing = db.prepare('SELECT id, title, is_default FROM templates WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Template not found', code: 'NOT_FOUND' });
    }
    if (existing.is_default === 1 && req.user?.role !== 'admin') {
      return res.status(403).json({
        error: 'Only administrators can remove built-in default templates',
        code: 'FORBIDDEN',
      });
    }

    db.prepare('DELETE FROM templates WHERE id = ?').run(req.params.id);
    return res.json({ deleted: true, id: req.params.id });
  });

  return router;
}
