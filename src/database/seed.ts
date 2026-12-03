import { prisma } from "../config/database";

async function main() {

  const products = [
    {
      id: "10000000-0000-4000-8000-000000000001",
      name: "Curso de Desenvolvimento Web",
      description: "Curso introdutório de desenvolvimento web.",
      priceInCents: 9990
    },
    {
      id: "10000000-0000-4000-8000-000000000002",
      name: "E-book de Programação",
      description: "Guia prático de lógica de programação.",
      priceInCents: 2990
    },
    {
      id: "10000000-0000-4000-8000-000000000003",
      name: "Curso de APIs REST",
      description: "Desenvolvimento de APIs com Node.js.",
      priceInCents: 14990
    },
    {
      id: "10000000-0000-4000-8000-000000000004",
      name: "Curso de Python para Iniciantes",
      description: "Fundamentos de programação utilizando Python.",
      priceInCents: 8990
    },
    {
      id: "10000000-0000-4000-8000-000000000005",
      name: "Curso de React e TypeScript",
      description: "Desenvolvimento de interfaces modernas e tipadas.",
      priceInCents: 19990
    },
    {
      id: "10000000-0000-4000-8000-000000000006",
      name: "E-book de Marketing Digital",
      description: "Estratégias de marketing para negócios digitais.",
      priceInCents: 3990
    },
    {
      id: "10000000-0000-4000-8000-000000000007",
      name: "Pack de Templates para Redes Sociais",
      description: "Coleção de templates editáveis para redes sociais.",
      priceInCents: 4990
    },
    {
      id: "10000000-0000-4000-8000-000000000008",
      name: "Curso de SQL e PostgreSQL",
      description: "Modelagem, consultas e gerenciamento de bancos de dados.",
      priceInCents: 12990
    },
    {
      id: "10000000-0000-4000-8000-000000000009",
      name: "Curso de Power BI",
      description: "Criação de dashboards e análise de dados.",
      priceInCents: 17990
    },
    {
      id: "10000000-0000-4000-8000-000000000010",
      name: "E-book de Inteligência Artificial",
      description: "Introdução aos conceitos e aplicações de IA.",
      priceInCents: 5990
    },
    {
      id: "10000000-0000-4000-8000-000000000011",
      name: "Planilha de Controle Financeiro",
      description: "Template para organização de receitas e despesas.",
      priceInCents: 1990
    },
    {
      id: "10000000-0000-4000-8000-000000000012",
      name: "Curso de UX/UI Design",
      description: "Fundamentos de design de interfaces e experiência do usuário.",
      priceInCents: 15990
    },
    {
      id: "10000000-0000-4000-8000-000000000013",
      name: "Mentoria de Carreira em Tecnologia",
      description: "Sessão online de orientação profissional.",
      priceInCents: 34990
    },
    {
      id: "10000000-0000-4000-8000-000000000014",
      name: "Bootcamp Full Stack",
      description: "Formação completa em desenvolvimento frontend e backend.",
      priceInCents: 79990
    },
    {
      id: "10000000-0000-4000-8000-000000000015",
      name: "Curso de Git e GitHub",
      description: "Versionamento de código e desenvolvimento colaborativo.",
      priceInCents: 6990
    }
  ];
  for (const product of products) {
    await prisma.product.upsert({
      where: {
        id: product.id
      },
      update: {},
      create: product
    });
    console.log(`Produto cadastrado: ${product.name}`);
  }
  console.log("Seed executado com sucesso.");
}

main()
    .catch((error) => {
        console.error("Erro ao executar o seed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });