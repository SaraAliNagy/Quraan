import { Injectable } from '@nestjs/common';
import { RequestContextService } from '../context/request-context.service';
import {
  DEFAULT_LANGUAGE,
  SupportedLanguage,
  SUPPORTED_LANGUAGES,
  TranslationParams,
} from './types';
import { arMessages } from './locales/ar';
import { enMessages, TranslationKey } from './locales/en';

type TranslationDictionary = Record<TranslationKey, string>;

@Injectable()
export class LocalizationService {
  private static readonly dictionaries: Record<
    SupportedLanguage,
    TranslationDictionary
  > = {
    en: enMessages,
    ar: arMessages,
  };

  static resolveLanguage(
    languageHeader?: string | string[] | null,
  ): SupportedLanguage {
    const rawValue = Array.isArray(languageHeader)
      ? languageHeader[0]
      : languageHeader;
    const normalized = rawValue?.toLowerCase().trim();

    if (
      normalized &&
      (SUPPORTED_LANGUAGES as readonly string[]).includes(normalized)
    ) {
      return normalized as SupportedLanguage;
    }

    return DEFAULT_LANGUAGE;
  }

  static getCurrentLanguage(): SupportedLanguage {
    return RequestContextService.getLanguage();
  }

  static isMessageKey(value: string): value is TranslationKey {
    return Object.prototype.hasOwnProperty.call(enMessages, value);
  }

  static t(
    key: TranslationKey,
    params?: TranslationParams,
    language: SupportedLanguage = this.getCurrentLanguage(),
  ): string {
    const localized =
      this.dictionaries[language]?.[key] ?? this.dictionaries.en[key] ?? key;
    return this.interpolate(localized, params);
  }

  static translate(
    messageOrKey: string,
    params?: TranslationParams,
    language: SupportedLanguage = this.getCurrentLanguage(),
  ): string {
    if (this.isMessageKey(messageOrKey)) {
      return this.t(messageOrKey, params, language);
    }

    return this.interpolate(messageOrKey, params);
  }

  private static interpolate(
    template: string,
    params?: TranslationParams,
  ): string {
    if (!params) {
      return template;
    }

    return template.replace(/\{(\w+)\}/g, (match, key: string) => {
      if (params[key] === undefined || params[key] === null) {
        return match;
      }
      return String(params[key]);
    });
  }
}
