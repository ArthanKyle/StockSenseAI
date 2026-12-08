import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { z } from 'zod';
import { apiClient } from '../tools/api-client.js';
import {
  GetInventoryStatusInputSchema,
  AnalyzeSlowMovingInputSchema,
  GetRestockRecommendationsInputSchema,
} from '../tools/schemas.js';

// Mock fetch
global.fetch = vi.fn();

describe('Mastra Tools', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.INVENTORY_API_URL = 'http://localhost:3001';
  });

  describe('Input Schemas', () => {
    it('should validate GetInventoryStatusInputSchema with valid data', () => {
      const result = GetInventoryStatusInputSchema.safeParse({
        businessId: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
    });

    it('should reject GetInventoryStatusInputSchema with invalid businessId', () => {
      const result = GetInventoryStatusInputSchema.safeParse({
        businessId: 'invalid',
      });
      expect(result.success).toBe(false);
    });

    it('should validate AnalyzeSlowMovingInputSchema with valid data', () => {
      const result = AnalyzeSlowMovingInputSchema.safeParse({
        businessId: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
    });

    it('should validate AnalyzeSlowMovingInputSchema with days parameter', () => {
      const result = AnalyzeSlowMovingInputSchema.safeParse({
        businessId: '123e4567-e89b-12d3-a456-426614174000',
        days: 30,
      });
      expect(result.success).toBe(true);
    });

    it('should validate GetRestockRecommendationsInputSchema with valid data', () => {
      const result = GetRestockRecommendationsInputSchema.safeParse({
        businessId: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
    });

    it('should validate GetRestockRecommendationsInputSchema with productId', () => {
      const result = GetRestockRecommendationsInputSchema.safeParse({
        businessId: '123e4567-e89b-12d3-a456-426614174000',
        productId: '789e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('API Client', () => {
    describe('get', () => {
      it('should fetch data successfully', async () => {
        const mockData = [{ id: '1', name: 'Product' }];
        (global.fetch as Mock).mockResolvedValue({
          ok: true,
          json: () => Promise.resolve(mockData),
        });

        const result = await apiClient.get('/api/products');

        expect(result).toEqual(mockData);
        expect(fetch).toHaveBeenCalledWith('http://localhost:3001/api/products', expect.anything());
      });

      it('should append query parameters', async () => {
        const mockData = [{ id: '1' }];
        (global.fetch as Mock).mockResolvedValue({
          ok: true,
          json: () => Promise.resolve(mockData),
        });

        await apiClient.get('/api/products', { businessId: '123' });

        expect(fetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/products?businessId=123',
          expect.anything()
        );
      });
    });

    describe('post', () => {
      it('should post data successfully', async () => {
        const mockData = { success: true };
        (global.fetch as Mock).mockResolvedValue({
          ok: true,
          json: () => Promise.resolve(mockData),
        });

        const result = await apiClient.post('/api/endpoint', { key: 'value' });

        expect(result).toEqual(mockData);
        expect(fetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/endpoint',
          expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ key: 'value' }),
          })
        );
      });
    });
  });
});
