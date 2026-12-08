import { z } from 'zod';

// Input schemas - businessId is always the first field
export const GetInventoryStatusInputSchema = z.object({
  businessId: z.string().uuid(),
});

export const AnalyzeSlowMovingInputSchema = z.object({
  businessId: z.string().uuid(),
  days: z.number().int().positive().optional().default(30),
});

export const GetRestockRecommendationsInputSchema = z.object({
  businessId: z.string().uuid(),
  productId: z.string().uuid().optional(),
});

// Output schemas - success, data/error, message
export const GetInventoryStatusOutputSchema = z.object({
  success: z.boolean(),
  data: z.array(z.object({
    id: z.string().uuid(),
    name: z.string(),
    sku: z.string(),
    category: z.string(),
    currentStock: z.number().int(),
    lowStockThreshold: z.number().int(),
    unitPrice: z.number(),
    costPrice: z.number(),
    businessId: z.string().uuid(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })).optional(),
  error: z.string().optional(),
  message: z.string().optional(),
});

export const AnalyzeSlowMovingOutputSchema = z.object({
  success: z.boolean(),
  data: z.array(z.object({
    productId: z.string().uuid(),
    productName: z.string(),
    lastSaleDate: z.string().datetime().nullable(),
    totalSold: z.number().int(),
    avgDailySales: z.number(),
  })).optional(),
  error: z.string().optional(),
  message: z.string().optional(),
});

export const GetRestockRecommendationsOutputSchema = z.object({
  success: z.boolean(),
  data: z.array(z.object({
    productId: z.string().uuid(),
    productName: z.string(),
    currentStock: z.number().int(),
    recommendedOrderQuantity: z.number().int(),
    forecastedDemand: z.number(),
    leadTimeDays: z.number(),
    suggestedOrderDate: z.string().datetime(),
  })).optional(),
  error: z.string().optional(),
  message: z.string().optional(),
});

// Type inference
export type GetInventoryStatusInput = z.infer<typeof GetInventoryStatusInputSchema>;
export type AnalyzeSlowMovingInput = z.infer<typeof AnalyzeSlowMovingInputSchema>;
export type GetRestockRecommendationsInput = z.infer<typeof GetRestockRecommendationsInputSchema>;

export type GetInventoryStatusOutput = z.infer<typeof GetInventoryStatusOutputSchema>;
export type AnalyzeSlowMovingOutput = z.infer<typeof AnalyzeSlowMovingOutputSchema>;
export type GetRestockRecommendationsOutput = z.infer<typeof GetRestockRecommendationsOutputSchema>;
