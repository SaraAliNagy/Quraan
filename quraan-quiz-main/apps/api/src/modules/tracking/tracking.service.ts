import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PageView, PageViewDocument } from './schemas/page-view.schema';

@Injectable()
export class TrackingService {
  constructor(
    @InjectModel(PageView.name)
    private readonly pageViewModel: Model<PageViewDocument>,
  ) {}

  async recordVisit(ip?: string, path?: string): Promise<void> {
    const country = await this.countryFromIp(ip);
    await this.pageViewModel.create({
      visitedAt: new Date(),
      path: path ?? null,
      country,
    });
  }

  /**
   * Resolve ISO 3166-1 alpha-2 country code from an IP address using ip-api.com.
   * Fire-and-forget: returns null on any error, private IP, or timeout.
   */
  private async countryFromIp(ip?: string): Promise<string | null> {
    if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('172.') || ip.startsWith('10.') || ip.startsWith('192.168.')) {
      return null;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const data = (await res.json()) as { countryCode?: string };
      return data.countryCode ?? null;
    } catch {
      return null;
    }
  }
}
