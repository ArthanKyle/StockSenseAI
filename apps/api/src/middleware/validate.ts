import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

export function validate<T>(
  schema: z.ZodType<T>,
  source: 'body' | 'query' | 'params' = 'body'
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const errors = result.error.flatten();
      return res.status(400).json({ error: errors });
    }

    req[source] = result.data;
    next();
  };
}
