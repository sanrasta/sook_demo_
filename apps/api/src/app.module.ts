import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProductsService } from './products/products.service';
import { EventsGateway } from './events/events.gateway';
import { ProductsController } from './products/products.controller';

import { AiService } from './ai/ai.service';

@Module({
  imports: [],
  controllers: [AppController, ProductsController],
  providers: [AppService, ProductsService, EventsGateway, AiService],
})
export class AppModule { }
