import axios from "axios";
import { env } from "../../config/env";

// Configuração centralizada da comunicação com o gateway
export const gatewayClient = axios.create({
  baseURL: env.GATEWAY_BASE_URL,
  timeout: 10000,
  headers: {
    Authorization: `Bearer ${env.GATEWAY_TOKEN}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});
