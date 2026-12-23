# Divisão do servidor e da interface em etapas

Type: grilling
Status: resolved
Blocked by: 05, 06

## Question

Em [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md), cada marco ganhou um escopo, e as PRs dentro dele podem ser por camada. Em quais etapas se divide o trabalho fora do `engine`, marco a marco, e em que ordem? Isso inclui o Durable Object (PartyServer, tabelas `estado` e `eventos`, alarme único, presença, handshake de versão), o cliente (store Zustand, roteador mínimo, telas, modais) e a instalação de uma vez dos componentes 8bitcn `radix/` que o MVP usa, na primeira etapa de interface. Também entra em quais etapas do `engine` cada uma depende (o par deste ticket é [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md)).

Por [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md), ficam só no servidor: token e `RECONECTAR` (SALA-08), o link do `REATRIBUIR_ASSENTO` (SALA-09), o ID da sala (SALA-12), a limpeza de 1 h (SALA-13), o log de eventos e o descarte de `idComando` repetido (CONF-04). O servidor injeta o `contexto { agora, conectados, semente? }` em todo comando, e a ordem do servidor e da interface no Marco 4 também é decidida aqui.

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas. Os rótulos `S-A` a `S-E` e `U-A` a `U-L` são provisórios, como os `E-A` a `E-M` de [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md): os IDs `E-xx` definitivos saem em "Montar o roteiro".

