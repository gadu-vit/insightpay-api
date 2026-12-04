import SwaggerParser from "@apidevtools/swagger-parser";
import { openApiDocument } from "../docs/openapi";

// Valida a estrutura da documentação OpenAPI
async function validateOpenApi(): Promise<void> {
  try {
    const api = await SwaggerParser.validate(
      JSON.parse(JSON.stringify(openApiDocument)),
    );

    console.log("Especificação OpenAPI válida!");
    console.log(`API: ${api.info.title}`);
    console.log(`Versão: ${api.info.version}`);
  } catch (error) {
    console.error("Erro na validação OpenAPI:", error);
    process.exitCode = 1;
  }
}

validateOpenApi();
