# Montar o roteiro

Type: task
Status: open
Blocked by: 12

## Question

Escrever `docs/roteiro-mvp.md` inteiro, de uma vez, no formato de [Formato do roteiro](01-formato-do-roteiro.md), a partir das respostas de todos os tickets resolvidos do mapa: dar os IDs `E-xx` definitivos às etapas (os rótulos provisórios `E-A` a `E-N`, `S-A` a `S-E`, `U-A` a `U-L` e `A-A` a `A-G`), agrupadas pelos seis marcos, com Tipo, Branch, Responsável, Depende de, Regras, Escopo, Fora, Pronto quando e Status. Não há decisão nova: uma lacuna encontrada vira pergunta ao dono antes de ser preenchida.

Também, na mesma tarefa (commit de documentação na `main`):

- Cabeçalho do roteiro: definir "etapa", "marco", "roteiro" e "partida de teste"; resumir a estratégia de [Estratégia de testes por etapa](06-estrategia-de-testes-por-etapa.md); registrar a URL `pixel-pot.enzomurayama.workers.dev` ([Pré-requisitos do primeiro deploy](10-pre-requisitos-do-primeiro-deploy.md)).
- Especificação:
  - seção 16 trocada por um link para o roteiro;
  - ARQ-12: nota "migrações obrigatórias a partir do MVP no ar" ([Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md));
  - seção 10, linha "Testes": só Chromium e mínimo de 90% no `engine`;
  - ARQ-11 com a tabela `sessoes`, ARQ-04 com o histórico vindo do `Estado`, SALA-08 no Marco 1 ([Divisão do servidor e da interface em etapas](09-divisao-do-servidor-e-da-interface-em-etapas.md));
  - T-09: o token no CI é o `CLOUDFLARE_API_TOKEN` (documentado, falta só o deploy real);
  - VIS-02: nota "vibração em 'sua vez': depois do MVP"; VIS-05: os sons saem do protótipo `prototype/sounds` do Acabamento, não do protótipo visual; seção 11.1: o repositório de skills fica em `~/Downloads/repos/skills` ([Etapas do Acabamento](11-etapas-do-acabamento.md)).

Resolvido quando o arquivo existe na `main` com todas as etapas e as notas acima estão na especificação.
