import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cacheMiddleware, invalidateCache } from '../../middleware/cache';
import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../../lib/redis.js';

// Mock Redis client for tests
vi.mock('../../lib/redis.js', () => ({
  redisClient: {
    get: vi.fn(),
    setEx: vi.fn(),
    del: vi.fn(),
    keys: vi.fn(),
  },
}));

describe('cache middleware', () => {
  const mockRequest = (method: string, path: string, businessId: string, query: Record<string, string> = {}) => {
    const req = {
      method,
      path,
      query,
      user: { businessId },
    } as Request;
    return req;
  };

  const mockResponse = () => {
    const res = {
      json: vi.fn().mockReturnThis(),
      setHeader: vi.fn(),
      writableEnded: false,
    } as unknown as Response;
    return res;
  };

  const mockNext = vi.fn() as NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    (redisClient as vi.Mock).get.mockClear();
    (redisClient as vi.Mock).setEx.mockClear();
    (redisClient as vi.Mock).del.mockClear();
  });

  it('should skip cache for non-GET requests', async () => {
    const req = mockRequest('POST', '/api/products', 'business-123');
    const res = mockResponse();

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(res.setHeader).not.toHaveBeenCalled();
  });

  it('should skip cache for non-GET requests (PUT)', async () => {
    const req = mockRequest('PUT', '/api/products/123', 'business-123');
    const res = mockResponse();

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should skip cache for non-GET requests (DELETE)', async () => {
    const req = mockRequest('DELETE', '/api/products/123', 'business-123');
    const res = mockResponse();

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should skip cache for requests without user', async () => {
    const req = {
      method: 'GET',
      path: '/api/products',
      query: {},
    } as Request;
    const res = mockResponse();

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should call next() for GET requests with user', async () => {
    const req = mockRequest('GET', '/api/products', 'business-123');
    const res = mockResponse();

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle Redis connection errors gracefully', async () => {
    const req = mockRequest('GET', '/api/products', 'business-123');
    const res = mockResponse();
    res.writableEnded = false;

    (redisClient as vi.Mock).get.mockRejectedValue(new Error('Connection refused'));

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle Redis setEx errors gracefully', async () => {
    const req = mockRequest('GET', '/api/products', 'business-123');
    const res = mockResponse();
    res.writableEnded = false;

    (redisClient as vi.Mock).get.mockResolvedValue(null);
    (redisClient as vi.Mock).setEx.mockRejectedValue(new Error('Connection refused'));

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should set cache headers', async () => {
    const req = mockRequest('GET', '/api/products', 'business-123');
    const res = mockResponse();

    await cacheMiddleware(req, res, mockNext);

    expect(res.setHeader).toHaveBeenCalledWith('X-Cache-Status', 'Miss');
  });
});
