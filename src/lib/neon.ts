import { createClient } from '@neondatabase/neon-js';

const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL as string | undefined;
const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined;

export const isNeonConfigured = Boolean(dataApiUrl && authUrl);

export const neon = createClient({
  auth: {
    url: authUrl || 'https://placeholder.neonauth.aws.neon.tech/neondb/auth',
    allowAnonymous: true,
  },
  dataApi: {
    url: dataApiUrl || 'https://placeholder.apirest.aws.neon.tech/neondb/rest/v1',
  },
});