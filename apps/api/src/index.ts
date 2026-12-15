import express from 'express';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { errorMiddleware } from './middleware/error.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './swagger/index.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import saleRoutes from './routes/sales.js';
import alertRoutes from './routes/alerts.js';
import dashboardRoutes from './routes/dashboard.js';
import aiRoutes from './routes/ai.js';
import forecastRoutes from './routes/forecast.js';
import internalRoutes from './routes/internal.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.set('trust proxy', true);
app.use(cors());
app.use((compression() as unknown) as express.RequestHandler);
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});
app.use('/api/', limiter);

// Swagger docs (public access)
app.use('/api/docs', (swaggerUi.serve as unknown) as express.RequestHandler[]);
app.use('/api/docs', (swaggerUi.setup(swaggerSpec) as unknown) as express.RequestHandler);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/forecast', forecastRoutes);
app.use('/internal', internalRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware (must be last)
app.use((errorMiddleware as unknown) as express.ErrorRequestHandler);

app.listen(PORT, () => {
  console.log(`🚀 StockSenseAI API running on port ${PORT}`);
});
