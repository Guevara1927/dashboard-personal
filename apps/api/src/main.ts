import 'reflect-metadata';
import './config/load-dotenv';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import { AppModule } from './app.module';
import { loadEnv } from './config/env';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const env = loadEnv();

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ trustProxy: true, bodyLimit: 5 * 1024 * 1024 }),
    { bufferLogs: true },
  );

  // --- Seguridad de cabeceras (stack.md §3) ---
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (app as any).register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  // --- Subida de archivos ---
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (app as any).register(multipart, {
    limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 5 },
  });

  app.enableCors({
    origin: env.CORS_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerCfg = new DocumentBuilder()
    .setTitle('Dashboard Personal — API')
    .setDescription('Tareas de trabajo, universidad y personales, agenda, pomodoro, recursos y wikiper.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerCfg));

  await app.listen(env.API_PORT, env.API_HOST);
  Logger.log(`API escuchando en http://${env.API_HOST}:${env.API_PORT}/api  (docs: /docs)`, 'Bootstrap');
}

void bootstrap();
