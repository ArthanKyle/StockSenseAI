export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const NotFoundError = (resource: string) =>
  new AppError(404, `${resource} not found`);

export const UnauthorizedError = (message = 'Unauthorized') =>
  new AppError(401, message);

export const ForbiddenError = (message = 'Forbidden') =>
  new AppError(403, message);

export const ValidationError = (message: string) =>
  new AppError(400, message);

export const InternalError = (message = 'Internal server error') =>
  new AppError(500, message);
