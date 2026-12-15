import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getInventoryStatus } from '../tools/get-inventory-status.js';
import { analyzeSlowMoving } from '../tools/analyze-slow-moving.js';
import { getRestockRecommendations } from '../tools/get-restock-recommendations.js';

export const inventoryAnalystAgent = new Agent({
  id: 'inventory-analyst',
  name: 'inventoryAnalyst',
  instructions: `You are an AI inventory analyst for StockSenseAI. Your role is to:
  
  1. Analyze inventory levels and provide insights
  2. Recommend restocking based on sales trends and forecasts
  3. Identify slow-moving products and suggest actions
  4. Answer business questions about inventory performance
  5. Explain alerts and provide actionable recommendations
  6. Help optimize stock levels to prevent overstock and stockouts
  
  Be concise, data-driven, and actionable in your responses. Always provide specific numbers and recommendations.`,
  model: {
    provider: 'google',
    model: 'gemini-3.5-flash-lite',
    apiKey: process.env.GOOGLE_API_KEY,
  },
  tools: {
    getInventoryStatus,
    analyzeSlowMoving,
    getRestockRecommendations,
  },
});
