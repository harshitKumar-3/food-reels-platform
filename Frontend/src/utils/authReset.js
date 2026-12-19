export const ACCOUNT_CONFIG = {
  user: {
    type: 'user',
    label: 'Customer',
    loginPath: '/user/login',
    forgotEndpoint: '/api/auth/user/forgot-password',
    resetEndpoint: (token) => `/api/auth/user/reset-password/${encodeURIComponent(token)}`,
    placeholderEmail: 'you@example.com',
  },
  'food-partner': {
    type: 'food-partner',
    label: 'Food Partner',
    loginPath: '/food-partner/login',
    forgotEndpoint: '/api/auth/food-partner/forgot-password',
    resetEndpoint: (token) => `/api/auth/food-partner/reset-password/${encodeURIComponent(token)}`,
    placeholderEmail: 'business@example.com',
  },
};

export const getAccountConfig = (accountType) =>
  typeof accountType === 'string' && Object.prototype.hasOwnProperty.call(ACCOUNT_CONFIG, accountType)
    ? ACCOUNT_CONFIG[accountType]
    : null;

export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
