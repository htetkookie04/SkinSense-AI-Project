import axios from "axios";

// Create Axios instance for SkinSense backend
const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

export default API;
