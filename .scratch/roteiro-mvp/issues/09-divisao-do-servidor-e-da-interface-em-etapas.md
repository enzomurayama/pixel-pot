# Divisão do servidor e da interface em etapas

Type: grilling
Status: open
Blocked by: 05, 06

## Question

Em [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md), cada marco ganhou um escopo, e as PRs dentro dele podem ser por camada. Em quais etapas se divide o trabalho fora do `engine`, marco a marco, e em que ordem? Isso inclui o Durable Object (PartyServer, tabelas `estado` e `eventos`, alarme único, presença, handshake de versão), o cliente (store Zustand, roteador mínimo, telas, modais) e a instalação de uma vez dos componentes 8bitcn `radix/` que o MVP usa, na primeira etapa de interface. Também entra em quais etapas do `engine` cada uma depende (o par deste ticket é [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md)).

Por [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md), ficam só no servidor: token e `RECONECTAR` (SALA-08), o link do `REATRIBUIR_ASSENTO` (SALA-09), o ID da sala (SALA-12), a limpeza de 1 h (SALA-13), o log de eventos e o descarte de `idComando` repetido (CONF-04). O servidor injeta o `contexto { agora, conectados, semente? }` em todo comando, e a ordem do servidor e da interface no Marco 4 também é decidida aqui.
