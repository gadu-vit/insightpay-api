import { defineConfig } from "vitest/config";

// Configuração dos testes automatizados
export default defineConfig({
  test: {
    // Ambiente de execução do backend
    environment: "node",

    // Localização dos arquivos de teste
    include: ["tests/**/*.test.ts"],

    setupFiles: ["./tests/setup.ts"],

    // Limpa os mocks entre os testes
    clearMocks: true,

    // Restaura as implementações originais
    restoreMocks: true,

    // Configuração da cobertura de código
    coverage: {
      provider: "v8",

      reporter: ["text", "html", "json"],

      reportsDirectory: "./coverage",

      include: ["src/**/*.ts"],

      exclude: [
        "src/docs/**",
        "src/scripts/**",
        "src/database/**",
        "src/server.ts",
      ],
    },
  },
});
