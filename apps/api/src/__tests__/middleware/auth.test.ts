import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authenticate, authorize, authorizeForEndpoint, AuthRequest } from '../../middleware/auth';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../../lib/prisma.js';

// Mock prisma
vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

describe('RBAC middleware', () => {
  const mockRequest = (role: 'OWNER' | 'MANAGER' | 'STAFF', businessId: string) => {
    const req = {
      method: 'GET',
      path: '/api/products',
      headers: {},
      params: { businessId },
      body: { businessId },
    } as unknown as Request;
    return req;
  };

  const mockResponse = () => {
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as unknown as Response;
    return res;
  };

  const mockNext = vi.fn() as NextFunction;

  const validToken = jwt.sign(
    { id: 'user-123', businessId: 'business-123', role: 'OWNER' },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  );

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
    (prisma.user.findUnique as any).mockResolvedValue({ businessId: 'business-123' });
  });

  describe('authenticate', () => {
    it('should return 401 if no token provided', () => {
      const req = mockRequest('OWNER', 'business-123') as AuthRequest;
      delete (req.headers as any).authorization;
      const res = mockResponse();

      authenticate(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'No token provided' });
    });

    it('should return 401 for invalid token', () => {
      const req = mockRequest('OWNER', 'business-123') as AuthRequest;
      (req.headers as any).authorization = 'Bearer invalid-token';
      const res = mockResponse();

      authenticate(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' });
    });

    it('should set user on request and call next for valid token', () => {
      const req = mockRequest('OWNER', 'business-123') as AuthRequest;
      (req.headers as any).authorization = `Bearer ${validToken}`;
      const res = mockResponse();

      authenticate(req, res, mockNext);

      expect(req.user).toBeDefined();
      expect(req.user?.role).toBe('OWNER');
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('authorize', () => {
    it('should return 403 for unauthorized roles', () => {
      const req = mockRequest('STAFF', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'STAFF' };
      const res = mockResponse();

      authorize('OWNER', 'MANAGER')(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ error: 'Insufficient permissions' });
    });

    it('should allow OWNER role', async () => {
      const req = mockRequest('OWNER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'OWNER' };
      const res = mockResponse();

      await authorize('OWNER', 'MANAGER', 'STAFF')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER role', async () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      const res = mockResponse();

      await authorize('OWNER', 'MANAGER', 'STAFF')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('authorizeForEndpoint', () => {
    it('should allow STAFF only on GET to read-only endpoints', () => {
      const req = mockRequest('STAFF', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'STAFF' };
      req.method = 'GET';
      const res = mockResponse();

      authorizeForEndpoint('/api/products', 'GET')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny STAFF on POST to read-only endpoints', () => {
      const req = mockRequest('STAFF', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'STAFF' };
      req.method = 'POST';
      const res = mockResponse();

      authorizeForEndpoint('/api/products', 'POST')(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should deny MANAGER on /api/ai endpoints', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.path = '/api/ai/ask';
      const res = mockResponse();

      authorizeForEndpoint('/api/ai', 'POST')(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should deny MANAGER on /api/ai GET endpoints', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.path = '/api/ai/ask';
      req.method = 'GET';
      const res = mockResponse();

      authorizeForEndpoint('/api/ai', 'GET')(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should allow MANAGER on products endpoint (GET)', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'GET';
      req.path = '/api/products';
      const res = mockResponse();

      authorizeForEndpoint('/api/products', 'GET')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER on products endpoint (POST)', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'POST';
      req.path = '/api/products';
      const res = mockResponse();

      authorizeForEndpoint('/api/products', 'POST')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER on products endpoint (PUT)', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'PUT';
      req.path = '/api/products/123';
      const res = mockResponse();

      authorizeForEndpoint('/api/products', 'PUT')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER on DELETE products with matching businessId', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'DELETE';
      req.path = '/api/products/123';
      const res = mockResponse();

      authorizeForEndpoint('/api/products', 'DELETE')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER on sales endpoint', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'GET';
      req.path = '/api/sales';
      const res = mockResponse();

      authorizeForEndpoint('/api/sales', 'GET')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER on alerts endpoint', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'GET';
      req.path = '/api/alerts';
      const res = mockResponse();

      authorizeForEndpoint('/api/alerts', 'GET')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow OWNER on any endpoint including AI', () => {
      const req = mockRequest('OWNER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'OWNER' };
      req.method = 'DELETE';
      req.path = '/api/ai/ask';
      const res = mockResponse();

      authorizeForEndpoint('/api/ai', 'DELETE')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow MANAGER on dashboard stats with matching businessId', () => {
      const req = mockRequest('MANAGER', 'business-123') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'GET';
      req.path = '/api/dashboard/stats';
      const res = mockResponse();

      authorizeForEndpoint('/api/dashboard/stats', 'GET')(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny MANAGER on dashboard stats with mismatched businessId', () => {
      const req = mockRequest('MANAGER', 'business-456') as any;
      req.user = { id: 'user-123', businessId: 'business-123', role: 'MANAGER' };
      req.method = 'GET';
      req.path = '/api/dashboard/stats';
      const res = mockResponse();

      authorizeForEndpoint('/api/dashboard/stats', 'GET')(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(403);
    });
  });
});
