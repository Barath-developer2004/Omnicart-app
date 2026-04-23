// Central API base URL — reads from .env in dev, from Vercel env var in prod
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
export default API_BASE;
