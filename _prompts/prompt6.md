prompt6.md
100%
Você é um desenvolvedor full-stack sênior especializado em React, Neon, Vercel Serverless Functions e integração de LLMs. Sua tarefa é implementar a funcionalidade completa de geração automatizada de planos alimentares via IA dentro do sistema **"Nutri Gimenes"**.

# STACK
- React (Vite) + TypeScript + Tailwind CSS
- Neon (PostgreSQL via `@neon/neon-js`)
- Vercel Serverless Function (`api/gerar-plano.ts`)
- Google Gen AI SDK (`@google/genai`) -> Modelo: `gemini-2.5-flash` (ou superior da família Flash)

# OBJETIVO
Permitir que o nutricionista clique em um botão no perfil do paciente para acionar uma inteligência artificial que lê os dados do paciente (objetivos, restrições, alergias, patologias, rotina, peso/altura) e gera um plano alimentar semanal completo (7 dias) estruturado em JSON. O resultado deve ser exibido em uma interface interativa por abas e totalmente editável antes de ser salvo na tabela `planos_alimentares` do Neon.

# SERVERLESS FUNCTION: `/api/gerar-plano`
Crie a função server-side em `api/gerar-plano.ts` garantindo segurança absoluta, compatibilidade com a Vercel e tratamento de erros.

### Responsabilidades Técnicas:
1. **Segurança:** A `GEMINI_API_KEY` deve ser consumida estritamente via variável de ambiente no backend (`process.env.GEMINI_API_KEY`). Nunca utilize prefixo `VITE_` nem exponha chaves no frontend.
   - Adicione `GEMINI_API_KEY=""` no `.env.example` (sem valor real) e lembre o usuário de configurá-la no `.env` local e nas variáveis de ambiente da Vercel.
2. **Roteamento na Vercel e Desenvolvimento Local:**
   - Atualize o `vercel.json` para que o rewrite da SPA **não** intercepte rotas `/api/*`:
     ```json
     {
       "$schema": "https://openapi.vercel.sh/vercel.json",
       "rewrites": [
         {
           "source": "/((?!api/).*)",
           "destination": "/index.html"
         }
       ]
     }
     ```
   - **Atenção ao ambiente local (`npm run dev`):** O Vite puro não executa funções da pasta `api/`. Configure um middleware de desenvolvimento no `vite.config.ts` (ou oriente o uso de `vercel dev`) para que `POST /api/gerar-plano` funcione também localmente durante o `npm run dev`.
3. **Uso do SDK:** Utilize o SDK oficial `@google/genai` (`GoogleGenAI`) com o modelo `gemini-2.5-flash`.
4. **Structured Outputs (Crucial):** Configure a chamada com `responseMimeType: "application/json"` e `responseSchema` para garantir que o Gemini retorne um JSON válido sem blocos markdown ou texto extra.
5. **Prompt Interno da IA:** O prompt enviado ao Gemini deve seguir a estrutura abaixo:

```text
Você é um nutricionista clínico profissional especialista na culinária e rotina brasileira.
Gere um plano alimentar semanal completo (todos os 7 dias: Segunda-feira a Domingo), saudável e diversificado com base nos dados do paciente fornecidos abaixo.

Dados do Paciente (Metas, Alergias, Restrições, Patologias e Rotina):
{dados_do_paciente}

# Regras Críticas de Execução:
- Você deve responder APENAS e estritamente o objeto JSON solicitado.
- Não inclua blocos de código markdown (como ```json ... ```), explicações, introduções ou textos complementares.
- O array "plano_semanal" DEVE conter exatamente os 7 dias da semana: "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado" e "Domingo".
- Adapte o cardápio rigorosamente a quaisquer alergias, patologias ou restrições descritas nos dados.
- Utilize alimentos comuns, acessíveis e culturalmente aceitos no Brasil.
- Evite repetições monótonas de alimentos nos dias seguidos.

O formato do JSON retornado deve seguir exatamente esta estrutura:
{
  "plano_semanal": [
    {
      "dia": "Segunda-feira",
      "refeicoes": {
        "cafe_da_manha": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "lanche_manha": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "almoco": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "lanche_tarde": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "jantar": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"]
      }
    }
  ]
}
```

