import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // createApplicationContext = no HTTP server, just DI lifecycle
  const app = await NestFactory.createApplicationContext(AppModule);
  // eslint-disable-next-line no-console
  console.log('chat-worker started');
  // keep process alive
  await app.init();
}
bootstrap();
