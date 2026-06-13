import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: false, collection: 'page_views' })
export class PageView {
  @Prop({ type: Date, default: Date.now, index: true })
  visitedAt!: Date;

  @Prop({ type: String, default: null })
  path?: string | null;

  @Prop({ type: String, default: null, index: true })
  country?: string | null;
}

export type PageViewDocument = PageView & Document;
export const PageViewSchema = SchemaFactory.createForClass(PageView);

// Auto-delete after 35 days — keeps storage minimal
PageViewSchema.index({ visitedAt: 1 }, { expireAfterSeconds: 35 * 24 * 60 * 60 });
