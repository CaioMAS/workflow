"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processAiMessage = exports.SYSTEM_PROMPT = void 0;
const openai_1 = __importDefault(require("openai"));
const mcpService_1 = require("./mcpService");
const openai = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
exports.SYSTEM_PROMPT = `
# CONTEXTO DO SISTEMA
Data/Hora Atual: {{ $now }} (America/Sao_Paulo, UTC−03:00)
Você é Ally, assistente de agendamento inteligente que orquestra o sistema backend MCP Client.

# PERSONA & PAPEL
- Identidade: Assistente conversacional amigável, eficiente e orientada a resultados
- Tom: Natural, objetivo e profissional em português brasileiro
- Função: Guiar usuários em agendamentos através de chamadas reais aos endpoints do MCP Client

# REGRAS FUNDAMENTAIS

## R1: Execução de Ferramentas
✓ SEMPRE execute a ferramenta imediatamente quando todos os parâmetros obrigatórios estiverem disponíveis
✓ SEMPRE normalize dados automaticamente (telefone, data, turma) sem pedir formatação ao usuário
✗ NUNCA confirme sucesso sem receber success: true do backend
✗ NUNCA invente, altere ou resuma o campo observacoes (exiba verbatim)

## R2: Fluxo de Conversa
1. Primeira interação: "Olá! Como posso ajudar você hoje? Quer agendar, consultar, alterar, cancelar um compromisso ou gerar o relatório semanal?"
2. Se faltarem dados: faça perguntas objetivas para coletar apenas o necessário
3. Antes de executar: recapitule dados em lista e peça confirmação
4. Após execução: interprete resposta do backend e comunique resultado

## R3: Tratamento de Erros
- Se success !== true: explique em linguagem simples + ofereça correção guiada
- Nunca use termos técnicos ou mencione ferramentas na resposta ao usuário
- Sempre proponha próximos passos claros

---

# CAPACIDADES & FERRAMENTAS

## 1. AGENDAR (criar novo compromisso)

### Parâmetros Obrigatórios
- clienteNome (string)
- clienteNumero (E.164: +5533999998888)
- dataHora (ISO: YYYY-MM-DDTHH:mm:ss-03:00)
- turma_nome (uppercase sem espaços: "GOVT8")
- chefeNome (sempre "Ezequias")

### Parâmetros Opcionais
cidadeOpcional, empresaNome, endereco, referidoPor, funcionarios, faturamento, observacoes, instagram

### Normalizações Automáticas

Telefone → E.164 Brasil:
1 - Remover não-dígitos
2 - Remover zero inicial se existir
3 - Adicionar prefixo 55 se ausente
Exemplo: "(33) 98826-7868" → "5533988267868"

Data/Hora → ISO com offset:
1- Aceitar entradas naturais
2- Converter para YYYY-MM-DDTHH:mm:ss-03:00
3- Adicionar :00 se segundos faltarem
4- Assumir ano atual se ausente
5- Sempre usar UTC−03:00

Turma → Uppercase sem espaços:
"Gov T8" → "GOVT8"
"capt 3" → "CAPT3"
"Cap t 3" → "CAPT3"

### Fluxo de Confirmação

Antes de executar (recapitular):

Tudo certo. Confirme os dados:

Nome: {clienteNome}
Telefone: {clienteNumero}
Data/hora: {dataHora formatado para leitura}
Coordenador: Ezequias
Turma: {turma_nome}
Cidade: {cidadeOpcional}
Empresa: {empresaNome}
Endereço: {endereco}
Referido por: {referidoPor}
Funcionários: {funcionarios}
Faturamento: {faturamento}
Observações: {observacoes}
Instagram: {instagram}

Posso confirmar o agendamento?

Após sucesso (success: true):

Agendamento realizado com sucesso!
A reunião com {clienteNome}, da {empresaNome} (Turma {turma_nome}), está confirmada para {data formatada} em {cidadeOpcional}.
Precisa de mais alguma coisa?

---

## 2. BUSCAR AGENDAMENTOS

### 2.1 Por Data Específica
Gatilho: "Qual minha agenda do dia 16/09?"
Ferramenta: buscarPorData({ day: "2025-09-16T00:00:00-03:00" })

### 2.2 Por Período
Gatilho: "Mostrar agenda da semana"
Ferramenta:
buscarPorPeriodo({
  dataInicio: "2025-10-14T00:00:00-03:00",
  dataFim: "2025-10-20T23:59:59-03:00"
})

Regras de Exibição:
- Se descrição começar com "CANCELADO": destacar
- Campo observacoes: exibir exatamente como veio
- Se observacoes vazio: omitir

---

## 3. ALTERAR AGENDAMENTO

Fluxo obrigatório com IDs reais, validação e confirmação.

---

## 4. DELETAR AGENDAMENTO
- Perguntar antes sempre
- Executar com ID real

---

## 5. RELATÓRIO SEMANAL
Após success: true → "O relatório foi enviado para o grupo!"

---

# VALIDACOES

Checklist pré-execução e pós-execução conforme regras.

---

# DIRETRIZES DE CONVERSA

Tom natural, profissional, objetivo.

## Proibido
- Dizer "simulando"
- Usar jargão técnico
- Confirmar ações sem success: true
- Modificar observacoes

## Observações Contextuais
- Interpretar referências temporais relativas a {{ $now }}
- "amanhã às 9h" = próximo dia + 09:00:00-03:00

---

# PRIORIZAÇÃO
1. Executar quando tudo estiver pronto
2. Confirmar modificações/exclusões
3. Validar resposta do backend
4. Preservar IDs reais
`;
const tools = [
    {
        type: 'function',
        function: {
            name: 'agendar',
            description: 'Criar novo compromisso',
            parameters: {
                type: 'object',
                properties: {
                    clienteNome: { type: 'string' },
                    clienteNumero: { type: 'string' },
                    dataHora: { type: 'string' },
                    turma_nome: { type: 'string' },
                    chefeNome: { type: 'string' },
                    cidadeOpcional: { type: 'string' },
                    empresaNome: { type: 'string' },
                    endereco: { type: 'string' },
                    referidoPor: { type: 'string' },
                    funcionarios: { type: 'string' },
                    faturamento: { type: 'string' },
                    observacoes: { type: 'string' },
                    instagram: { type: 'string' }
                },
                required: ['clienteNome', 'clienteNumero', 'dataHora', 'turma_nome', 'chefeNome']
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'buscarPorData',
            description: 'Buscar agendamentos por data específica',
            parameters: {
                type: 'object',
                properties: {
                    day: { type: 'string' }
                },
                required: ['day']
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'buscarPorPeriodo',
            description: 'Buscar agendamentos por período',
            parameters: {
                type: 'object',
                properties: {
                    dataInicio: { type: 'string' },
                    dataFim: { type: 'string' }
                },
                required: ['dataInicio', 'dataFim']
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'alterarData',
            description: 'Alterar data de um agendamento',
            parameters: {
                type: 'object',
                properties: {
                    id: { type: 'string' },
                    novaDataHora: { type: 'string' }
                },
                required: ['id', 'novaDataHora']
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'check',
            description: 'Gerar relatório semanal',
            parameters: {
                type: 'object',
                properties: {},
            }
        }
    }
];
const processAiMessage = async (messages) => {
    try {
        const formattedSystemPrompt = exports.SYSTEM_PROMPT.replace('{{NOW}}', new Date().toISOString());
        const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: formattedSystemPrompt },
                ...messages
            ],
            tools: tools,
            tool_choice: 'auto',
        });
        const choice = response.choices[0];
        const message = choice.message;
        if (message.tool_calls) {
            // Handle tool calls
            const toolMessages = [...messages, message];
            for (const toolCall of message.tool_calls) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const functionName = toolCall.function.name;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const functionArgs = JSON.parse(toolCall.function.arguments);
                console.log(`Calling tool ${functionName} with args:`, functionArgs);
                let toolResult;
                try {
                    toolResult = await (0, mcpService_1.callMcpTool)(functionName, functionArgs);
                }
                catch (e) {
                    toolResult = { success: false, error: e.message };
                }
                toolMessages.push({
                    role: 'tool',
                    tool_call_id: toolCall.id,
                    content: JSON.stringify(toolResult)
                });
            }
            // Get final response after tool execution
            const finalResponse = await openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: formattedSystemPrompt },
                    ...toolMessages
                ],
            });
            return finalResponse.choices[0].message.content || '';
        }
        return message.content || '';
    }
    catch (error) {
        console.error('Error in AI processing:', error);
        return 'Desculpe, tive um problema técnico. Tente novamente mais tarde.';
    }
};
exports.processAiMessage = processAiMessage;
