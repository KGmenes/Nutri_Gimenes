import { GoogleGenAI, Type } from '@google/genai';

const DIAS_SEMANA = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

const planoSchema = {
  type: Type.OBJECT,
  properties: {
    plano_semanal: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dia: { type: Type.STRING },
          refeicoes: {
            type: Type.OBJECT,
            properties: {
              cafe_da_manha: { type: Type.ARRAY, items: { type: Type.STRING } },
              lanche_manha: { type: Type.ARRAY, items: { type: Type.STRING } },
              almoco: { type: Type.ARRAY, items: { type: Type.STRING } },
              lanche_tarde: { type: Type.ARRAY, items: { type: Type.STRING } },
              jantar: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['cafe_da_manha', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar'],
          },
        },
        required: ['dia', 'refeicoes'],
      },
    },
  },
  required: ['plano_semanal'],
};

export async function generatePlanoWithGemini(dadosPaciente: Record<string, unknown>, apiKey: string) {
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `Você é um nutricionista clínico profissional especialista na culinária e rotina brasileira.
Gere um plano alimentar semanal completo (todos os 7 dias: Segunda-feira a Domingo), saudável e diversificado com base nos dados do paciente fornecidos abaixo.

Dados do Paciente (Metas, Alergias, Restrições, Patologias e Rotina):
${JSON.stringify(dadosPaciente, null, 2)}

# Regras Críticas de Execução:
- Você deve responder APENAS e estritamente o objeto JSON solicitado.
- Não inclua blocos de código markdown (como \`\`\`json ... \`\`\`), explicações, introduções ou textos complementares.
- O array "plano_semanal" DEVE conter exatamente os 7 dias da semana: "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado" e "Domingo".
- Cada refeição (cafe_da_manha, lanche_manha, almoco, lanche_tarde, jantar) DEVE conter exatamente 5 opções em formato de texto.
- Adapte o cardápio rigorosamente a quaisquer alergias, patologias ou restrições descritas nos dados.
- Utilize alimentos comuns, acessíveis e culturalmente aceitos no Brasil.
- Evite repetições monótonas de alimentos nos dias seguidos.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: planoSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Resposta vazia da IA.');
  }

  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.plano_semanal) || parsed.plano_semanal.length === 0) {
    throw new Error('Estrutura de plano semanal inválida retornada pela IA.');
  }

  // Garante os 7 dias na ordem correta
  parsed.plano_semanal = parsed.plano_semanal.slice(0, 7).map((item: any, idx: number) => ({
    dia: item.dia || DIAS_SEMANA[idx],
    refeicoes: {
      cafe_da_manha: Array.isArray(item.refeicoes?.cafe_da_manha) ? item.refeicoes.cafe_da_manha.slice(0, 5) : ['', '', '', '', ''],
      lanche_manha: Array.isArray(item.refeicoes?.lanche_manha) ? item.refeicoes.lanche_manha.slice(0, 5) : ['', '', '', '', ''],
      almoco: Array.isArray(item.refeicoes?.almoco) ? item.refeicoes.almoco.slice(0, 5) : ['', '', '', '', ''],
      lanche_tarde: Array.isArray(item.refeicoes?.lanche_tarde) ? item.refeicoes.lanche_tarde.slice(0, 5) : ['', '', '', '', ''],
      jantar: Array.isArray(item.refeicoes?.jantar) ? item.refeicoes.jantar.slice(0, 5) : ['', '', '', '', ''],
    },
  }));

  return parsed;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY não configurada no servidor.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const dadosPaciente = body?.paciente || body || {};
    const plano = await generatePlanoWithGemini(dadosPaciente, apiKey);
    return res.status(200).json(plano);
  } catch (err: any) {
    console.error('Erro em /api/gerar-plano:', err);
    return res.status(500).json({
      error: err?.message || 'Erro ao gerar plano alimentar com IA.',
    });
  }
}
