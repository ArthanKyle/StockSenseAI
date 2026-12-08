import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import {
  Observability,
  DefaultExporter,
  CloudExporter,
  SensitiveDataFilter,
} from '@mastra/observability';
import { inventoryAnalystAgent } from './agents/inventory-agent.js';
import { getInventoryStatus } from './tools/get-inventory-status.js';
import { analyzeSlowMoving } from './tools/analyze-slow-moving.js';
import { getRestockRecommendations } from './tools/get-restock-recommendations.js';

export const mastra = new Mastra({
  agents: { inventoryAnalystAgent },
  tools: {
    getInventoryStatus,
    analyzeSlowMoving,
    getRestockRecommendations,
  },
  storage: new LibSQLStore({
    id: 'mastra-storage',
    // stores observability, scores, ... into persistent file storage
    url: 'file:./mastra.db',
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [
          new DefaultExporter(), // Persists traces to storage for Mastra Studio
          new CloudExporter(), // Sends traces to Mastra Cloud (if MASTRA_CLOUD_ACCESS_TOKEN is set)
        ],
        spanOutputProcessors: [
          new SensitiveDataFilter(), // Redacts sensitive data like passwords, tokens, keys
        ],
      },
    },
  }),
});
