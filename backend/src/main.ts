import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

// Load .env native di Node 24 tanpa library tambahan
try {
  process.loadEnvFile();
} catch {
  // Abaikan jika .env tidak ada (misal via env container/OS)
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS untuk Next.js Frontend
  app.enableCors();

  // Validasi otomatis payload request DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const port = process.env.PORT ?? 5000;
  await app.listen(port);
  console.log(`🚀 Backend E-Parking running on: http://localhost:${port}`);
}
void bootstrap();
