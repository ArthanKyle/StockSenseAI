import { Router, RequestHandler } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate as RequestHandler);

const saleSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string(),
      quantity: z.number().int().positive(),
      unitPrice: z.number().positive(),
    })
  ),
});

router.post('/', async (req, res) => {
  try {
    const { items } = saleSchema.parse(req.body);

    const businessId = req.user?.businessId;
    const userId = req.user?.id;

    if (!businessId || !userId) {
      return res.status(400).json({ error: 'User or business ID not found in token' });
    }

    const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

    const sale = await prisma.$transaction(async (tx) => {
      const newSale = await tx.sale.create({
        data: {
          businessId,
          userId,
          totalAmount,
          items: {
            create: items,
          },
        },
        include: { items: true },
      });

      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
        });

        await tx.inventoryLog.create({
          data: {
            productId: item.productId,
            type: 'SALE',
            quantity: -item.quantity,
            reason: `Sale #${newSale.id}`,
          },
        });
      }

      return newSale;
    });

    res.status(201).json(sale);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(400).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.json({ sales: [] });
    }

    const sales = await prisma.sale.findMany({
      where: { businessId },
      include: { items: { include: { product: true } }, user: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json(sales || []);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

export default router;
