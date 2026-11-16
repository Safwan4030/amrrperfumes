import dotenv from 'dotenv';

dotenv.config();

export const getDelhiveryToken = () => {
  const token = process.env.DELHIVERY_API_TOKEN || '';
  return token.trim().replace(/^["'\s]+|["'\s]+$/g, '');
};

export const getDelhiveryPickupLocation = () => {
  const loc = (process.env.DELHIVERY_PICKUP_LOCATION || 'amrrparfumes').trim().replace(/^["'\s]+|["'\s]+$/g, '');
  return loc || 'amrrparfumes';
};

export const getDelhiveryPickupCandidates = (preferred) => {
  const cleanPreferred = (preferred || '').trim().replace(/^["'\s]+|["'\s]+$/g, '');
  const configured = getDelhiveryPickupLocation();
  const candidates = [
    cleanPreferred,
    'amrrparfumes',
    configured,
    'Amrrparfumes',
    'amrparfumes',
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

export const getDelhiveryBaseUrl = () => {
  const env = (process.env.DELHIVERY_ENV || 'production').trim().toLowerCase();
  if (env === 'staging' || env === 'sandbox') {
    return 'https://staging-express.delhivery.com';
  }
  return 'https://track.delhivery.com';
};

export const getDelhiveryHeaders = (customHeaders) => {
  const token = getDelhiveryToken();
  return {
    'Accept': 'application/json',
    'Authorization': token ? `Token ${token}` : '',
    ...customHeaders
  };
};
