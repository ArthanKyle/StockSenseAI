import { describe, it, expect, vi, type Mock } from 'vitest';
import { asyncHandler } from '../../middleware/asyncHandler';
import { Request, Response, NextFunction } from 'express';

const mockRequest = {} as Request;
const mockResponse = {} as Response;
const mockNext = vi.fn() as unknown as NextFunction;

describe('asyncHandler', () => {
  it('should wrap async function and call next on error', async () => {
    const asyncFn = async (req: Request, res: Response, next: NextFunction) => {
      throw new Error('Async error');
    };

    const wrapped = asyncHandler(asyncFn);
    await wrapped(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalled();
    const err = mockNext.mock.calls[0][0] as Error;
    expect(err.message).toBe('Async error');
  });

  it('should handle sync function without issues', () => {
    const syncFn = (req: Request, res: Response, next: NextFunction) => {
      next();
    };

    const wrapped = asyncHandler(syncFn);
    const result = wrapped(mockRequest, mockResponse, mockNext);
    
    expect(result).toBeUndefined();
    expect(mockNext).toHaveBeenCalled();
  });
});
