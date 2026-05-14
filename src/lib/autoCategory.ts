import type { Category } from "@/hooks/useFinance";

// Keyword → category-name fragments. Match is case/accent-insensitive.
const RULES: { keywords: string[]; category: string }[] = [
  { keywords: ["salario", "salário", "pagamento", "holerite"], category: "salário" },
  { keywords: ["freela", "freelance", "projeto"], category: "freelance" },
  { keywords: ["dividendo", "rendimento", "tesouro", "investimento"], category: "investimentos" },
  { keywords: ["aluguel", "condominio", "condomínio"], category: "aluguel" },
  { keywords: ["internet", "vivo fibra", "claro net", "wi-fi", "wifi"], category: "internet" },
  { keywords: ["energia", "luz", "enel", "cemig", "cpfl"], category: "energia" },
  { keywords: ["agua", "água", "sabesp", "saneamento"], category: "água" },
  { keywords: ["mercado", "supermercado", "extra", "carrefour", "assai", "atacadao", "padaria", "hortifruti"], category: "mercado" },
  { keywords: ["uber", "99", "taxi", "táxi", "gasolina", "combustivel", "combustível", "metro", "metrô", "onibus", "ônibus", "transporte"], category: "transporte" },
  { keywords: ["cinema", "show", "spotify", "netflix", "prime", "lazer", "bar", "restaurante", "ifood"], category: "lazer" },
  { keywords: ["farmacia", "farmácia", "remedio", "remédio", "medico", "médico", "consulta", "saude", "saúde"], category: "saúde" },
  { keywords: ["curso", "faculdade", "escola", "livro", "udemy", "alura"], category: "educação" },
  { keywords: ["cartao", "cartão", "fatura", "credito", "crédito"], category: "cartão de crédito" },
  { keywords: ["emprestimo", "empréstimo", "financiamento", "parcela banco"], category: "empréstimo" },
];

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function suggestCategory(description: string, categories: Category[]): Category | null {
  if (!description.trim() || categories.length === 0) return null;
  const desc = norm(description);
  for (const rule of RULES) {
    if (rule.keywords.some((k) => desc.includes(norm(k)))) {
      const target = norm(rule.category);
      const cat = categories.find((c) => norm(c.name).includes(target));
      if (cat) return cat;
    }
  }
  return null;
}
