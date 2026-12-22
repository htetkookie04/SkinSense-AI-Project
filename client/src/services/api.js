import axios from "axios";

// Same origin by default: in production Express serves the site and the API
// together; in development Vite forwards /api to Express (vite.config.js).
// Set VITE_API_URL only if the API lives on a different domain.
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

export default API;
