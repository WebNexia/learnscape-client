export const LEGAL_LAST_UPDATED = '2026-12-19';

export function formatLegalLastUpdated(locale: 'tr' | 'en'): string {
	return new Date(LEGAL_LAST_UPDATED).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-GB', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	});
}
