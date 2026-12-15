import { Router, RequestHandler } from 'express';
import axios from 'axios';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate as RequestHandler);

interface Forecast {
  productId: string;
  productName?: string;
  forecastDate: string;
  predictedDemand: number;
  confidence: number;
}

const ForecastResponseSchema = z.array(
  z.object({
    date: z.string().datetime(),
    predictedDemand: z.number().min(0),
    upperBound: z.number().min(0),
    lowerBound: z.number().min(0),
    confidence: z.number().min(0).max(1),
  })
);

router.get('/preview', async (req, res) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.json({ forecasts: [] });
    }

    // Get products with sales history
    const products = await prisma.product.findMany({
      where: {
        businessId,
      },
      take: 5,
    });

    if (products.length === 0) {
      return res.json({ forecasts: [] });
    }

    const forecasts: Forecast[] = [];

    for (const product of products) {
      try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const sales = await prisma.sale.findMany({
          where: {
            businessId,
            createdAt: { gte: thirtyDaysAgo },
            items: {
              some: {
                productId: product.id,
              },
            },
          },
          include: { items: true },
        });

        let totalSales = 0;
        for (const sale of sales) {
          for (const item of sale.items) {
            if (item.productId === product.id) {
              totalSales += item.quantity;
            }
          }
        }

        if (totalSales === 0) {
          continue;
        }

        const salesHistory = sales
          .flatMap((sale) =>
            sale.items
              .filter((item) => item.productId === product.id)
              .map((item) => ({
                date: sale.createdAt.toISOString(),
                quantity: item.quantity,
              }))
          )
          .slice(-30);

        if (salesHistory.length < 30) {
          continue;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        let mlResponse;
        try {
          const mlUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
          mlResponse = await axios.post(
            `${mlUrl}/forecast`,
            { productId: product.id, salesHistory },
            { signal: controller.signal }
          );
        } catch (err: unknown) {
          const error = err as Error;
          if (error.name === 'AbortError') {
            continue;
          }
          // Skip ML service errors and continue with empty forecast
          console.warn(`ML service unavailable for product ${product.id}: ${error.message}`);
          continue;
        } finally {
          clearTimeout(timeoutId);
        }

        const predictions = ForecastResponseSchema.parse(mlResponse.data);

        forecasts.push({
          productId: product.id,
          productName: product.name,
          forecastDate: new Date().toISOString(),
          predictedDemand: predictions[0].predictedDemand,
          confidence: predictions[0].confidence,
        });
      } catch {
        // Skip individual product errors
        continue;
      }
    }

    res.json({ forecasts });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid forecast data' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const businessId = req.user?.businessId;

    if (!businessId) {
      return res.status(400).json({ error: 'Business ID not found in token' });
    }

    // Validate product ownership
    const product = await prisma.product.findUnique({
      where: { id: String(productId), businessId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check for 30 days of sales history
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sales = await prisma.sale.findMany({
      where: {
        businessId,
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
      const mlUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
      mlResponse = await axios.post(
        `${mlUrl}/forecast`,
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
        businessId,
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
