import { Pipe, PipeTransform } from '@angular/core';
import { formatDate, formatDateTime } from '../utils/date.utils';

export type AppDateFormat = 'date' | 'datetime';

@Pipe({
  name: 'appDate',
  standalone: true,
  pure: true
})
export class AppDatePipe implements PipeTransform {
  transform(
    value?: string | Date | null,
    format: AppDateFormat = 'date',
    fallback = '—'
  ): string {
    return format === 'datetime'
      ? formatDateTime(value, fallback)
      : formatDate(value, fallback);
  }
}
