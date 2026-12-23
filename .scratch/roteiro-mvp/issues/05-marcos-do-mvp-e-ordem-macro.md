# Marcos do MVP e ordem macro

Type: grilling
Status: resolved
Blocked by: 01

## Question

Quais são os marcos até o MVP e em que ordem os grandes blocos entram? Em particular: qual é a primeira versão jogável (por exemplo, sem aprimoramentos); se um esqueleto de ponta a ponta vai ao ar antes das regras; se o protótipo visual vem antes do `engine` ou em paralelo.

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas.

1. **Fim do MVP:** o MVP é a especificação inteira: todas as regras da seção 6 (com aprimoramentos, catálogo e personalizados), a arquitetura da seção 9, o visual final da seção 11 e a PWA instalável com Wake Lock. Fica de fora só o que a própria especificação deixa para depois: potes paralelos (APO-07), limite de criação de salas por IP (seção 10.1) e domínio próprio (D-8). A "versão jogável" é um marco intermediário.
2. **Marcos, nesta ordem:**

   | Marco | O que fica jogável ou visível ao fim dele | Inclui |
   |---|---|---|
   | **1. Esqueleto no ar** | Criar a sala, entrar com o apelido e ver o lobby em tempo real, no `workers.dev` | Primeira PR (monorepo, CI, deploy); pré-requisitos do primeiro deploy (Sem PR); etapa de documentação; handshake de versão do protocolo (ARQ-10) e `versaoEsquema` com validação Zod e a tela "esta sala expirou" (ARQ-12); desenho da mesa no Figma (Sem PR) e protótipo visual (fonte e paleta), em paralelo |
   | **2. Mesa jogável** | Uma partida completa sem aprimoramentos (o caminho de PERS-08) | SALA-01 a 08 e SALA-11 a 15; ORD; APO; VEN-01 a 07 (com anular); ELI-01 a 08 (com eliminação e vencedor manuais); CONF; INA-01, INA-03 e INA-04; LID-01 e LID-03; o alarme único (ARQ-08); telas com o visual do protótipo; **partida de teste 1** |
   | **3. Mesa robusta** | A mesa não trava com celular bloqueado, líder sumido ou aparelho trocado | Votação (INA-02, SALA-10); presença por ping (ARQ-09, INA-05); assumir liderança (LID-02); reatribuir assento (SALA-09) |
   | **4. Aprimoramentos do catálogo** | O twist jogável | APR; EFE; CAT; fase de compras; sigilo das visões; revelação; efeitos físicos; liga/desliga dos pré-definidos (PERS-01, PERS-05, PERS-06); **partida de teste 2**, com revisão dos preços do catálogo |
   | **5. Personalizados** | O líder cria os próprios aprimoramentos | PERS-02 a 04 e PERS-07 a 12 (formulário, ícones e cores) |
   | **6. Acabamento** | O MVP no ar | Revisão das skills `pixelfx` e `codixel` no início; sprites quadro a quadro e animações do Motion (VIS-02, VIS-03); efeitos de vitória, eliminação e aprimoramento; sons (escolha e tabela do `tocarSom`); vibração em "sua vez"; PWA instalável e Wake Lock |

3. **Por que robustez antes dos aprimoramentos:** o `VOTO_DUPLO` (EFE-07, CAT-08) depende da votação, e a partida de teste que calibra os preços rende mais numa mesa que não trava (T-02). A partida de teste 1 pode reordenar os marcos que ainda não começaram.
4. **Esqueleto de ponta a ponta antes das regras:** o Marco 1 passa por todas as camadas (`engine`, Durable Object com as tabelas `estado` e `eventos`, PartyServer, WebSocket, Zustand) com o tema provisório. O risco da stack está na integração, não nas regras. Por isso, os pré-requisitos do primeiro deploy (conta e token) caem no Marco 1.
5. **Marcos verticais, PRs que podem ser por camada:** cada marco termina com algo jogável ou visível no deploy. Dentro dele, as PRs do `engine` (puras e testáveis) podem vir antes da PR que liga o servidor e a interface àquelas regras.
6. **Etapas visuais:** o Figma e o protótipo visual ficam no Marco 1, em paralelo ao esqueleto. O protótipo cobre só fonte e paleta, e as etapas de tela da Mesa jogável dependem dele (VIS-04, VIS-05). Os sons ficam no Acabamento. Até o Acabamento, as telas usam a paleta e a fonte finais com transições simples, e os ícones dos aprimoramentos são provisórios. A revisão de `pixelfx` e `codixel` abre o Acabamento.
7. **Etapa de documentação:** é uma etapa PR pequena no Marco 1 (mover o glossário para `GLOSSARY.md`, com um link na seção 3, e criar `docs/agents/`). Pode correr em paralelo à primeira PR de código, mas precisa ser mesclada antes de qualquer PR do `engine`.
8. **Versão do esquema até o MVP:** até o MVP ficar pronto, uma mudança no formato do estado só aumenta a `versaoEsquema`, e as salas antigas expiram. As migrações com teste do ARQ-12 passam a ser obrigatórias depois do MVP. ⚠ Isso ajusta o ARQ-12 [Decidido]: o ticket "Montar o roteiro" acrescenta ao ARQ-12 a nota "migrações obrigatórias a partir do MVP no ar".
9. **Partidas de teste:** cada marco jogável fecha com uma etapa Sem PR do dono: jogar uma partida real com os amigos no deploy e registrar o que muda. São duas, no fim da Mesa jogável e no fim dos Aprimoramentos do catálogo, e a segunda inclui a revisão dos preços do catálogo (seção 6.12).
10. **Os marcos não são barreiras; as partidas de teste são:** a ordem vem dos campos `Depende de` das etapas, e uma etapa de um marco pode começar antes de o marco anterior terminar. A exceção são as partidas de teste: cada uma é dependência da primeira etapa do marco seguinte (a 1 bloqueia a Mesa robusta, e a 2 bloqueia os Personalizados).

Vocabulário: "marco", "partida de teste" e os nomes dos marcos são termos do processo, definidos no cabeçalho de `docs/roteiro-mvp.md`, e não vão para o glossário. Sem ADR: o roteiro é fácil de reverter.
