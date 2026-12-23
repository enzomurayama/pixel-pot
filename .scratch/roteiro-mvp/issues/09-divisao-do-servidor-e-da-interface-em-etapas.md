# Divisão do servidor e da interface em etapas

Type: grilling
Status: open
Blocked by: 05, 06

## Question

Em [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md), cada marco ganhou um escopo, e as PRs dentro dele podem ser por camada. Em quais etapas se divide o trabalho fora do `engine`, marco a marco, e em que ordem? Isso inclui o Durable Object (PartyServer, tabelas `estado` e `eventos`, alarme único, presença, handshake de versão), o cliente (store Zustand, roteador mínimo, telas, modais) e a instalação de uma vez dos componentes 8bitcn `radix/` que o MVP usa, na primeira etapa de interface. Também entra em quais etapas do `engine` cada uma depende (o par deste ticket é [Divisão do engine em PRs](08-divisao-do-engine-em-prs.md)).
