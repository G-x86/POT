import { asyncHandler } from './error.js';

export function createRequireAuth({ users, authService }) {
  return asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : req.query.token;

    if (!token) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' },
      });
    }

    let decoded;
    try {
      decoded = authService.verifyToken(token);
    } catch {
      return res.status(401).json({
        error: { code: 'EXPIRED_TOKEN', message: 'Token หมดอายุหรือเซสชันไม่ถูกต้อง' },
      });
    }

    const user = await users.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        error: { code: 'INVALID_TOKEN', message: 'ไม่พบผู้ใช้งานในระบบ' },
      });
    }

    req.user = user;
    next();
  });
}

export function requireInstructor(req, res, next) {
  if (req.user?.role !== 'instructor') {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'สำหรับอาจารย์ผู้สอนเท่านั้น' },
    });
  }
  next();
}
