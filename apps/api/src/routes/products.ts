import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/**
 * @openapi
 * /api/products:
 *   get:
 *     summary: Get all products for the current business
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
router.get('/', async (req: AuthRequest, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { businessId: req.user!.businessId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(products);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

/**
 * @openapi
 * /api/products:
 *   post:
 *     summary: Create a new product
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       201:
 *         description: Product created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 */
router.post('/', async (req: AuthRequest, res) => {
  try {
    const productSchema = z.object({
      name: z.string(),
      sku: z.string(),
      category: z.string(),
      currentStock: z.number().int().min(0),
      lowStockThreshold: z.number().int().min(0),
      unitPrice: z.number().positive(),
      costPrice: z.number().positive(),
    });

    const data = productSchema.parse(req.body);

    const product = await prisma.product.create({
      data: { ...data, businessId: req.user!.businessId },
    });

    res.status(201).json(product);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(400).json({ error: err.message });
  }
});

/**
 * @openapi
 * /api/products/{id}:
 *   put:
 *     summary: Update a product
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductUpdate'
 *     responses:
 *       200:
 *         description: Product updated
 */
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const productSchema = z.object({
      name: z.string().optional(),
      sku: z.string().optional(),
      category: z.string().optional(),
      currentStock: z.number().int().min(0).optional(),
      lowStockThreshold: z.number().int().min(0).optional(),
      unitPrice: z.number().positive().optional(),
      costPrice: z.number().positive().optional(),
    });

    const data = productSchema.parse(req.body);

    const product = await prisma.product.update({
      where: { id: String(req.params.id), businessId: req.user!.businessId },
      data,
    });

    res.json(product);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(400).json({ error: err.message });
  }
});

/**
 * @openapi
 * /api/products/{id}:
 *   delete:
 *     summary: Delete a product
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted
 */
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    await prisma.product.delete({
      where: { id: String(req.params.id), businessId: req.user!.businessId },
    });

    res.json({ message: 'Product deleted' });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

export default router;