1. **Servidor como cano genérico:** o servidor do Marco 1 não conhece nenhum comando. Ele recebe a mensagem, valida com Zod, chama `aplicar(estado, comando, contexto)`, grava `estado`, `eventos` e `sessoes` na mesma transação e manda a cada conexão a **visão inteira** dela (`visaoDoJogador`), sem diffs. As etapas E-B a E-M do `engine` não precisam de PR no servidor. Só voltam a ele o alarme (Marco 2), a presença por ping (Marco 3) e a reatribuição de assento (Marco 3). O `contexto` leva sempre `agora` e uma `semente` gerada a cada comando e gravada no evento. Até a presença por ping, `conectados` são os WebSockets abertos (`getWebSockets`).
2. **Protocolo no `engine`:** os esquemas Zod das mensagens (cliente → servidor: comando com `idComando` e `versao`; servidor → cliente: visão, erro, sala expirada, versão incompatível) ficam em `packages/engine/src/protocolo/`, separados das regras. Uma mudança incompatível sobe a `VERSAO_PROTOCOLO`, não a `VERSAO_ESQUEMA`.
3. **Criação da sala:** só por `POST /api/salas`. O Worker gera o ID longo (SALA-12) e inicializa o Durable Object com `estadoInicial` e a configuração padrão. Conectar a um Durable Object sem `estado` (nunca criado ou já limpo pela SALA-13) é recusado com `SALA_INEXISTENTE`, e o cliente mostra a mesma tela "esta sala expirou, crie outra" do ARQ-12. Isso evita que um link antigo recrie uma sala vazia com o mesmo ID.
4. **Token no Marco 1 e tabela `sessoes`:** a SALA-08 (token e `RECONECTAR`) passa do Marco 2 para o Marco 1, como já se fez com SALA-01 a 03. Os tokens e, no Marco 3, os códigos de uso único da SALA-09 ficam numa terceira tabela, `sessoes` (token → id do jogador), gravada na mesma transação. O token nunca vai para `eventos`. ⚠ Isso ajusta o ARQ-11 ("duas tabelas"): "Montar o roteiro" registra a nota.
5. **Handshake:** a versão do protocolo vai na query do WebSocket (`?v=1`), e o servidor recusa no `onConnect` com um código de fechamento próprio, o que faz o cliente recarregar (ARQ-10). O token não vai na URL, porque ela pode aparecer no Workers Logs: vai na primeira mensagem, o `RECONECTAR(token)` da seção 5.2. Sem token, a pessoa é um **visitante**: no lobby, vê a lista de apelidos e o campo para entrar até mandar `ENTRAR`, cuja resposta traz o token; durante a partida, vê só "partida em andamento; o link volta a aceitar jogadores no lobby", sem a mesa.
6. **8bitcn de uma vez, logo cedo:** a U-A depende só do esqueleto e corre em paralelo à E-A, porque as variantes `radix/` saem do registro no próximo lançamento do 8bitcn. Lista inicial (ajustável na PR): `button`, `input`, `label`, `dialog`, `alert-dialog`, `card`, `badge`, `switch`, `select`, `radio-group`, `checkbox`, `progress`, `toast`/`sonner`, `tooltip`, `sheet` ou `drawer`, `separator` e `tabs`; o que faltar vem do shadcn/ui (Radix). Os tokens do shadcn (`--primary`, `--background`…) viram apelidos no `tema.css` para os nomes do jogo (VIS-04). Não há página de vitrine. Pronto quando: todos instalados, `check` verde e nenhuma cor literal nos componentes (`grep`).
7. **Ordem intercalada:** cada etapa de interface depende da etapa do `engine` que lhe dá os comandos e corre em paralelo à etapa seguinte da fila. Quando o pedaço do servidor é pequeno e tem tela correspondente, os dois vão numa PR vertical. As etapas de tela da Mesa jogável em diante dependem também do protótipo visual (decisão 6 de [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md)).
8. **Histórico no `Estado`:** o `engine` mantém no `Estado` um `historico` público da partida atual (apostas, compras reveladas, vencedores, eliminações), filtrado por `visaoDoJogador`. A tabela `eventos` fica só para depurar e reproduzir partidas: mandar o log cru ao cliente vazaria os `COMPRAR` secretos (APR-09). ⚠ Isso ajusta o ARQ-04 ("fonte do histórico que o app mostra"): "Montar o roteiro" registra a nota. Entra na fila do `engine` uma etapa nova, **E-N** (`feat/match-history`, vertical, com a gaveta do histórico na tela), no fim do Marco 4.
9. **Códigos de erro:** o `engine` exporta a união `CodigoErro`, e o cliente tem um `Record<CodigoErro, string>` com as mensagens em português; um código sem tradução quebra o `tsc`. A PR do `engine` que cria um código acrescenta a linha da mensagem no arquivo do cliente, a única coisa do cliente que uma PR do `engine` toca. O erro de um comando recusado vai só para quem o enviou, num toast.
10. **As etapas, marco a marco:**

    **Marco 1, Esqueleto no ar**

    | | Branch | Escopo | Depende de |
    |---|---|---|---|
    | S-A | `feat/server-room` | `POST /api/salas`; Durable Object com PartyServer e hibernação; tabelas `estado`, `eventos` e `sessoes`; cano genérico (item 1); descarte de `idComando` repetido (CONF-04); validação do `versaoEsquema` e "sala expirou" (ARQ-12); `SALA_INEXISTENTE`. O `@cloudflare/vitest-plugin` entra aqui | E-A |
    | S-B | `feat/server-session` | Handshake (ARQ-10), token e `RECONECTAR` (SALA-08), visão de visitante, `conectados` pelos sockets abertos | S-A |
    | U-A | `feat/ui-components` | Os componentes 8bitcn `radix/` do MVP, de uma vez (item 6) | Só o esqueleto |
    | U-B | `feat/client-lobby` | Store Zustand, roteador mínimo (`/` e `/s/:id`), conexão PartySocket, tela inicial (criar sala), entrar com o apelido, lobby em tempo real, trocar apelido, telas de sala expirada, de recarga e de partida em andamento, `Record<CodigoErro, string>`; Playwright com o teste do Marco 1 (fecha o marco) | S-B, U-A |

    **Marco 2, Mesa jogável**

    | | Branch | Escopo | Depende de |
    |---|---|---|---|
    | U-C | `feat/ui-room-setup` | Formulário do `CONFIGURAR_SALA` (esquema Zod compartilhado, aviso da SALA-05), "começar jogo" com modal e resumo, mesa com a ordem sorteada (circular, oval ou lista compacta, VIS-02), saldos, pote e ante | E-B, U-B, protótipo visual |
    | U-D | `feat/ui-betting` | Ações na vez (passar, cobrir, aumentar, máximo/all-in, sair), teto, de quem é a vez, modais com o saldo depois (CONF-02, CONF-03, pré-visualizado pelo `engine`) | E-C, U-C |
    | U-E | `feat/ui-settlement` | Aguardando rodada real, iniciar, declarar vencedores, anular, resultado da liquidação, `FIM` e nova partida | E-D, U-D |
    | S-C | `feat/turn-deadline` (vertical) | Alarme único (`setAlarm`/`onAlarm` com `proximoPrazo`), `TEMPO_ESGOTADO`, limpeza de 1 h (SALA-13, prazo só do servidor), contador do prazo na tela fechando o modal aberto (INA-03); testes com `runDurableObjectAlarm()` | E-E, U-E |
    | U-F | `feat/ui-leader-controls` | Menu do líder (eliminar, vencedor manual, remover, passar liderança, com modais), telas de espectador e de mesa; Playwright com o teste dos 3 jogadores (fecha o marco) | E-F, S-C |

    Depois vem a partida de teste 1.

    **Marco 3, Mesa robusta.** Toda etapa do marco sem outra dependência dentro dele depende da **partida de teste 1** (a E-G já dependia; a S-E passa a depender também).

    | | Branch | Escopo | Depende de |
    |---|---|---|---|
    | U-G | `feat/ui-vote` | Abrir votação (modal com o custo), votar, turno pausado, resultado | E-G, U-F |
    | S-D | `feat/presence` (vertical) | Ping de 10 a 15 s no cliente, `setWebSocketAutoResponse` no `onStart`, `conectados` pelo timestamp do ping, verificação de 30 s como prazo do alarme; na tela, indicador de offline no assento, botão "assumir liderança" (LID-02) e turno de 10 s | E-H, S-C |
    | S-E | `feat/seat-reassign` (vertical) | `REATRIBUIR_ASSENTO` (só do servidor): código de uso único em `sessoes` que invalida o token antigo; link `/s/<id>#r=<codigo>` (no fragmento, fora do servidor e dos logs), consumido pelo `RECONECTAR`; modal do líder com o link e o botão de compartilhar; Playwright com o teste de recarga e reatribuição (fecha o marco) | U-F, partida de teste 1 |

    **Marco 4, Aprimoramentos do catálogo.** Nenhuma etapa toca o servidor: o sigilo já sai pela visão de cada conexão.

    | | Branch | Escopo | Depende de |
    |---|---|---|---|
    | U-H | `feat/ui-catalog-toggle` | Catálogo no lobby com liga/desliga, preço "2x = 20", moldura dos oficiais, ícones provisórios, resumo dos ativos no modal de começar | E-I, U-F |
    | U-I | `feat/ui-shop-phase` | Fase de compras (lista, alvo, modal com custo, alvo e efeito, "não comprar", prazo), saldo dos outros como antes das compras, revelação com os banners dos efeitos físicos (APR-15), lista "efeitos a cumprir" e o modal do líder ao iniciar a rodada real | E-J, U-H |
    | U-J | `feat/ui-effects` | Visual da E-K e da E-L: aviso privado ao alvo (APR-10), "aumentar" bloqueado, voto duplo na votação, escudo, sabotagem e reflexo na revelação, bônus e seguro na liquidação | E-L, U-I, U-G |
    | E-N | `feat/match-history` (vertical) | Histórico no `Estado` filtrado pela visão (item 8) e a gaveta do histórico; Playwright com o teste da compra secreta (fecha o marco) | E-L, U-J |

    Depois vem a partida de teste 2, com a revisão dos preços. Na fila do `engine`, a E-M passa a vir depois da E-N.

    **Marco 5, Personalizados**

    | | Branch | Escopo | Depende de |
    |---|---|---|---|
    | U-L | `feat/ui-custom-upgrades` | Formulário do personalizado (físico ou financeiro, tipo e parâmetro, alvo, preço em passos de 0,5x com o aviso, nome até 30, descrição até 140, no máximo 20), ícone (8 a 12, provisórios até o Acabamento) e cor da paleta (PERS-11), moldura genérica (PERS-10), editar e desligar, texto sempre como texto; Playwright com o teste do Marco 5 (fecha o marco) | E-M, U-H |

    O Acabamento continua na névoa "Etapas do Acabamento".

11. **Ajustes em tickets anteriores:** a SALA-08 sai do Marco 2 ([Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md)) e entra no Marco 1, na S-B; a fila do `engine` de [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md) ganha a E-N entre a E-L e a E-M.

Vocabulário: o termo **Visitante** entrou no glossário (seção 3 da especificação), distinto do espectador (ELI-05). `contexto`, `sessoes`, os códigos de erro e o protocolo são detalhes de implementação. Sem ADR: os ajustes do ARQ-04 e do ARQ-11 são fáceis de reverter antes de haver código.
