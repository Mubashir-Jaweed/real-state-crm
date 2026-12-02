export function getServerCompanyConfig() {
  return {
    name: process.env.COMPANY_NAME?.trim() || 'CRM',
    logoUrl: process.env.COMPANY_LOGO_URL?.trim() || '',
    email: process.env.COMPANY_EMAIL?.trim() || '',
    phone: process.env.COMPANY_PHONE?.trim() || '',
    address: process.env.COMPANY_ADDRESS?.trim() || '',
    currency: process.env.COMPANY_CURRENCY?.trim() || 'USD',
    timezone: process.env.COMPANY_TIMEZONE?.trim() || 'UTC'
  };
}

export function getPublicCompanyConfig() {
  const cfg = getServerCompanyConfig();
  return {
    name: cfg.name,
    logoUrl: cfg.logoUrl,
    email: cfg.email,
    phone: cfg.phone,
    address: cfg.address,
    currency: cfg.currency,
    timezone: cfg.timezone
  };
}