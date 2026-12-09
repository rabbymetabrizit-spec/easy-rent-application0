import express from 'express';

export function createApiRouter(): express.Router {
  const router = express.Router();
  router.use(express.json({limit: '1mb'}));

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      storage: 'firebase-firestore',
      authMode: 'username-6digit-password',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
