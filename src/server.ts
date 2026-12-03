import { env } from "./config/env";
import app from "./app";

app.listen(env.PORT, () => {
  console.log(`InsightPay API executando na porta ${env.PORT}`);

  console.log(`Ambiente: ${env.NODE_ENV}`);

  console.log(`Health Check: http://localhost:${env.PORT}/api/v1/health`);
});
