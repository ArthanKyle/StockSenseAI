import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// Internal API key validation
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

router.use((req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-internal-api-key'] as string;

  if (!apiKey || apiKey !== INTERNAL_API_KEY) {
    return res.status(401).json({ error: 'Invalid or missing API key' });
  }

  next();
});

router.get('/sales-history/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const days = parseInt(req.query.days as string) || 90;

    // Validate product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const sales = await prisma.sale.findMany({
      where: {
        items: {
          some: {
            productId: productId,
          },
        },
        createdAt: { gte: startDate },
      },
      include: {
        items: {
          where: {
            productId: productId,
          },
          select: {
            quantity: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Flatten and format the response
    const result: Array<{ productId: string; saleDate: string; quantity: number }> = [];

    for (const sale of sales) {
      for (const item of sale.items) {
        result.push({
          productId,
          saleDate: sale.createdAt.toISOString(),
          quantity: item.quantity,
        });
      }
    }

    res.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

export default router;
