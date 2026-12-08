# 📊 StockSenseAI

[![CI](https://github.com/ArthanKyle/StockSenseAI/actions/workflows/ci.yml/badge.svg)](https://github.com/ArthanKyle/StockSenseAI/actions/workflows/ci.yml)

AI-Powered Inventory Intelligence Platform for Small & Medium Businesses

## 📖 Overview

StockSenseAI is a multi-tenant AI-driven inventory management system that helps SMEs optimize stock levels, predict demand, and prevent stockouts through AI-powered insights and automated alerts.

### 💡 Problem Solved

Small businesses often suffer from:
- **Overstock** → wasted capital and storage
- **Stockouts** → lost sales and customers
- **Poor forecasting** → inefficient inventory planning
- **Lack of insights** → reactive instead of proactive decisions

### ✅ Solution

StockSenseAI provides:
- 🤖 AI-powered demand prediction
- 🔮 7-day demand forecasts with confidence scores
- ⚡ Real-time low stock and slow-moving alerts
- 📈 Natural language business insights via Mastra agents
- 🔒 Multi-tenant architecture with role-based access

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                        │
│                   http://localhost:5173                     │
└───────────────┬─────────────────────────────────────────────┘
                │
                ↓
┌─────────────────────────────────────────────────────────────┐
│                   Backend API (Express)                     │
│                   http://localhost:5000                     │
│  ┌──────────┬──────────┬──────────┬──────────────────────┐  │
│  │   Auth   │ Products │  Sales   │ Alerts/Dashboard/API │  │
│  └──────────┴──────────┴──────────┴──────────────────────┘  │
└────────────┬─────────────────────┬──────────────────────────┘
             │                     │
             ↓                     ↓
┌──────────────────┐   ┌──────────────────┐
│    PostgreSQL    │   │     Redis        │
│    (Database)    │   │    (Caching)     │
└──────────────────┘   └──────────────────┘
             │
             ↓
┌─────────────────────────────────────────────────────────────┐
│              Background Worker (node-cron)                  │
│         (Alerts, Forecasts, Monitoring)                     │
└─────────────┬───────────────────────────────────────────────┘
              │
              ↓
┌─────────────────────────────────────────────────────────────┐
│           ML Service (Python/FastAPI)                       │
│           http://localhost:8000                             │
│           (Demand Forecasting)                              │
└─────────────┬───────────────────────────────────────────────┘
              │
              ↓
┌─────────────────────────────────────────────────────────────┐
│              Mastra AI Agent                                │
│              http://localhost:4111                          │
│           (Inventory Analysis & Insights)                   │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Tech Stack

### Frontend
- React 19 + TypeScript 5
- Vite 6 (build tool)
- Zustand 5 (state management)
- Recharts (charts)
- Lucide React (icons)
- react-router-dom (routing)

### Backend
- Node.js 22.13.0+
- Express 4.21.2
- TypeScript 5
- Prisma 6 (ORM)
- PostgreSQL 16
- Redis 7
- Pino (logging)
- Zod (validation)

### ML Service
- Python 3.9+
- FastAPI
- Pydantic v2
- NumPy
- uvicorn

### AI Layer
- Mastra 1.17.0
- OpenAI GPT-4

### Infrastructure
- Docker + Docker Compose
- node-cron (workers)

## 📁 Project Structure

```
StockSenseAI/
├── apps/
│   ├── api/              # Express backend (TypeScript)
│   │   ├── prisma/       # Database schema
│   │   └── src/
│   │       ├── routes/   # API endpoints
│   │       ├── middleware/ # Auth, cache, validation
│   │       ├── lib/      # Utilities
│   │       ├── index.ts  # Main server
│   │       └── worker.ts # Background jobs
│   ├── dashboard/        # React frontend (Vite + TypeScript)
│   │   └── src/
│   │       ├── pages/    # React pages
│   │       ├── components/ # React components
│   │       ├── stores/   # Zustand stores
│   │       ├── hooks/    # Custom hooks
│   │       ├── config/   # Config files
│   │       └── main.tsx
│   └── ml-service/       # Python forecasting service (FastAPI)
├── src/mastra/           # Mastra AI agents & tools
│   ├── agents/           # Inventory analyst agent
│   └── tools/            # API client and tools
├── docs/                 # Project documentation
├── .github/workflows/    # CI/CD pipeline
├── docker-compose.yml    # Local infrastructure
└── package.json          # Root dependencies
```

## 🚀 Quick Start

### Prerequisites

- Node.js >= 22.13.0
- Python >= 3.9
- Docker & Docker Compose
- Git

### 5-Minute Setup

1. **Clone and Navigate**

   ```bash
   git clone https://github.com/ArthanKyle/StockSenseAI.git
   cd StockSenseAI
   ```

2. **Start Databases**

   ```bash
   docker compose up -d
   ```

3. **Setup Backend API**

   ```bash
   cd apps/api
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   cd ../..
   ```

4. **Setup ML Service**

   ```bash
   cd apps/ml-service
   pip install -r requirements.txt
   cd ../..
   ```

5. **Setup Frontend**

   ```bash
   cd apps/dashboard
   npm install
   cd ../..
   ```

### Running the Application

You can launch all services automatically with `./start-dev.sh` (Linux/macOS) or `start-dev.bat` (Windows), or open 4 terminals manually:

**Terminal 1: API Server**
```bash
cd apps/api
npm run dev
```
✅ API running on http://localhost:5000

**Terminal 2: ML Service**
```bash
cd apps/ml-service
uvicorn main:app --reload --port 8000
```
✅ ML Service running on http://localhost:8000

**Terminal 3: Frontend**
```bash
cd apps/dashboard
npm run dev
```
✅ Frontend running on http://localhost:5173

**Terminal 4: Worker**
```bash
cd apps/api
npm run worker
```
✅ Background jobs running

## 🔑 Environment Variables

### Root `.env`
```env
OPENAI_API_KEY=your-openai-api-key
```

### apps/api/.env
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/inventory"
REDIS_URL="redis://localhost:6379"
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=5000
NODE_ENV=development
MASTRA_API_URL=http://localhost:4111
ML_SERVICE_URL=http://localhost:8000
```

### apps/dashboard/.env
```env
VITE_API_URL=http://localhost:5000
```

## 🌐 URLs

| Service       | URL                   | Description        |
| ------------- | --------------------- | ------------------ |
| Frontend      | http://localhost:5173 | React dashboard    |
| API           | http://localhost:5000 | Express backend    |
| ML Service    | http://localhost:8000 | Python forecasting |
| Mastra        | http://localhost:4111 | AI agent (Mastra Studio) |
| Prisma Studio | http://localhost:5555 | Database viewer    |

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Lint check
npm run lint

# Type check
npm run typecheck

# Build
npm run build

# Full validation
npm run validate
```

## 📚 Documentation

See the [`docs/`](./docs/) folder for detailed documentation:

- **[API.md](./docs/API.md)** - Complete API reference
- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** - System architecture and design
- **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)** - Production deployment guide
- **[ML_MODEL_SPECS.md](./docs/ML_MODEL_SPECS.md)** - ML model specifications
- **[TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md)** - Common issues and solutions

## 🎯 Core Features

### Multi-Tenant System
- Business-level data isolation
- Role-based access control (Owner, Manager, Staff)

### Inventory Management
- Product CRUD operations
- Stock tracking with inventory logs
- Low-stock thresholds and alerts

### Sales Tracking
- Transaction recording
- Automatic stock updates
- Revenue tracking and analytics

### AI Decision Engine (Mastra)
- Inventory Analyst Agent
- Natural language business insights
- Restock recommendations

### Forecasting
- 7-day demand prediction
- Moving average algorithm
- Confidence scoring

### Alerts System
- Low stock alerts
- Slow-moving product alerts
- Demand spike detection

### Redis Caching
- Dashboard statistics caching
- Product listing caching
- Alert caching
- AI response optimization

## 🔄 Development Workflow

1. **Setup** → Follow the [Quick Start](#-quick-start) instructions above
2. **Develop** → Make changes in the appropriate service
3. **Test** → Run tests locally: `npm test`
4. **Lint & Typecheck** → `npm run lint && npm run typecheck`
5. **Commit** → Follow [CONTRIBUTING.md](./CONTRIBUTING.md)
6. **Deploy** → Follow [DEPLOYMENT.md](./docs/DEPLOYMENT.md)

## 📦 What's Built

### ✅ Complete
- User authentication (JWT)
- Product management (CRUD)
- Sales tracking with inventory updates
- Alert system (low stock, slow-moving)
- Dashboard analytics
- Background workers (alerts, forecasts)
- ML forecasting service
- Mastra AI agent & inventory tools
- Database schema (PostgreSQL + Prisma)
- Redis caching
- Rate limiting & CORS
- All API endpoints
- Frontend UI (React)

### ⚠️ Configuration Needed
- OpenAI API key for AI agent
- Production environment variables
- Production database configuration

### 🚧 Future Enhancements
- Advanced ML models (Prophet, LSTM)
- Real-time WebSocket updates
- Web scraping for competitor pricing
- Mobile app
- Auto purchase orders
- Email notifications

## 📊 Project Status

**Current Status:** ✅ Development Ready

**Production Readiness:** ⚠️ Needs Configuration

## 🤝 Contributing

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for guidelines.

## 📝 License

MIT License

## 👤 Author

**Arthan Kyle Ydeo**  
Software Developer | System Architect

---

**Built with:** React, Express, Prisma, PostgreSQL, Redis, FastAPI, Mastra, OpenAI
