import express from 'express';
import { asyncHandler } from '../../middleware/error.js';

export function createAuthRouter({ authService, requireAuth }) {
  const router = express.Router();

  router.post('/login', asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    res.json({ success: true, ...result });
  }));

  router.post('/register', asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    res.status(201).json({ success: true, ...result });
  }));

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: authService.sanitizeUser(req.user) });
  });

  router.post('/logout', (req, res) => {
    res.json({ success: true, message: 'Logged out successfully' });
  });

  return router;
}
