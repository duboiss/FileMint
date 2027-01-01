import { formatFileSize } from '../../store/helpers';
import type { Language } from '../../i18n/types';

export function fileSize(bytes: number, language: Language) {
  const label = formatFileSize(bytes, language);
  return language === 'en' ? label : label.replace('.', ',');
}
