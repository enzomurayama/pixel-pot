# Montar o roteiro

Type: task
Status: resolved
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

## Answer

Resolvido em 23/12/2026. O roteiro está em [`docs/roteiro-mvp.md`](../../../docs/roteiro-mvp.md), com 45 etapas (E-01 a E-45) nos seis marcos, e as notas da especificação foram aplicadas.

1. **IDs definitivos**, na ordem do arquivo:
   - **Marco 1:** E-01 Ferramentas locais, E-02 esqueleto, E-03 Cloudflare e GitHub, E-04 documentação, E-05 proposta de design, E-06 protótipo visual, E-07 (U-A), E-08 (E-A), E-09 (S-A), E-10 (S-B), E-11 (U-B).
   - **Marco 2:** E-12 (E-B), E-13 (U-C), E-14 (E-C), E-15 (U-D), E-16 (E-D), E-17 (U-E), E-18 (E-E), E-19 (S-C), E-20 (E-F), E-21 (U-F), E-22 partida de teste 1.
   - **Marco 3:** E-23 (E-G), E-24 (U-G), E-25 (E-H), E-26 (S-D), E-27 (S-E).
   - **Marco 4:** E-28 (E-I), E-29 (U-H), E-30 (E-J), E-31 (U-I), E-32 (E-K), E-33 (E-L), E-34 (U-J), E-35 (E-N), E-36 partida de teste 2.
   - **Marco 5:** E-37 (E-M), E-38 (U-L).
   - **Marco 6:** E-39 a E-45 (A-A a A-G).
2. **Lacunas levadas ao dono** (todas as recomendações aceitas, salvo o Figma):
   - **Figma:** sai do roteiro. No lugar, a etapa Sem PR **Proposta de design** (E-05; agente, com o aval do dono; sem dependências): o agente busca referências profissionais de pixel art e monta o `docs/guia-visual.md` (referências, paletas e fontes candidatas, grade de 16×16, layout da mesa e regras de estilo), para que toda a arte siga um só padrão. O dono aprova, pede ajustes e aponta o que não gostou. Toda PR com tela, a partir da E-13, só fica pronta se seguir o guia.
   - **Protótipo visual (E-06):** branch `prototype/visual`, criada a partir da `main` depois do esqueleto; depende da E-02 e da E-05; a escolha da paleta e da fonte vai para a seção 11 num commit de documentação, que também marca o Status.
   - **Tema final:** a E-13 (U-C) põe a paleta e a fonte no `tema.css` e instala o Fontsource; não há etapa à parte.
   - **PWA por último:** a E-45 (A-G) depende também da E-41, da E-43 e da E-44, para que o merge dela feche de fato o MVP.
3. **Preenchido a partir dos tickets, sem decisão nova:**
   - o campo Regras das etapas de servidor e de interface, tirado do escopo de cada uma;
   - a VEN-05 (lembrete das cartas) na E-15;
   - o campo do custo da votação no formulário, na E-24;
   - os esquemas Zod do protocolo na E-09, o primeiro consumidor;
   - CONF-01, ELI-04 e APR-03 listadas como regras sem código;
   - na E-39, a nota de que a seção 11.1 passa a dizer que as skills estão instaladas.

   Um script conferiu que todas as 130 regras das seções 6, 9 e 11 aparecem no roteiro e que nenhuma dependência aponta para uma etapa posterior.
4. **Especificação:**
   - a seção 16 virou um link para o roteiro;
   - ARQ-12 ganhou a nota das migrações a partir do MVP no ar;
   - a linha "Testes" da seção 10 diz só Chromium e 90% no `engine`, e a árvore do repositório ganhou o `docs/roteiro-mvp.md`;
   - ARQ-11 tem a tabela `sessoes`, ARQ-04 tem o histórico vindo do `Estado`, e SALA-08 está no Marco 1;
   - em T-09, o token do CI é o `CLOUDFLARE_API_TOKEN`;
   - VIS-02 adia a vibração para depois do MVP;
   - VIS-05: os sons saem do `prototype/sounds`, e a paleta e a fonte, do protótipo visual a partir da proposta de design;
   - a linha "Ferramentas" da seção 11 tira o Figma;
   - a seção 11.1 aponta para `~/Downloads/repos/skills`.

Nenhum termo novo do domínio ("proposta de design" e "guia visual" são do processo). Sem ADR: tudo é fácil de reverter antes de haver código.
