import { Router, RequestHandler } from 'express';
import { prisma } from '../lib/prisma.js';
import { redisClient } from '../lib/redis.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate as RequestHandler);

router.get('/stats', async (req, res) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.status(400).json({ error: 'Business ID not found in token' });
    }

    const cacheKey = `dashboard:${businessId}`;
    const cached = await redisClient.get(cacheKey);

    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const [totalProducts, lowStockCount, totalSales, recentSales] = await Promise.all([
      prisma.product.count({ where: { businessId } }),
      prisma.product.count({
        where: {
          businessId,
          currentStock: { lte: prisma.product.fields.lowStockThreshold },
        },
      }),
      prisma.sale.aggregate({
        where: { businessId },
        _sum: { totalAmount: true },
      }),
      prisma.sale.findMany({
        where: {
          businessId,
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
        select: { totalAmount: true, createdAt: true },
      }),
    ]);

    const stats = {
      totalProducts,
      lowStockCount,
      totalRevenue: totalSales._sum.totalAmount || 0,
      recentSalesData: recentSales,
    };

    await redisClient.setEx(cacheKey, 120, JSON.stringify(stats));
    res.json(stats);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

export default router;
