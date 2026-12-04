import axios from "axios";

import { prisma } from "../config/database";
import { PaymentRepository } from "../repositories/payment.repository";

import { JuntosSeFazAdapter } from "../integrations/juntos-se-faz/gateway.adapter";

import { WebhookSimulatorService } from "../services/webhook-simulator.service";
import { simulatorSchema } from "../schemas/simulator.schema";
import { AppError } from "../errors/app.error";

// Executa a simulação a partir dos argumentos do terminal
async function main() {
  // Recupera os argumentos informados
  const [paymentId, action] = process.argv.slice(2);

  // Valida os argumentos
  const data = simulatorSchema.parse({
    paymentId,
    action,
  });

  // Configura as dependências do simulador
  const paymentRepository = new PaymentRepository();
  const gateway = new JuntosSeFazAdapter();
  const simulator = new WebhookSimulatorService(paymentRepository, gateway);

  console.log("Iniciando simulação de webhook...");

  // Executa a operação
  const result = await simulator.simulate(data);

  // Exibe o resultado formatado
  console.log(JSON.stringify(result, null, 2));
}

// Executa o script e trata possíveis erros
main()
  .catch((error: unknown) => {
    if (error instanceof AppError) {
      console.error(error.code, error.message);
    } else if (axios.isAxiosError(error)) {
      console.error(
        "Erro de comunicação HTTP:",
        error.response?.status ?? error.code,
      );

      console.error(error.response?.data ?? error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    // Encerra a conexão com o banco
    await prisma.$disconnect();
  });
