import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../lib/redis.js';
import logger from '../lib/logger.js';

const DEFAULT_TTL = 300; // 300 seconds (5 minutes)
const MAX_FAILURES = 3;
const TIMEOUT_MS = 2000;

interface CacheContext {
  businessId: string;
  httpMethod: string;
  path: string;
  query: { [key: string]: string | string[] | undefined };
}

function getCacheKey(context: CacheContext): string {
  const sortedQuery = Object.entries(context.query)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value ?? ''))}`)
    .join('&');

  return `cache:${context.businessId}:${context.httpMethod}:${context.path}:${sortedQuery}`;
}

let redisFailureCount = 0;

type CacheResult<T> = { type: 'cache' | 'database'; data: T };

async function* cacheGenerator<T>(
  context: CacheContext,
  ttl: number = DEFAULT_TTL,
  fetchFromDB: () => Promise<T>
): AsyncGenerator<never, CacheResult<T>, unknown> {
  const cacheKey = getCacheKey(context);

  // Try to get from cache
  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      logger.info({ cacheKey, ttl }, 'Cache hit');
      return { type: 'cache', data: JSON.parse(cached) as T };
    }
  } catch (err) {
    redisFailureCount++;
    logger.warn({ err, failures: redisFailureCount }, 'Redis cache read failed');
  }

  // Cache miss - fetch from database
  const data = await fetchFromDB();

  // Cache the result
  try {
    await redisClient.setEx(cacheKey, ttl, JSON.stringify(data));
    redisFailureCount = 0; // Reset failure count on success
    logger.info({ cacheKey, ttl }, 'Cache miss - stored in Redis');
  } catch (err) {
    redisFailureCount++;
    logger.warn({ err, failures: redisFailureCount }, 'Redis cache write failed');
  }

  return { type: 'database', data };
}

export async function cacheMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Only cache GET requests
  if (req.method !== 'GET') {
    next();
    return;
  }

  // Extract context
  const user = (req as any).user;
  if (!user?.businessId) {
    next();
    return;
  }

  const context: CacheContext = {
    businessId: user.businessId,
    httpMethod: req.method,
    path: req.path,
    query: req.query as CacheContext['query'],
  };

  // Set cache headers
  res.setHeader('X-Cache-Status', 'Miss');

  // Use an async function instead of async generator for simplicity
  const result = await (async (): Promise<CacheResult<any>> => {
    const cacheKey = getCacheKey(context);

    // Try to get from cache
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        logger.info({ cacheKey, ttl: DEFAULT_TTL }, 'Cache hit');
        return { type: 'cache', data: JSON.parse(cached) };
      }
    } catch (err) {
      redisFailureCount++;
      logger.warn({ err, failures: redisFailureCount }, 'Redis cache read failed');
    }

    // Cache miss - fetch from database
    // Store original json method
    const originalJson = res.json.bind(res);

    // Wrap json to capture response
    let responseBody: any = null;
    res.json = (body: any) => {
      responseBody = body;
      return originalJson(body);
    };

    next();

    // After next(), check if response was sent
    if (!res.writableEnded) {
      res.json(responseBody);
    }

    // Cache the result
    try {
      await redisClient.setEx(cacheKey, DEFAULT_TTL, JSON.stringify(responseBody));
      redisFailureCount = 0;
      logger.info({ cacheKey, ttl: DEFAULT_TTL }, 'Cache miss - stored in Redis');
    } catch (err) {
      redisFailureCount++;
      logger.warn({ err, failures: redisFailureCount }, 'Redis cache write failed');
    }

    return { type: 'database', data: responseBody };
  })();

  if (result.type === 'cache') {
    res.setHeader('X-Cache-Status', 'Hit');
    res.json(result.data);
  }
}

export async function invalidateCache(businessId: string, path: string) {
  try {
    // Invalidate cache for specific businessId and path patterns
    const pattern = `cache:${businessId}:*:${path}:*`;
    
    // Redis SCAN is not available in node-redis, so we delete by exact keys
    // For now, delete keys matching the pattern by iterating
    const keys = await redisClient.keys(`cache:${businessId}:*:${path}:*`);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.info({ keys, businessId, path }, 'Cache invalidated');
    }
  } catch (err) {
    logger.error({ err, businessId, path }, 'Cache invalidation failed');
  }
}
