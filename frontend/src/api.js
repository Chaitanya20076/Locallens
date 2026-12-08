// Local development defaults to the backend on localhost. Production builds
// set VITE_API_BASE_URL in .env.production or the hosting provider.
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/+$/, "");
