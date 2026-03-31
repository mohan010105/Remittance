export const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
export const currencyFmt = (n, curr = 'INR') => {
  try {
    // Dynamically assign locale based on currency to prevent USD showing in Lakhs/Crores
    let locale = 'en-US'; 
    if (curr === 'INR') locale = 'en-IN';
    else if (curr === 'EUR') locale = 'en-IE';
    else if (curr === 'GBP') locale = 'en-GB';

    return new Intl.NumberFormat(locale, { style: 'currency', currency: curr }).format(n);
  } catch (e) {
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} ${curr}`;
  }
};

export function routeBadgeClass(route) {
  if (!route) return '';
  const r = route.toLowerCase();
  if (r.includes('swift')) return 'swift';
  if (r.includes('block') || r.includes('crypto')) return 'blockchain';
  if (r.includes('mobile') || r.includes('p2p')) return 'mobile';
  return 'bank';
}
