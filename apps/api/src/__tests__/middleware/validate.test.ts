import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validate } from '../../middleware/validate';
import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

const mockRequest = (body: any) => ({ body } as Request);
const mockResponse = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};
const mockNext = vi.fn() as NextFunction;

describe('validate middleware', () => {
  const schema = z.object({
    name: z.string().min(1),
    price: z.number().positive(),
  });

  it('should pass valid data and call next', () => {
    const req = mockRequest({ name: 'Product', price: 10 });
    const res = mockResponse();

    validate(schema)(req, res, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return 400 for invalid data', () => {
    const req = mockRequest({ name: '', price: -5 });
    const res = mockResponse();

    validate(schema)(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalled();
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should handle query parameter validation', () => {
    const schema = z.object({
      page: z.number().int().positive().optional(),
    });

    const req = mockRequest({ page: 'invalid' }) as any;
    req.query = { page: 'invalid' };
    const res = mockResponse();

    validate(schema, 'query')(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});
