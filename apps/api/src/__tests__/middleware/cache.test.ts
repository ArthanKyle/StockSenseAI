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
  const mockRequest = (method: string, path: string, businessId: string, query: any = {}) => {
    const req: any = {
      method,
      path,
      query,
      user: { businessId },
    };
    return req;
  };

  const mockResponse = () => {
    const res: any = {};
    res.json = vi.fn().mockReturnValue(res);
    res.setHeader = vi.fn();
    res.writableEnded = false;
    return res;
  };

  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (redisClient as any).get.mockClear();
    (redisClient as any).setEx.mockClear();
    (redisClient as any).del.mockClear();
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

    (redisClient as any).get.mockRejectedValue(new Error('Connection refused'));

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle Redis setEx errors gracefully', async () => {
    const req = mockRequest('GET', '/api/products', 'business-123');
    const res = mockResponse();
    res.writableEnded = false;

    (redisClient as any).get.mockResolvedValue(null);
    (redisClient as any).setEx.mockRejectedValue(new Error('Connection refused'));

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
