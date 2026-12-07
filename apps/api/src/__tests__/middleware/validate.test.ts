import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validate } from '../../middleware/validate';
import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

const mockRequest = (body: Record<string, unknown>, query: Record<string, string> = {}) => {
  const req = { body, query } as unknown as Request;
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

    const req = mockRequest({}, { page: 'invalid' });
    const res = mockResponse();

    validate(schema, 'query')(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});
