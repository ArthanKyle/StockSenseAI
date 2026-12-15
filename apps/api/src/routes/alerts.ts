import { Router, RequestHandler } from 'express';
import { prisma } from '../lib/prisma.js';
import { redisClient } from '../lib/redis.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate as RequestHandler);

router.get('/', async (req, res) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.json([]);
    }

    const cacheKey = `alerts:${businessId}`;
    const cached = await redisClient.get(cacheKey);

    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const alerts = await prisma.alert.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    await redisClient.setEx(cacheKey, 60, JSON.stringify(alerts));
    res.json(alerts || []);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.status(400).json({ error: 'Business ID not found in token' });
    }

    await prisma.alert.updateMany({
      where: { id: String(req.params.id), businessId },
      data: { isRead: true },
    });

    await redisClient.del(`alerts:${businessId}`);
    res.json({ message: 'Alert marked as read' });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

export default router;
