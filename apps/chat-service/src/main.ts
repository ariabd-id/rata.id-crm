import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(
    process.env.CHAT_PORT ? Number(process.env.CHAT_PORT) : 3002,
  );
  // eslint-disable-next-line no-console
  console.log(`chat-service listening on ${await app.getUrl()}`);
}
bootstrap();
