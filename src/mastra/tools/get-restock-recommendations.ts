import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { apiClient } from './api-client.js';
import {
  GetRestockRecommendationsInputSchema,
  GetRestockRecommendationsOutputSchema,
} from './schemas.js';

export const getRestockRecommendations = createTool({
  id: 'get-restock-recommendations',
  description: 'Get AI-powered restock recommendations based on forecasts',
  inputSchema: GetRestockRecommendationsInputSchema,
  outputSchema: GetRestockRecommendationsOutputSchema,
  execute: async ({ businessId, productId }: { businessId: string; productId?: string }) => {
    try {
      let url = `/api/forecast/recommendations?businessId=${businessId}`;
      if (productId) {
        url += `&productId=${productId}`;
      }
      
      const data = await apiClient.get<unknown>(url);
      
      return {
        success: true,
        data: Array.isArray(data) ? data : undefined,
        message: `Retrieved restock recommendations for ${businessId}${productId ? ` product ${productId}` : ''}`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return {
        success: false,
        error: `Failed to get restock recommendations: ${message}`,
        message,
      };
    }
  },
});

export const restockRecommendationsTool = getRestockRecommendations;
