import { z } from "zod";

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  sku: z.string().min(1),
  category: z.string().min(1),
  currentStock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0),
  unitPrice: z.number().positive(),
  costPrice: z.number().min(0),
});

export const InventoryStatusSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  currentStock: z.number(),
  lowStockThreshold: z.number(),
  status: z.enum(["in_stock", "low_stock", "out_of_stock"]),
  lastRestocked: z.string().optional(),
});

export const SaleItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: z.number().positive(),
  product: z.object({ id: z.string(), name: z.string() }).optional(),
});

export const SaleSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  userId: z.string(),
  totalAmount: z.number().positive(),
  items: z.array(SaleItemSchema),
  createdAt: z.string(),
  user: z.object({ id: z.string(), name: z.string(), email: z.string().email() }).optional(),
});

export const AlertSchema = z.object({
  id: z.string(),
  type: z.enum(["low_stock", "expired", "out_of_stock", "sales_drop"]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  message: z.string().min(1),
  productId: z.string().optional(),
  productName: z.string().optional(),
  createdAt: z.string(),
  read: z.boolean().default(false),
});

export const ForecastSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  date: z.string(),
  predictedQuantity: z.number().min(0),
  confidenceLowerBound: z.number().min(0),
  confidenceUpperBound: z.number().min(0),
  trend: z.enum(["increasing", "decreasing", "stable"]),
});

export type Product = z.infer<typeof ProductSchema>;
export type InventoryStatus = z.infer<typeof InventoryStatusSchema>;
export type SaleItem = z.infer<typeof SaleItemSchema>;
export type Sale = z.infer<typeof SaleSchema>;
export type Alert = z.infer<typeof AlertSchema>;
export type Forecast = z.infer<typeof ForecastSchema>;

