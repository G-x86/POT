export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = Number(err.status) || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = status >= 500
    ? 'เกิดข้อผิดพลาดในการประมวลผล'
    : err.message || 'เกิดข้อผิดพลาด';

  if (status >= 500) {
    console.error('[api] unhandled error:', err);
  }

  const error = { code, message };
  if (err.fields) error.fields = err.fields;

  res.status(status).json({ error });
}
