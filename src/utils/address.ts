import type {FormUrlPrefix, RentalFormConfig} from '../types/rental';

const UNIT_PART_REGEX =
  /^(apt|apartment|unit|ste|suite|fl|floor|rm|room|bldg|building|lot|#|ph|penthouse)\b/i;

const INLINE_UNIT_REGEX =
  /\s+(?:apt|apartment|unit|ste|suite|fl|floor|rm|room|#)\s*[a-z0-9-]+$/i;

/**
 * Converts a full property address into a clean short address.
 * Example:
 * "1900 W 3rd St, APT C, Wilmington, DE 19805" -> "W 3rd St, Wilmington, DE"
 */
export function shortenAddress(fullAddress: string): string {
  const cleaned = fullAddress.trim();
  if (!cleaned) {
    return '';
  }

  const rawParts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length === 0) {
    return '';
  }

  let street = rawParts[0]
    .replace(/^\d+[a-zA-Z0-9-]*\s+/, '')
    .replace(INLINE_UNIT_REGEX, '')
    .trim();

  if (!street) {
    street = rawParts[0];
  }

  if (rawParts.length === 1) {
    return street;
  }

  const remaining = rawParts
    .slice(1)
    .filter((part) => !UNIT_PART_REGEX.test(part) && !/^#/.test(part));

  if (remaining.length === 0) {
    return street;
  }

  const formattedTail = remaining
    .map((part, idx) => {
      if (idx === remaining.length - 1) {
        return part.replace(/\s+\d{5}(?:-\d{4})?$/, '').trim();
      }
      return part;
    })
    .filter(Boolean);

  return [street, ...formattedTail].join(', ');
}

/**
 * Builds standard property title like:
 * "2 Beds 2 Baths House" or "1 Bed 1 Bath Apartment"
 */
export function buildPropertyTitle(
  bedsRaw: string,
  bathsRaw: string,
  rentalTypeRaw: string,
): string {
  const beds = bedsRaw.trim();
  const baths = bathsRaw.trim();
  const rentalType = rentalTypeRaw.trim() || 'Apartment';

  const parts: string[] = [];

  if (beds) {
    if (beds.toLowerCase() === 'studio') {
      parts.push('Studio');
    } else {
      const n = Number(beds);
      const label = !Number.isNaN(n) && n === 1 ? 'Bed' : 'Beds';
      parts.push(`${beds} ${label}`);
    }
  }

  if (baths) {
    const n = Number(baths);
    const label = !Number.isNaN(n) && n === 1 ? 'Bath' : 'Baths';
    parts.push(`${baths} ${label}`);
  }

  parts.push(rentalType);
  return parts.join(' ');
}

/**
 * Generates an ultra-short, clean slug (e.g. "w3r-a2" or "a8k2m") for shareable form URLs.
 */
export function makeShortFormSlug(hint = ''): string {
  const cleanTokens = hint
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const prefix =
    cleanTokens
      .slice(0, 2)
      .map((t) => t.slice(0, 2))
      .join('')
      .slice(0, 4) || '';

  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let suffix = '';
  for (let i = 0; i < (prefix ? 3 : 5); i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return prefix ? `${prefix}-${suffix}` : suffix;
}

export function sanitizeFormSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function slugifyAddress(text: string): string {
  return makeShortFormSlug(text);
}

export function buildShortFormPath(
  form: {slug: string; urlPrefix?: FormUrlPrefix},
  fallbackPrefix: FormUrlPrefix = 'f',
): string {
  const prefix: FormUrlPrefix =
    form.urlPrefix === 'r' || form.urlPrefix === 'p' || form.urlPrefix === 'f'
      ? form.urlPrefix
      : fallbackPrefix;
  return `/${prefix}/${form.slug}`;
}

export function formatDateDDMMYYYY(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getDateKeyYYYYMMDD(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${year}-${month}-${day}`;
}

/**
 * Legacy fallback decoder for previously shared ?c= links.
 */
export function decodeFormSnapshot(encoded: string): RentalFormConfig | null {
  try {
    const padded =
      encoded.replace(/-/g, '+').replace(/_/g, '/') +
      '==='.slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return {
      id: parsed.id || 'shared-form',
      slug: parsed.slug || 'shared',
      urlPrefix: 'f',
      workspaceId: parsed.ws || 'main',
      fullAddress: '',
      shortAddress: parsed.sa || '',
      listingLink: parsed.ll || '',
      subadminName: parsed.sn || '',
      rentPrice: parsed.rp || '',
      beds: parsed.bd || '',
      baths: parsed.bt || '',
      rentalType: parsed.rt || 'Apartment',
      propertyTitle: parsed.pt || '',
      themeId: parsed.th || 'nordic-daylight',
      backgroundImage: parsed.bg || '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
