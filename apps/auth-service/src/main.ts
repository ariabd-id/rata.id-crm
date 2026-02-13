import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(
    process.env.AUTH_PORT ? Number(process.env.AUTH_PORT) : 3001,
  );
  // eslint-disable-next-line no-console
  console.log(`auth-service listening on ${await app.getUrl()}`);
}
bootstrap();
