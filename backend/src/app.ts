import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './modules/auth/auth.routes';
import tasksRoutes from './modules/tasks/tasks.routes';
import adminRoutes from './modules/admin/admin.routes';
import { healthCheck } from './modules/health/health.controller';

const app = express();

// ─── Security Middleware ───
app.use(helmet());
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-Cache'],
}));

// ─── Body Parsing ───
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Request Logging ───
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─── Swagger Documentation ───
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'PrimeTrade Task API',
      version: '1.0.0',
      description: 'Production-grade REST API with JWT authentication, RBAC, Redis caching, and full Task CRUD',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/modules/**/*.routes.ts', './src/modules/**/*.controller.ts'],
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'PrimeTrade Task API — Docs',
}));

// ─── Root Route ───
app.get('/', (_req, res) => {
  res.json({
    name: 'PrimeTrade Task API',
    version: '1.0.0',
    docs: '/api/docs',
    health: '/api/v1/health',
    endpoints: {
      auth: '/api/v1/auth',
      tasks: '/api/v1/tasks',
      admin: '/api/v1/admin',
    },
  });
});

// ─── Routes ───
app.use('/api/v1/health', healthCheck);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tasks', tasksRoutes);
app.use('/api/v1/admin', adminRoutes);

// ─── Error Handler (must be last) ───
app.use(errorHandler);

export default app;
