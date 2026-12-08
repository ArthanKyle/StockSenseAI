import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { apiClient } from './api-client.js';
import {
  GetInventoryStatusInputSchema,
  GetInventoryStatusOutputSchema,
} from './schemas.js';

export const getInventoryStatus = createTool({
  id: 'get-inventory-status',
  description: 'Get current inventory status for all products in the business',
  inputSchema: GetInventoryStatusInputSchema,
  outputSchema: GetInventoryStatusOutputSchema,
  execute: async ({ businessId }: { businessId: string }) => {
    try {
      const data = await apiClient.get<unknown>(`/api/products?businessId=${businessId}`);
      
      return {
        success: true,
        data: Array.isArray(data) ? data : undefined,
        message: `Retrieved inventory status for ${businessId}`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return {
        success: false,
        error: `Failed to fetch inventory: ${message}`,
        message,
      };
    }
  },
});

export const inventoryStatusTool = getInventoryStatus;
