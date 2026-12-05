import { describe, it, expect } from 'vitest';
import {
  AppError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ValidationError,
  InternalError,
} from '../../lib/errors';

describe('error utilities', () => {
  it('should create AppError with correct properties', () => {
    const error = new AppError(404, 'Not Found');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('Not Found');
    expect(error.isOperational).toBe(true);
  });

  it('should create NotFoundError', () => {
    const error = NotFoundError('Product');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('Product not found');
  });

  it('should create UnauthorizedError', () => {
    const error = UnauthorizedError();
    expect(error.statusCode).toBe(401);
    expect(error.message).toBe('Unauthorized');
  });

  it('should create UnauthorizedError with custom message', () => {
    const error = UnauthorizedError('Invalid credentials');
    expect(error.statusCode).toBe(401);
    expect(error.message).toBe('Invalid credentials');
  });

  it('should create ForbiddenError', () => {
    const error = ForbiddenError();
    expect(error.statusCode).toBe(403);
    expect(error.message).toBe('Forbidden');
  });

  it('should create ValidationError', () => {
    const error = ValidationError('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Invalid input');
  });

  it('should create InternalError', () => {
    const error = InternalError();
    expect(error.statusCode).toBe(500);
    expect(error.message).toBe('Internal server error');
  });
});
