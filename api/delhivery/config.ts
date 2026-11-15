import dotenv from 'dotenv';

dotenv.config();

export const getDelhiveryToken = (): string => {
  const token = process.env.DELHIVERY_API_TOKEN || '';
  return token.trim().replace(/^["'\s]+|["'\s]+$/g, '');
};

export const getDelhiveryPickupLocation = (): string => {
  const loc = (process.env.DELHIVERY_PICKUP_LOCATION || 'amrparfumes').trim().replace(/^["'\s]+|["'\s]+$/g, '');
  return loc || 'amrparfumes';
};

export const getDelhiveryPickupCandidates = (preferred?: string): string[] => {
  const cleanPreferred = (preferred || '').trim().replace(/^["'\s]+|["'\s]+$/g, '');
  const configured = getDelhiveryPickupLocation();
  const candidates = [
    cleanPreferred,
    configured,
    'amrparfumes',
    'amrrparfumes',
    'AMRR Perfumes',
    'AMRR Parfumes',
    'amrrperfumes',
    'AmrParfumes',
    'AMRRPerfumes',
    'AMRRParfumes',
    'AMR Parfumes',
    'AMRPerfumes'
  ].filter(Boolean);

  return Array.from(new Set(candidates));
};

export const getDelhiveryBaseUrl = (): string => {
  const env = (process.env.DELHIVERY_ENV || 'production').trim().toLowerCase();
  if (env === 'staging' || env === 'sandbox') {
    return 'https://staging-express.delhivery.com';
  }
  return 'https://track.delhivery.com';
};

export const getDelhiveryHeaders = (customHeaders?: Record<string, string>) => {
  const token = getDelhiveryToken();
  return {
    'Accept': 'application/json',
    'Authorization': token ? `Token ${token}` : '',
    ...customHeaders
  };
};
