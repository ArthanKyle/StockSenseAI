import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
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
    } as unknown as Request;
    return req;
  };

  const mockResponse = () => {
    const res = {
      json: vi.fn().mockReturnThis(),
      setHeader: vi.fn(),
      writableEnded: false,
    } as unknown as Response;
    Object.defineProperty(res, 'writableEnded', { value: false, writable: true });
    return res;
  };

  const mockNext = vi.fn() as NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    (redisClient.get as Mock).mockClear();
    (redisClient.setEx as Mock).mockClear();
    (redisClient.del as Mock).mockClear();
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
    Object.defineProperty(res, 'writableEnded', { value: false, writable: true });

    (redisClient.get as Mock).mockRejectedValue(new Error('Connection refused'));

    await cacheMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle Redis setEx errors gracefully', async () => {
    const req = mockRequest('GET', '/api/products', 'business-123');
    const res = mockResponse();
    Object.defineProperty(res, 'writableEnded', { value: false, writable: true });

    (redisClient.get as Mock).mockResolvedValue(null);
    (redisClient.setEx as Mock).mockRejectedValue(new Error('Connection refused'));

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
