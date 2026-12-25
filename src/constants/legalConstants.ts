export const LEGAL_LAST_UPDATED = '2026-12-24';

export const COMPANY_NAME = 'OXFORD INN LTD';
export const COMPANY_NUMBER = '17650226';
export const COMPANY_ADDRESS = 'Fayo Work Spaces, Unit 9, 555-557 High Road, London N17 6SB, England';
export const COMPANY_ADDRESS_LINE1 = 'Fayo Work Spaces, Unit 9';
export const COMPANY_ADDRESS_LINE2 = '555-557 High Road';
export const COMPANY_ADDRESS_LINE3 = 'London N17 6SB';
export const COMPANY_BRAND = 'Aden Academy';
export const COMPANY_SIC = '58190, 59112, 85590, 85600';

export const COMPANY_REGISTRATION_EN = `Registered in England & Wales | Company No. ${COMPANY_NUMBER}`;
export const COMPANY_REGISTRATION_TR = `İngiltere ve Galler'de kayıtlı | Şirket No: ${COMPANY_NUMBER}`;

export function formatLegalLastUpdated(locale: 'tr' | 'en'): string {
	return new Date(LEGAL_LAST_UPDATED).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-GB', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	});
}
