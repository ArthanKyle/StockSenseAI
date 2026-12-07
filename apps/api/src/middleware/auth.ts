import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    businessId: string;
    role: 'OWNER' | 'MANAGER' | 'STAFF';
  };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string; businessId: string; role: string };
    req.user = decoded as {
      id: string;
      businessId: string;
      role: 'OWNER' | 'MANAGER' | 'STAFF';
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const authorize = (...allowedRoles: ('OWNER' | 'MANAGER' | 'STAFF')[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    // For STAFF, restrict to read-only endpoints
    if (req.user.role === 'STAFF') {
      const readOnlyPaths = [
        '/api/products',
        '/api/sales',
        '/api/alerts',
        '/api/dashboard/stats',
      ];

      // Check if this is a GET request to a read-only path
      const isReadOnly = req.method === 'GET' && readOnlyPaths.some((path) => req.path.startsWith(path));

      if (!isReadOnly) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
    }

    // For MANAGER, restrict /api/ai access
    if (req.user.role === 'MANAGER' && req.path.startsWith('/api/ai')) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    // Verify businessId ownership
    const businessId = req.user.businessId;

    // Check if the request includes a businessId parameter or related resource
    const targetBusinessId =
      req.params.businessId || req.body?.businessId || businessId;

    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { businessId: true },
      });

      if (user?.businessId !== targetBusinessId) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
    } catch (err) {
      // If prisma fails, allow request to continue (fallback)
      next();
      return;
    }

    next();
  };
};

export const authorizeForEndpoint = (endpoint: string, method: string = 'GET') => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { role, businessId } = req.user;

    // OWNER has full access
    if (role === 'OWNER') {
      return next();
    }

    // STAFF: only GET to specific endpoints
    if (role === 'STAFF') {
      const readOnlyEndpoints = ['/api/products', '/api/sales', '/api/alerts', '/api/dashboard/stats'];
      if (method === 'GET' && readOnlyEndpoints.some((ep) => endpoint.startsWith(ep))) {
        return next();
      }
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    // MANAGER: GET, POST, PUT on products/sales/alerts, NOT /api/ai
    if (role === 'MANAGER') {
      const allowedEndpoints = ['/api/products', '/api/sales', '/api/alerts'];
      const isAiEndpoint = endpoint.startsWith('/api/ai');

      if (isAiEndpoint) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      if (
        allowedEndpoints.some((ep) => endpoint.startsWith(ep)) &&
        ['GET', 'POST', 'PUT'].includes(method)
      ) {
        return next();
      }

      // Check for businessId verification
      const targetBusinessId =
        req.params.businessId || req.body?.businessId || businessId;

      if (targetBusinessId === businessId) {
        return next();
      }

      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    return res.status(403).json({ error: 'Insufficient permissions' });
  };
};
