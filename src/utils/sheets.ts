import type {RentalSubmission} from '../types/rental';

function cleanCell(value: string | undefined | null): string {
  if (!value) {
    return '';
  }
  return String(value).replace(/[\t\r\n]+/g, ' ').trim();
}

/**
 * Formats a single submission into a 9-column tab-separated row
 * designed to be pasted directly into Column A of Google Sheets:
 *
 * Col A: Date (DD/MM/YYYY e.g. 07/12/2026)
 * Col B: Client Name
 * Col C: Subadmin Name
 * Col D: Short Address (e.g. W 3rd St, Wilmington, DE)
 * Col E: Rent Price
 * Col F: Property Title (e.g. 2 Beds 2 Baths House)
 * Col G: Full Address
 * Col H: Client Phone Number
 * Col I: Listing / Post Link
 */
export function formatSubmissionForSheets(sub: RentalSubmission): string {
  const columns = [
    sub.formattedDate,
    sub.clientName,
    sub.subadminName,
    sub.shortAddress,
    sub.rentPrice,
    sub.propertyTitle,
    sub.fullAddress,
    sub.clientPhone,
    sub.listingLink,
  ];
  return columns.map(cleanCell).join('\t');
}

export function formatMultipleSubmissionsForSheets(subs: RentalSubmission[]): string {
  return subs.map(formatSubmissionForSheets).join('\n');
}

export const SHEET_COLUMN_HEADERS = [
  'A · Date (DD/MM/YYYY)',
  'B · Client Name',
  'C · Subadmin',
  'D · Short Address',
  'E · Rent Price',
  'F · Title',
  'G · Full Address',
  'H · Client Phone',
  'I · Listing Link',
];
