import { Router } from 'express';
import axios from 'axios';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const ForecastResponseSchema = z.array(
  z.object({
    date: z.string().datetime(),
    predictedDemand: z.number().min(0),
    upperBound: z.number().min(0),
    lowerBound: z.number().min(0),
    confidence: z.number().min(0).max(1),
  })
);

router.get('/:productId', async (req: AuthRequest, res) => {
  try {
    const { productId } = req.params;

    // Validate product ownership
    const product = await prisma.product.findUnique({
      where: { id: String(productId), businessId: req.user!.businessId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check for 30 days of sales history
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sales = await prisma.sale.findMany({
      where: {
        businessId: req.user!.businessId,
        createdAt: { gte: thirtyDaysAgo },
        items: {
          some: {
            productId: String(productId),
          },
        },
      },
      include: { items: true },
    });

    let totalSales = 0;
    for (const sale of sales) {
      for (const item of sale.items) {
        if (item.productId === String(productId)) {
          totalSales += item.quantity;
        }
      }
    }

    if (totalSales === 0) {
      return res.status(400).json({ error: 'Insufficient sales data - need at least 30 days of history' });
    }

    // Build sales history for ML service
    const salesHistory = sales
      .flatMap((sale) =>
        sale.items
          .filter((item) => item.productId === String(productId))
          .map((item) => ({
            date: sale.createdAt.toISOString(),
            quantity: item.quantity,
          }))
      )
      .slice(-30);

    if (salesHistory.length < 30) {
      return res.status(400).json({ error: 'Insufficient sales data - need at least 30 days of history' });
    }

    // Call ML service with 10 second timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    let mlResponse;
    try {
      mlResponse = await axios.post(
        `${process.env.ML_SERVICE_URL || 'http://localhost:8000'}/forecast`,
        { productId, salesHistory },
        { signal: controller.signal }
      );
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'AbortError') {
        return res.status(503).json({ error: 'ML service timeout' });
      }
      return res.status(503).json({ error: 'ML service unavailable' });
    } finally {
      clearTimeout(timeoutId);
    }

    // Validate and store forecast
    const predictions = ForecastResponseSchema.parse(mlResponse.data);

    // Upsert forecast (overwrite existing)
    await prisma.forecast.upsert({
      where: {
        productId_forecastDate: {
          productId: String(productId),
          forecastDate: new Date(),
        },
      },
      update: { predictedDemand: predictions[0].predictedDemand, confidence: predictions[0].confidence },
      create: {
        productId: String(productId),
        businessId: req.user!.businessId,
        forecastDate: new Date(),
        predictedDemand: predictions[0].predictedDemand,
        confidence: predictions[0].confidence,
        createdAt: new Date(),
      },
    });

    res.json({ predictions });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid forecast data' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