# FLUXO DO FRONTEND & INTEGRAÇÃO
Integre com os componentes já existentes (`src/pages/PacienteDetalhesPage.tsx` e `src/components/paciente/PlanosAlimentaresSection.tsx`):

1. **Props e Contexto:** Atualize `PlanosAlimentaresSection` para receber, além de `planos`, os dados do `paciente` (e opcionalmente `pesoAtual`) e um callback `onPlanoSaved` vindo de `PacienteDetalhesPage` para recarregar a lista após salvar.
2. **Ponto de Partida:** Dentro do perfil do paciente, manter a lista de histórico de planos já gerados e salvos. Ao expandir um plano salvo do histórico, exibir o cardápio formatado de forma legível (com fallback seguro caso haja algum registro antigo em outro formato).
3. **Ação:** Botão em destaque **"Gerar Plano com IA"** (substituindo o botão placeholder atual). Ao clicar:
   - Dispara um loading visual com mensagens dinâmicas (ex.: `"Analisando perfil do paciente..."`, `"IA montando cardápio semanal..."`).
   - Desabilita o botão durante a requisição para evitar cliques duplos.
4. **Retorno da API:** O JSON recebido alimenta o estado do editor React.
5. **Interface de Edição:** Exibir o plano gerado em formato de abas (Tabs) para os 7 dias da semana (`Segunda-feira` a `Domingo`). Cada refeição do dia ativo (`Café da Manhã`, `Lanche da Manhã`, `Almoço`, `Lanche da Tarde`, `Jantar`) exibe seus 5 inputs de texto preenchidos pela IA.
6. **Ajuste Manual:** O nutricionista pode editar qualquer um dos inputs diretamente antes de salvar.
7. **Persistência:** O botão **"Salvar Plano Alimentar"** só fica visível quando houver um plano gerado/em edição na tela. Ao salvar:
   - Insere na tabela `planos_alimentares` (`paciente_id`, `conteudo`) usando o cliente `neon` (`src/lib/neon.ts`).
   - Chama `onPlanoSaved()` para atualizar o histórico imediatamente e fecha/limpa o modo de edição.

# TRATAMENTO DE ERROS E RESILIÊNCIA
- Utilize o padrão visual de `Alert` (`@/components/ui/alert`) do projeto para feedback amigável de erro/sucesso.
- Se a API falhar ou estourar o tempo limite, exiba uma mensagem clara: `"Não foi possível gerar o plano com IA no momento. Deseja tentar novamente ou criar um Plano Manual?"`, oferecendo botões para **Tentar novamente** ou **Criar Plano Manual** (que abre o editor com os 7 dias e inputs em branco para preenchimento manual).
- Adicione validação com `try/catch` ao fazer `JSON.parse()` e ao validar a estrutura retornada pela IA para evitar crashes na interface.

# NÃO FAZER
- Não faça chamadas diretas para a API do Gemini a partir do código do lado do cliente (frontend).
- Não exponha `GEMINI_API_KEY` com prefixo `VITE_`.
- Não deixe o rewrite `/(.*)` do `vercel.json` sobrescrevendo `/api/*`.
- Não hardcodeie labels de interface em inglês se a exibição final para o usuário é em português.
- Não limpe o histórico de planos antigos ao salvar um novo; cada geração salva é um novo registro em `planos_alimentares`.

---

# ENTREGÁVEIS DESEJADOS
1. Serverless Function `api/gerar-plano.ts` configurada para o Gemini (`@google/genai`) + suporte local no `vite.config.ts` e ajuste no `vercel.json` + `.env.example`.
2. `PlanosAlimentaresSection.tsx` e `PacienteDetalhesPage.tsx` atualizados com geração por IA, fallback manual, abas por dia da semana, edição inline e persistência no Neon.
3. Validação final com `npm run lint` e `npm run build` sem erros.
Exibindo prompt6.md…