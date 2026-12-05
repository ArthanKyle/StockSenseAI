import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';

// Create a minimal Express app for testing without dependencies
const createTestApp = (): express.Application => {
  const app = express();

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return app;
};

describe('Health Check', () => {
  it('should return 200 and ok status', async () => {
    const app = createTestApp();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
    });
    expect(response.body.timestamp).toBeDefined();
  });
});
