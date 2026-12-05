import { z } from 'zod';

const BusinessSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  industry: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(['OWNER', 'MANAGER', 'STAFF']),
  businessId: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const ProductSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  sku: z.string(),
  category: z.string(),
  currentStock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0),
  unitPrice: z.number().positive(),
  costPrice: z.number().positive(),
  businessId: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const ProductUpdateSchema = ProductSchema.partial({
  name: true,
  sku: true,
  category: true,
  currentStock: true,
  lowStockThreshold: true,
  unitPrice: true,
  costPrice: true,
});

const SaleItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1),
  unitPrice: z.number().positive(),
});

const SaleSchema = z.object({
  id: z.string().uuid(),
  businessId: z.string().uuid(),
  userId: z.string().uuid(),
  totalAmount: z.number().positive(),
  items: SaleItemSchema.array(),
  createdAt: z.string().datetime(),
});

const AlertSchema = z.object({
  id: z.string().uuid(),
  businessId: z.string().uuid(),
  productId: z.string().uuid(),
  type: z.enum(['LOW_STOCK', 'EXPIRING', 'SLOW_MOVING']),
  message: z.string().min(1),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  isRead: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

const ForecastSchema = z.object({
  id: z.string().uuid(),
  businessId: z.string().uuid(),
  productId: z.string().uuid(),
  predictions: z.array(
    z.object({
      date: z.string().datetime(),
      predictedDemand: z.number().min(0),
      upperBound: z.number().min(0),
      lowerBound: z.number().min(0),
      confidence: z.number().min(0).max(1),
    })
  ),
  createdAt: z.string().datetime(),
});

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  businessName: z.string().min(1),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const AIQuestionSchema = z.object({
  question: z.string().min(1).max(1000),
});

export {
  BusinessSchema,
  UserSchema,
  ProductSchema,
  ProductUpdateSchema,
  SaleSchema,
  SaleItemSchema,
  AlertSchema,
  ForecastSchema,
  RegisterSchema,
  LoginSchema,
  AIQuestionSchema,
};
