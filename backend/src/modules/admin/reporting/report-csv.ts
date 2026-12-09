import { FinancialReportRow, ReservationReportRow } from '@viajar/contracts';
import { buildCsv, CsvColumn, formatCentsBr, formatDateBr, formatDateTimeBr } from './csv';

const reservationStatusLabels: Record<string, string> = {
  pending_payment: 'Aguardando pagamento',
  confirmed: 'Confirmada',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};

const reservationKindLabels: Record<string, string> = {
  lodging: 'Hospedagem',
  experience: 'Experiência',
};

const paymentTypeLabels: Record<string, string> = {
  charge: 'Cobrança',
  refund: 'Reembolso',
};

const paymentMethodLabels: Record<string, string> = {
  demo_card: 'Cartão (demonstração)',
  demo_pix: 'Pix (demonstração)',
  demo_boleto: 'Boleto (demonstração)',
};

const paymentStatusLabels: Record<string, string> = {
  approved: 'Aprovado',
  declined: 'Recusado',
  refunded: 'Reembolsado',
};

function formatServiceDate(row: ReservationReportRow): string {
  if (!row.serviceDate) return '';
  return row.kind === 'lodging' ? formatDateBr(row.serviceDate) : formatDateTimeBr(row.serviceDate);
}

function reservationColumns(includeGuestEmail: boolean): CsvColumn<ReservationReportRow>[] {
  const columns: CsvColumn<ReservationReportRow>[] = [
    { header: 'Código', value: (row) => row.code },
    { header: 'Tipo', value: (row) => reservationKindLabels[row.kind] ?? row.kind },
    { header: 'Status', value: (row) => reservationStatusLabels[row.status] ?? row.status },
    { header: 'Anúncio', value: (row) => row.listingName },
    { header: 'Parceiro', value: (row) => row.partnerName },
    { header: 'Cliente', value: (row) => row.guestName },
  ];
  if (includeGuestEmail) columns.push({ header: 'E-mail', value: (row) => row.guestEmail });
  columns.push(
    { header: 'Data do serviço', value: formatServiceDate },
    { header: 'Saída', value: (row) => formatDateBr(row.checkOut) },
    { header: 'Pessoas', value: (row) => row.guests },
    { header: 'Total (R$)', value: (row) => formatCentsBr(row.totalCents) },
    { header: 'Reembolso (R$)', value: (row) => formatCentsBr(row.refundCents) },
    { header: 'Criada em', value: (row) => formatDateTimeBr(row.createdAt) },
  );
  return columns;
}

const financialColumns: CsvColumn<FinancialReportRow>[] = [
  { header: 'Referência', value: (row) => row.reference },
  { header: 'Reserva', value: (row) => row.reservationCode },
  { header: 'Anúncio', value: (row) => row.listingName },
  { header: 'Tipo', value: (row) => paymentTypeLabels[row.type] ?? row.type },
  { header: 'Método', value: (row) => paymentMethodLabels[row.method] ?? row.method },
  { header: 'Status', value: (row) => paymentStatusLabels[row.status] ?? row.status },
  { header: 'Valor (R$)', value: (row) => formatCentsBr(row.amountCents) },
  { header: 'Processado em', value: (row) => formatDateTimeBr(row.processedAt) },
];

export function reservationReportCsv(rows: ReservationReportRow[], includeGuestEmail: boolean): string {
  return buildCsv(reservationColumns(includeGuestEmail), rows);
}

export function financialReportCsv(rows: FinancialReportRow[]): string {
  return buildCsv(financialColumns, rows);
}

export function csvFileName(prefix: string, from: string, to: string): string {
  return `${prefix}-${from}-a-${to}.csv`;
}
