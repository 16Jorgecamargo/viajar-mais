export type CsvValue = string | number | null | undefined;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvValue;
}

const SEPARATOR = ';';
const LINE_BREAK = '\r\n';
const BYTE_ORDER_MARK = '﻿';

const centsFormatter = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatCentsBr(cents: number): string {
  return centsFormatter.format((Math.trunc(Number(cents) || 0)) / 100);
}

export function formatDateBr(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatDateTimeBr(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '';
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  return dateTimeFormatter.format(parsed).replace(',', '');
}

function neutralizeFormula(text: string): string {
  if (/^[=+@\t\r]/.test(text)) return `'${text}`;
  if (text.startsWith('-') && !/^-\d{1,3}(\.\d{3})*(,\d+)?$/.test(text) && !/^-\d+(,\d+)?$/.test(text)) return `'${text}`;
  return text;
}

export function escapeCsvField(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'number' ? String(value) : neutralizeFormula(value);
  if (/[;"\r\n]/.test(text) || text !== text.trim()) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const header = columns.map((column) => escapeCsvField(column.header)).join(SEPARATOR);
  const lines = rows.map((row) => columns.map((column) => escapeCsvField(column.value(row))).join(SEPARATOR));
  return BYTE_ORDER_MARK + [header, ...lines].join(LINE_BREAK) + LINE_BREAK;
}
