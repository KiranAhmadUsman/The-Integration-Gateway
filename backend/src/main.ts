import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ApiErrorFilter } from './common/errors/api-error.filter';

async function bootstrap() {
  if (process.env.WORKER_ONLY === 'true') {
    await NestFactory.createApplicationContext(AppModule);
    console.log('Worker process started');
    return;
  }

  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalFilters(new ApiErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
