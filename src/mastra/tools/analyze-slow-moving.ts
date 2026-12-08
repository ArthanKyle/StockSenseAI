import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { apiClient } from './api-client.js';
import {
  AnalyzeSlowMovingInputSchema,
  AnalyzeSlowMovingOutputSchema,
} from './schemas.js';

export const analyzeSlowMoving = createTool({
  id: 'analyze-slow-moving',
  description: "Analyze slow-moving products that haven't sold recently",
  inputSchema: AnalyzeSlowMovingInputSchema,
  outputSchema: AnalyzeSlowMovingOutputSchema,
  execute: async ({ businessId, days = 30 }: { businessId: string; days?: number }) => {
    try {
      const data = await apiClient.get<unknown>(
        `/api/internal/sales-history/slow-moving?businessId=${businessId}&days=${days}`
      );
      
      return {
        success: true,
        data: Array.isArray(data) ? data : undefined,
        message: `Analyzed slow-moving products for ${businessId} over ${days} days`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return {
        success: false,
        error: `Failed to analyze slow-moving products: ${message}`,
        message,
      };
    }
  },
});

export const slowMovingAnalysisTool = analyzeSlowMoving;
