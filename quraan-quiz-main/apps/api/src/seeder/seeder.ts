import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SeederModule } from './seeder.module';
import { SeederService } from './seeder.service';

async function bootstrap() {
  const logger = new Logger('Seeder');
  const app = await NestFactory.createApplicationContext(SeederModule);

  try {
    const seederService = app.get(SeederService);
    await seederService.run();
    await app.close();
    process.exit(0);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown seeder error';
    const stack = error instanceof Error ? error.stack : undefined;
    logger.error(message, stack);
    await app.close();
    process.exit(1);
  }
}

bootstrap();
