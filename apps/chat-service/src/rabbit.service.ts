import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import amqp from 'amqplib';

type PublishPayload = Record<string, any>;

@Injectable()
export class RabbitService implements OnModuleInit, OnModuleDestroy {
  private conn: any;
  private ch: any;

  private url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
  private exchange = process.env.RABBITMQ_EXCHANGE || 'chat.exchange';
  private queue = process.env.RABBITMQ_QUEUE || 'chat.message.created';
  private dlx = process.env.RABBITMQ_DLX || 'chat.dlx';
  private dlq = process.env.RABBITMQ_DLQ || 'chat.message.created.dlq';

  async onModuleInit() {
    this.conn = await amqp.connect(this.url);
    this.ch = await this.conn.createChannel();

    await this.ch.assertExchange(this.exchange, 'topic', { durable: true });

    // DLX + DLQ
    await this.ch.assertExchange(this.dlx, 'topic', { durable: true });
    await this.ch.assertQueue(this.dlq, { durable: true });
    await this.ch.bindQueue(this.dlq, this.dlx, this.queue);

    // main queue (with DLX)
    await this.ch.assertQueue(this.queue, {
      durable: true,
      deadLetterExchange: this.dlx,
      deadLetterRoutingKey: this.queue,
    });

    await this.ch.bindQueue(this.queue, this.exchange, this.queue);
  }

  async publish(routingKey: string, payload: PublishPayload) {
    const body = Buffer.from(JSON.stringify(payload));
    const ok = this.ch.publish(this.exchange, routingKey, body, {
      persistent: true,
      contentType: 'application/json',
    });
    if (!ok) console.warn('Rabbit publish backpressure');
  }

  async onModuleDestroy() {
    try {
      await this.ch?.close();
    } catch {}
    try {
      await this.conn?.close();
    } catch {}
  }
}
