import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('mail.host');
    const user = this.configService.get<string>('mail.user');

    if (host && user) {
      this.transporter = nodemailer.createTransport({
        host,
        port: this.configService.get<number>('mail.port') ?? 587,
        secure: false, // STARTTLS on port 587
        auth: {
          user,
          pass: this.configService.get<string>('mail.pass'),
        },
      });
    } else {
      this.logger.warn('Mail not configured — MAIL_HOST / MAIL_USER missing. Emails will be skipped.');
    }
  }

  async sendPasswordReset(to: string, name: string, resetLink: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`[DEV] Password reset link for ${to}: ${resetLink}`);
      return;
    }

    const from = this.configService.get<string>('mail.from');

    try {
      await this.transporter.sendMail({
        from,
        to,
        subject: 'إعادة تعيين كلمة المرور — ميزان الحفاظ',
        html: this.buildResetHtml(name, resetLink),
        text: `مرحباً ${name}،\n\nانقر على الرابط التالي لإعادة تعيين كلمة المرور (صالح 15 دقيقة):\n${resetLink}\n\nإذا لم تطلب إعادة التعيين، تجاهل هذه الرسالة.`,
      });

      this.logger.log(`Password reset email sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send password reset email to ${to}: ${(error as Error).message}`);
      throw error;
    }
  }

  private buildResetHtml(name: string, resetLink: string): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>إعادة تعيين كلمة المرور</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#1a1a2e;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">ميزان الحفاظ</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 32px;">
              <p style="margin:0 0 12px;font-size:16px;color:#111827;">مرحباً ${name}،</p>
              <p style="margin:0 0 28px;font-size:15px;color:#374151;line-height:1.7;">
                تلقّينا طلباً لإعادة تعيين كلمة المرور لحسابك. انقر على الزر أدناه لاختيار كلمة مرور جديدة.
              </p>

              <div style="text-align:center;margin-bottom:28px;">
                <a href="${resetLink}"
                   style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:14px 36px;border-radius:8px;">
                  إعادة تعيين كلمة المرور
                </a>
              </div>

              <p style="margin:0 0 8px;font-size:13px;color:#6b7280;">
                ⏱ هذا الرابط صالح لمدة <strong>15 دقيقة</strong> فقط.
              </p>
              <p style="margin:0;font-size:13px;color:#6b7280;">
                إذا لم تطلب إعادة التعيين، يمكنك تجاهل هذه الرسالة بأمان — لن يتغير شيء.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:20px 32px;text-align:center;border-top:1px solid #e5e7eb;">
              <p style="margin:0;font-size:12px;color:#9ca3af;">ميزان الحفاظ &mdash; mizanalhofaz.com</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}
