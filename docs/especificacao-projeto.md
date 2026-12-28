# Pixel Pot: especificação do projeto

| Campo | Valor |
|---|---|
| Projeto | Pixel Pot (`pixel-pot`) |
| Tipo | Web app que funciona como mesa de apostas virtual para jogos de cartas presenciais |
| Estado | Em implementação: ver [`docs/roteiro-mvp.md`](roteiro-mvp.md) |
| Última revisão | 28/12/2026 |
| Idioma do produto | Português do Brasil |
| Público deste documento | Quem for continuar o projeto, pessoa ou assistente de IA |

---

## 0. Como usar este documento

Este documento é a **fonte da verdade** das regras do projeto. Ele reúne a proposta, as regras, a arquitetura e as decisões, com os motivos. A precedência é esta: as regras da seção 6, depois o resto deste documento, depois o [roteiro](roteiro-mvp.md) e por último o código. Código que contraria uma regra é bug.

**Etiquetas de origem** (toda regra tem uma):

| Etiqueta | Significado |
|---|---|
| **[Decidido]** | Escolha explícita do dono do projeto. Só muda com a aprovação dele. |
| **[Padrão]** | Recomendação técnica assumida sem discussão explícita. Vale até alguém mudar. |
| **[Em aberto]** | Precisa de decisão. Fica na seção 13, com uma recomendação. Em 28/12/2026 não há nenhuma pendente. |
| **⚠ P-xx / T-xx** | A regra tem um problema apontado numa revisão (seção 14). Não implemente sem resolver o problema citado. Em 28/12/2026 nenhuma regra tem essa marca. |

**IDs:** cada regra tem um ID estável (por exemplo, `APO-07`). Use os IDs em discussões, testes e commits. Não renumere: se uma regra sair, marque-a como removida. Os outros IDs do texto são os das decisões e dos seus motivos (`D-x`, `P-xx`, `T-xx` e `G-xx`, seções 13 a 15) e os das etapas (`E-xx`), que o [roteiro](roteiro-mvp.md) agrupa em marcos.

**Instruções para assistentes de IA:**

1. Antes de propor código, leia as regras do assunto (seção 6), as fases e os comandos que ele toca (seção 5) e a arquitetura (seção 9). As regras da seção 6 prevalecem sobre qualquer outro trecho. As seções 13 a 15 dizem o motivo das decisões e o que já foi recusado: leia o item antes de propor mudar uma regra.
2. Não implemente regras marcadas com ⚠ até o problema citado ser decidido. Pergunte ao dono do projeto.
3. Se algo não estiver coberto pelas regras, pergunte em vez de inventar. Ao sugerir algo, diga se muda uma regra [Decidido].
4. O app **não conhece o jogo de cartas**. Nenhuma regra pode depender de qual jogo está sendo jogado.
5. Use os termos do [glossário](../GLOSSARY.md) no código e na interface.

---

## 1. Resumo

- Os amigos jogam com um **baralho real**. O celular de cada um controla o **dinheiro virtual**: saldos, apostas, pote, vencedor e eliminações.
- Serve para **qualquer jogo de cartas**. O app não conhece as regras do jogo. O líder da sala declara quem venceu cada rodada.
- O diferencial são os **aprimoramentos**: o dinheiro virtual compra efeitos que ajudam quem compra ou atrapalham os outros. Os efeitos podem ser **executados pelo app** (dinheiro, restrições, defesas) ou **físicos** (o app só anuncia e eles são cumpridos na base da honra). As compras são secretas até a revelação.
- Cada rodada segue a ordem: **ante → compras (secretas e simultâneas) → apostas (em turnos) → revelação → rodada real com as cartas → liquidação**.
- Entrada por **link**, só com apelido, sem login e sem instalar nada. A mesma sala pode receber várias partidas seguidas.
- Funciona no **celular, no tablet e no notebook**: a interface se adapta à tela (VIS-02).
- Visual em **pixel art** com animações bem acabadas.
- Stack: TypeScript, React + Vite, Cloudflare Workers + Durable Objects (uma instância por sala), tudo no plano gratuito.
- O dinheiro é **sempre virtual**: não há compra de fichas nem prêmio real.

## 2. Visão

O app é uma **mesa de apostas auxiliar**: não substitui o baralho nem conhece o jogo, só controla o dinheiro virtual e vende os aprimoramentos (seção 1).

Como não existe compra de fichas nem prêmio real, o app fica fora da regulação de apostas (no Brasil, a Lei 14.790/2023).

## 3. Glossário

O glossário fica no [`GLOSSARY.md`](../GLOSSARY.md), na raiz do repositório.

## 4. Papéis

| Papel | Quem | O que faz |
|---|---|---|
| **Líder** | Quem cria a sala | Joga normalmente e também controla a mesa: configura a sala (incluindo quais aprimoramentos valem e os personalizados, seção 6.10), começa o jogo, inicia a rodada real, declara o(s) vencedor(es) da rodada, anula a rodada, elimina jogadores e declara o vencedor da partida manualmente (ELI-06, ELI-07), começa uma nova partida na mesma sala (SALA-14), remove jogadores da sala, reatribui assentos a outro aparelho e pode passar a liderança. |
| **Jogador** | Quem entra pelo link | Aposta (passar, cobrir, aumentar, sair, máximo) e compra aprimoramentos na fase de compras. Pode abrir uma votação paga para tirar da rodada o jogador da vez (INA-02), assumir a liderança se o líder ficar offline (LID-02) e sair da sala (SALA-16). |
| **Líder eliminado** | O líder depois de eliminado | Não aposta mais, mas mantém os controles do líder. **[Decidido]** |

O líder declara o vencedor e também joga. O conflito de interesse é aceito, porque o jogo é entre amigos. **[Decidido]**

## 5. Fluxo da partida

```
LOBBY
  → SORTEIO da ordem dos jogadores
  → [loop de rodadas]
      ANTE (todos pagam o valor mínimo para o pote, automaticamente)
      → COMPRAS (simultâneas e secretas; no máximo 1 aprimoramento por jogador)
      → APOSTAS (em turnos, na ordem da mesa)
        na sua vez: passar ou cobrir / aumentar / sair / máximo
      → REVELAÇÃO das compras para todos
      → AGUARDANDO RODADA REAL (efeitos físicos cumpridos; o líder inicia)
      → RODADA REAL (com o baralho físico)
      → LÍDER DECLARA O(S) VENCEDOR(ES)
      → LIQUIDAÇÃO: pote pago, efeitos aplicados, eliminações, ordem avança no sentido horário
  → FIM (resta 1 jogador, todos seriam eliminados juntos (ELI-08), ou o líder declara o vencedor da partida)
  → NOVA PARTIDA na mesma sala (o líder volta ao LOBBY) ou a sala é abandonada
```

### 5.1 Máquina de estados

| Fase | Começa quando | Quem age | Termina quando | Vai para |
|---|---|---|---|---|
| `LOBBY` | A sala é criada, o líder pede uma nova partida depois do `FIM`, ou o último jogador sai da sala, em qualquer fase (SALA-16) | Líder configura; jogadores entram | Líder começa o jogo (mínimo de 2 jogadores conectados, SALA-11) | `SORTEIO` |
| `SORTEIO` | O jogo começa | Sistema | Imediatamente; cobra o ante da primeira rodada | `COMPRAS`, ou `APOSTAS` se nenhum aprimoramento estiver ativo (PERS-08) |
| `COMPRAS` | Começa uma rodada (o ante já foi cobrado de todos) | Todos os jogadores não eliminados, ao mesmo tempo | Todos escolheram (ou só faltam desconectados, INA-05), o prazo (tempo de turno) acabou, ou só resta 1 ativo. Pulada se nenhum aprimoramento estiver ativo | `APOSTAS`, ou `LIQUIDACAO` se só resta 1 |
| `APOSTAS` | A fase de compras fecha (os efeitos que agem nas apostas já valem), ou a rodada começa sem fase de compras | Jogador da vez; qualquer jogador pode abrir uma votação contra ele | Todos os ativos igualaram a maior aposta, ou só resta 1 ativo | `AGUARDANDO_RODADA_REAL`, ou `LIQUIDACAO` se só resta 1 |
| `AGUARDANDO_RODADA_REAL` | A fase de apostas fecha com 2 ou mais ativos e as compras são reveladas | Jogadores cumprem os efeitos físicos; líder | Líder inicia a rodada real, ou só resta 1 ativo (APO-09) | `RODADA_REAL`, ou `LIQUIDACAO` se só resta 1 |
| `RODADA_REAL` | Líder inicia | Jogo físico; líder | Líder declara o(s) vencedor(es) ou anula a rodada, ou só resta 1 ativo (APO-09) | `LIQUIDACAO` |
| `LIQUIDACAO` | Vencedor declarado, vitória automática ou rodada anulada (VEN-06) | Sistema | Imediatamente; se a partida continua, cobra o ante da próxima rodada | `COMPRAS` (nova rodada; ou `APOSTAS`, sem aprimoramentos ativos) ou `FIM` |
| `FIM` | Resta 1 jogador, todos seriam eliminados na mesma liquidação (ELI-08), ou o líder declara o vencedor da partida em qualquer fase (ELI-07) | Líder | Líder pede uma nova partida | `LOBBY` |

### 5.2 Comandos

O cliente só envia comandos. O servidor valida cada um contra o estado atual (seção 9).

| Comando | Quem envia | Fase | Modal de confirmação | Regras |
|---|---|---|---|---|
| **Sala e lobby** | | | | |
| `ENTRAR(apelido)` | Qualquer pessoa com o link | `LOBBY` | Não | SALA-02, SALA-07, CONF-04, VIS-07 |
| `TROCAR_APELIDO(apelido)` | Jogador sentado | `LOBBY` | Não | SALA-02 |
| `RECONECTAR(token, link)` | Jogador já sentado, com o token ou com um link de reatribuição | Qualquer; o link, fora de `COMPRAS` e `APOSTAS` | Não | SALA-08, SALA-09 |
| `SAIR_DA_SALA` | Jogador sentado, também o líder ou um eliminado | Qualquer | Sim | SALA-16 |
| `CONFIGURAR_SALA(...)` | Líder | `LOBBY` | Não (o resumo aparece ao começar o jogo), a não ser para excluir um personalizado (PERS-02) | SALA-04 a 06, SALA-10, SALA-15, PERS-* |
| `COMECAR_JOGO` | Líder | `LOBBY` | Sim, com o resumo dos aprimoramentos ativos | SALA-11, CONF-02 |
| `NOVA_PARTIDA` | Líder | `FIM` | Sim | SALA-14 |
| **Compras** | | | | |
| `COMPRAR(compras, aprimoramento, alvo)` | Jogador não eliminado | `COMPRAS` | Sim, mostrando custo, alvo e efeito | APR-04, APR-09, APR-18, CONF-04 |
| `NAO_COMPRAR(compras)` | Jogador não eliminado | `COMPRAS` | Sim | APR-04, CONF-04 |
| **Apostas** | | | | |
| `PASSAR` | Jogador da vez, se ninguém aumentou | `APOSTAS` | Sim | APO-03 |
| `COBRIR` | Jogador da vez, se alguém aumentou | `APOSTAS` | Sim | APO-03 |
| `AUMENTAR(novoTotal)` | Jogador da vez | `APOSTAS` | Sim, mostrando o novo total ("Aumentar para 50") | APO-03, APO-05, APO-12 |
| `MAXIMO` | Jogador da vez | `APOSTAS` | Sim, mostrando o valor | APO-03, APO-07 |
| `SAIR` | Jogador da vez | `APOSTAS` | Sim | APO-03 |
| `ABRIR_VOTACAO` | Jogador não eliminado (exceto o da vez), também quem já saiu da rodada | `APOSTAS`, uma vez por turno do alvo | Sim, mostrando o custo | INA-02 |
| `VOTAR(votacao, sim \| nao)` | Quem era eleitor na abertura (não eliminado e conectado), inclusive o alvo | Durante a votação | Sim | INA-02, CONF-04, EFE-11 |
| **Rodada real** | | | | |
| `INICIAR_RODADA_REAL` | Líder | `AGUARDANDO_RODADA_REAL` | Sim, com a lista de efeitos físicos a cumprir | VEN-01, APR-15 |
| `DECLARAR_VENCEDORES(ids)` | Líder | `RODADA_REAL` | Sim | VEN-02 a 04 |
| `ANULAR_RODADA` | Líder | `RODADA_REAL` | Sim | VEN-06 |
| **Controle da partida e liderança** | | | | |
| `ELIMINAR_JOGADOR(jogador)` | Líder | Qualquer, durante a partida | Sim | ELI-06 |
| `DECLARAR_VENCEDOR_PARTIDA(jogador)` | Líder | Qualquer, durante a partida | Sim | ELI-07 |
| `REMOVER_JOGADOR(jogador)` | Líder | Qualquer | Sim | INA-04 |
| `REATRIBUIR_ASSENTO(jogador)` | Líder | Qualquer | Sim; mostra o link de uso único | SALA-09 |
| `PASSAR_LIDERANCA(jogador)` | Líder | Qualquer | Sim | LID-01, LID-03 |
| `ASSUMIR_LIDERANCA` | Qualquer jogador conectado, quando o líder está offline há 2 min | Qualquer | Sim | LID-02 |
| **Sistema** | | | | |
| `TEMPO_ESGOTADO` | Sistema (alarme) | `COMPRAS`, `APOSTAS`, votação | — | INA-01, INA-02, ARQ-08 |
| `LIDER_OFFLINE` | Sistema (alarme): libera o botão "assumir liderança" | Qualquer | — | LID-02, ARQ-09 |
| `VERIFICAR_PRESENCA` | Sistema (alarme a cada 30 s, e quando alguém se conecta ou cai): atualiza quem está conectado | Qualquer | — | ARQ-09, INA-05, LID-02 |

## 6. Regras

### 6.1 Sala e entrada (`SALA`)

- **SALA-01** Um jogador cria a sala, vira o líder e recebe um **link de convite** para enviar aos outros. **[Decidido]**
- **SALA-02** Quem abre o link entra **naquela sala**, informando só um apelido, sem login. **[Decidido]**
  - O apelido tem de 1 a 12 caracteres, sem espaços no começo e no fim. (Era de 16; o dono baixou para 12 no protótipo visual em 24/12/2026, para o nome caber na mesa.)
  - Não tem caracteres invisíveis, a não ser os que fazem parte de um emoji. **[Decidido]** (dono, 26/12/2026, depois da revisão do projeto)
  - É único na sala, sem diferenciar maiúsculas de minúsculas: se "Enzo" já está sentado, "enzo" é recusado. Dois apelidos que só diferem em algo que a tela não mostra, como um espaço a mais no meio, também contam como iguais.
  - Pode ser trocado no lobby (`TROCAR_APELIDO`), mas não durante a partida. **[Decidido]**
- **SALA-03** A sala aceita de **2 a 10 jogadores**. **[Decidido]**
- **SALA-04** No lobby, o líder define o **saldo inicial** de cada jogador (faixa e padrão em SALA-15). **[Decidido]**
- **SALA-05** No lobby, o líder define o **valor mínimo** da rodada, que é cobrado como ante (APO-11); faixa e padrão em SALA-15. **[Decidido]** O saldo inicial precisa ser maior que o valor mínimo; o formulário avisa quando for menor que 10 vezes o mínimo, porque a partida acaba rápido demais. **[Padrão]**
- **SALA-06** No lobby, o líder define o **tempo de turno**, de 60 s por padrão (faixa em SALA-15). **[Decidido]**
- **SALA-07** A sala é **travada** durante a partida: ninguém entra depois que o jogo começa. No lobby, antes da primeira partida ou entre partidas, o link aceita novos jogadores. **[Padrão]**
- **SALA-08** O aparelho guarda um token da sessão. Se o app fechar ou a conexão cair, o jogador volta ao mesmo lugar. **[Padrão]** No roteiro, entra no Marco 1, com o lobby (E-10).
- **SALA-09** **Reatribuir assento:** o líder pode gerar um link de uso único que liga um novo aparelho a um assento existente e invalida o token antigo. Serve para quem trocou de celular, limpou o navegador ou abriu a sala em outro navegador. **[Decidido]** Detalhes **[Decidido]** (dono, 25/12/2026):
  - O token antigo só deixa de valer quando o link é **usado**, não quando é gerado. Nessa hora, o aparelho antigo perde o assento, mesmo conectado.
  - O link não expira com o tempo. Um link novo para o mesmo assento anula o anterior.
  - Vale para qualquer assento, também o de um eliminado e o do próprio líder. Por isso o líder tem os controles, com a saída da sala dentro deles (SALA-16), mesmo sozinho na sala.
  - Um aparelho que já tem **outro** assento na sala não pode usar o link: é recusado, fica com o assento que tem, e o link continua valendo.
  - Durante as fases de **compras e de apostas**, o link **não abre**: é recusado, continua valendo, e quem o abriu espera, com a página aberta, e entra quando as apostas fecharem, mesmo se a rodada acabar na hora, sem rodada real (APO-09), e a seguinte já começar. Sem isso, o líder abriria o link de um jogador em outro navegador e veria a compra secreta dele (APR-09). Vale para qualquer assento e também com os aprimoramentos desligados. O token do próprio aparelho (SALA-08) funciona em qualquer fase. **[Decidido]** (dono, 26/12/2026)
- **SALA-10** No lobby, o líder define o **custo da votação** (INA-02), em múltiplos do valor mínimo. Padrão: **5x** (faixa em SALA-15). **[Decidido]**
- **SALA-11** O líder só pode começar o jogo com pelo menos **2 jogadores conectados**. **[Decidido]**
- **SALA-12** O ID da sala no link de convite é **aleatório e longo**, impossível de adivinhar. **[Decidido]**
- **SALA-13** **Ciclo de vida:** o armazenamento da sala (estado e log de eventos) é apagado depois de **1 h sem atividade**, por um alarme do Durable Object. **[Decidido]** "Sem atividade" significa nenhum jogador conectado e nenhum comando nesse período; assim, uma rodada real longa, com os celulares conectados, não apaga a partida. **[Decidido]** Só contam os comandos dos jogadores: os do sistema, como o `TEMPO_ESGOTADO`, não são atividade, para uma partida abandonada também ser apagada. **[Decidido]** (dono, 24/12/2026)
- **SALA-14** **Nova partida na mesma sala:** depois do `FIM`, o líder pode começar uma nova partida sem criar outra sala. **[Decidido]** Detalhes **[Decidido]**:
  - A sala volta ao `LOBBY`. Continuam sentados todos os jogadores da sala, inclusive os eliminados da partida anterior; os removidos (INA-04) e quem saiu (SALA-16) não. Novos jogadores podem entrar pelo mesmo link, até o limite de 10 (SALA-03).
  - A configuração (saldo inicial, valor mínimo, tempo de turno, custo da votação, aprimoramentos ligados e personalizados) é mantida e pode ser editada no lobby (a lista só congela durante a partida, PERS-06).
  - Todos voltam ao saldo inicial, e a ordem é sorteada de novo.
  - Quem era líder no fim continua líder.
  - O log de eventos continua, separado por partida (ARQ-04).
- **SALA-15** **Faixas e padrões da configuração**, validados com Zod no formulário e no servidor. O aviso de SALA-05 (saldo inicial abaixo de 10 vezes o mínimo) continua. **[Decidido]**

  | Campo | Faixa | Padrão |
  |---|---|---|
  | Valor mínimo | inteiro, de 1 a 1.000 | 10 |
  | Saldo inicial | inteiro, maior que o valor mínimo, até 1.000.000 | 50x o valor mínimo (500 com o mínimo padrão) |
  | Tempo de turno | de 15 a 180 s | 60 s |
  | Custo da votação | de 1x a 20x o valor mínimo | 5x |

- **SALA-16** **Sair da sala:** qualquer jogador, também o líder ou um eliminado, pode sair da sala a qualquer momento, com modal. **[Decidido]** (dono, 25/12/2026) Detalhes **[Decidido]**:
  - No lobby, ele perde o assento e pode entrar de novo pelo link.
  - Na partida, vale o mesmo que na remoção (INA-04): o que ele já pôs no pote fica no pote, o saldo restante sai do jogo e ele sai da ordem; se for a vez dele, conta como "sair"; se sobrar um só ativo, ele vence (APO-09). Ele só pode entrar de novo quando a sala estiver no lobby (SALA-07).
  - Se quem sai é o líder, a liderança passa sozinha para um jogador conectado: o que está na sala há mais tempo. **[Padrão]** Sem nenhum outro conectado, passa para o mais antigo.
  - Quando o último jogador sai, a sala volta ao `LOBBY`, vazia, e o próximo a entrar vira o líder. **[Padrão]**
- **SALA-17** **Manual do jogo:** no lobby, um botão "Como jogar" abre as regras do jogo em linguagem de quem joga, para o líder, os outros jogadores e quem abriu o link e ainda não entrou. **[Decidido]** (dono, 26/12/2026)
  - Os valores do texto (saldo inicial, ante, tempo de turno e custo da votação) são os da sala.
  - O manual resume esta seção 6 e não cria regra. Se os dois discordarem, vale a seção 6, e quem muda uma regra aqui atualiza o manual na mesma PR.

### 6.2 Ordem dos jogadores (`ORD`)

- **ORD-01** A ordem é **sorteada** no começo do jogo e mostrada no app, para que todos se sentem assim na vida real. **[Decidido]**
- **ORD-02** A cada fim de rodada, a ordem **avança no sentido horário**. **[Decidido]**
- **ORD-03** Quem age primeiro na fase de apostas é o primeiro da ordem, e por isso muda a cada rodada. **[Padrão]**
- **ORD-04** Jogadores eliminados saem da ordem. **[Padrão]**

### 6.3 Fase de apostas (`APO`)

- **APO-01** Há **uma única fase de apostas por rodada**, antes da rodada real. **[Decidido]**
- **APO-02** As apostas são **em turnos**, na ordem da mesa, nunca simultâneas, porque cobrir e aumentar dependem do lance anterior. **[Padrão]**
- **APO-03** Opções na sua vez. **[Decidido]**
  - Se ninguém aumentou na rodada: **passar**, **aumentar**, **sair** ou **máximo**.
  - Se alguém aumentou: **cobrir** (igualar a maior aposta), **aumentar** de novo, **sair** ou **máximo**.
  - O botão **máximo** aposta até o teto (APO-07). Ele só se chama **all-in** quando o teto é o saldo inteiro do jogador.
- **APO-04** O **valor mínimo** para participar é **fixo** durante toda a partida. **[Decidido]**
- **APO-05** **Não há limite de aumentos** por fase. **[Decidido]**
- **APO-06** Um aumento reabre a vez de quem já tinha agido. A fase fecha quando todos os que continuam na rodada igualaram a maior aposta. **[Padrão]**
- **APO-07** **Teto da rodada:** o total que cada jogador pode apostar na fase de apostas, além do ante, é limitado à **menor pilha**: o menor saldo real entre os ativos no início da fase de apostas (depois do ante e das compras). O teto é calculado uma vez e não muda durante a fase, nem se o dono da menor pilha sair. Assim não existe pote paralelo. Os **potes paralelos** (all-in completo, como no poker) ficam para uma versão posterior. **[Decidido]**
  - Limitação conhecida e aceita: um jogador com pilha pequena limita o tamanho das apostas de todos naquela rodada.
- **APO-08** *(Removida em 23/12/2026 por P-02: ninguém chega a uma rodada com menos que o mínimo, porque ELI-01 elimina antes.)*
- **APO-09** Se todos saem menos um, ele **vence automaticamente** e a rodada real não acontece. **[Padrão]** Vale também quando uma eliminação manual (ELI-06), uma remoção (INA-04) ou uma saída da sala (SALA-16) deixa um só ativo depois da fase de apostas: ele vence a rodada na hora. **[Decidido]** (dono, 24/12/2026)
- **APO-10** Quando a maior aposta chega ao teto, ninguém mais pode aumentar: os outros só cobrem ou saem. A fase fecha como em APO-06. **[Padrão]**
- **APO-11** **Ante:** no início de cada rodada, antes do primeiro turno, o app cobra automaticamente o valor mínimo de todos os jogadores não eliminados e o põe no pote. Quem sai da rodada perde o ante. **[Decidido]** A cobrança nunca passa em silêncio: a cada rodada, um aviso pop-up diz quanto cada um pôs no pote e, a quem lê, o saldo antes e depois. **[Decidido]** (dono, 25/12/2026, depois da partida de teste)
- **APO-12** **Aumento mínimo:** todo aumento é de pelo menos o valor mínimo da sala: o novo total passa a maior aposta da rodada em pelo menos esse valor. Exceção: se o que falta até o teto da rodada (APO-07) for menor que o mínimo, o jogador só pode aumentar até o teto. **[Decidido]**
  - **Novo total:** o valor de um aumento é sempre o total que o jogador terá apostado depois da ação, nunca o acréscimo. Exemplo: quem já apostou 20 e aumenta para 50 paga mais 30. A interface diz sempre "Aumentar para 50", nunca "Aumentar 50". **[Decidido]** (dono, 24/12/2026) Na tela, esse total conta o ante (APO-13); no comando `AUMENTAR`, não.
- **APO-13** **Aposta com o ante:** a aposta que a interface mostra de um jogador é tudo o que ele pôs no pote na rodada: o ante mais as apostas da fase de apostas. Assim, ela é igual ao que saiu do saldo. **[Decidido]** (dono, 26/12/2026, depois de uma partida de teste em que a aposta parecia menor que o dinheiro que saiu do saldo)
  - Todo total segue a mesma conta: a aposta ao lado da ficha, o novo total de um aumento, o teto mostrado nos modais e as apostas do histórico. Os botões "Cobrir" e "Máximo" (ou "All-in") dizem quanto sai do saldo agora. **[Padrão]**
  - As regras não mudam: o `engine` continua a contar o ante à parte, no teto (APO-07), no aumento mínimo (APO-12) e na votação (INA-02).

### 6.4 Inatividade (`INA`)

- **INA-01** Cada turno tem um **tempo limite** (SALA-06). Ao esgotar, o jogador **sai da rodada** automaticamente. Na fase de compras, o mesmo tempo é o prazo de todos; quem não escolheu não compra. **[Decidido]** Uma ação que chega depois do prazo é recusada, mesmo que o alarme ainda não tenha disparado. **[Decidido]** (dono, 24/12/2026)
- **INA-02** **Votação para tirar da rodada:** **[Decidido]** (substitui o antigo "o líder pode forçar a saída"; mudou em P-11)
  - Qualquer jogador não eliminado pode abrir uma votação contra o **jogador da vez**, a qualquer momento do turno dele, pagando o **custo da votação** (SALA-10). Esse dinheiro sai do jogo, qualquer que seja o resultado.
  - Só pode abrir quem, depois de pagar, ainda consegue cobrir o teto da rodada (APO-07); assim a votação não cria um pote paralelo. **[Decidido]** Quem já saiu da rodada também pode abrir, com a mesma exigência: o saldo, depois do custo, cobre o que falta da aposta dele até o teto. Consequência aceita: com os saldos iguais, como na primeira rodada, ninguém consegue abrir, e o dono da menor pilha nunca consegue; a interface explica o motivo. **[Decidido]** (dono, 25/12/2026)
  - Abrir a votação **pausa** o turno do alvo, que não pode agir até ela acabar. A votação dura **20 s**, ou menos, se todos os eleitores votarem antes. **[Decidido]** (dono, 25/12/2026)
  - Votam todos os jogadores não eliminados e conectados, **inclusive o alvo**; quem abriu conta como "sim". O voto é secreto; só o resultado aparece. Os eleitores são fixados na **abertura**: quem cai depois continua eleitor, e quem se conecta depois não vota. Quem sai da sala, é removido ou é eliminado durante a votação deixa de contar, com o voto que tiver dado. Se só quem abriu está conectado, ele é o único eleitor, e a votação passa na hora. **[Decidido]** (dono, 25/12/2026)
  - Passa com **mais da metade dos eleitores** (não só dos votos dados); quem não votar conta como "não". Com dois jogadores, um contra um não passa.
  - Se passar, o alvo **sai da rodada** e recebe de volta as apostas que fez na fase de apostas; o **ante fica no pote**. Se falhar, o turno dele continua com o tempo que restava.
  - No máximo **uma votação por turno** do alvo.
  - Se o alvo sair da sala, for removido ou for eliminado durante a votação, ou se a partida acabar, ela é **cancelada**, e o custo não volta. O mesmo vale se a rodada acabar porque só resta o alvo: ele vence (APO-09). **[Decidido]** (dono, 25/12/2026)
- **INA-03** Se o tempo acabar com um modal de confirmação aberto, vale a saída automática. **[Padrão]**
- **INA-04** **Remover jogador:** o líder pode remover um jogador da sala, no lobby ou durante a partida. Na partida, o que ele já pôs no pote fica no pote, o saldo restante sai do jogo e ele sai da ordem; se for a vez dele, conta como "sair". O líder não pode remover a si mesmo; para sair, usa a SALA-16. **[Decidido]** (antes ele precisava passar a liderança; mudou com a SALA-16)
- **INA-06** **De quem é o tempo:** o tempo que corre aparece sempre junto de quem precisa agir, e nunca no lugar de quem só espera. **[Decidido]** (decisão delegada pelo dono em 26/12/2026, depois de uma partida de teste em que o contador no cartão de todos confundiu quem não tinha a vez; a conferir por ele)
  - **Quem precisa agir** vê o contador em destaque: na placa "sua vez", na fase de compras enquanto não escolheu, na votação enquanto não votou e nos modais dessas ações, também no de abrir uma votação, que só vale até o turno acabar.
  - **Os outros** veem o mesmo tempo, menor, em quem a mesa espera: em cima do assento de quem tem a vez, ao lado de quem falta comprar e na frase de quem espera os votos. O cartão deles não mostra tempo nenhum.
- **INA-05** **Jogador desconectado:** se o jogador da vez estiver desconectado (ARQ-09), o tempo de turno cai para 10 s. Na fase de compras, a fase fecha assim que todos os jogadores conectados escolheram. **[Decidido]** Detalhes **[Decidido]** (dono, 25/12/2026):
  - Quem já está desconectado quando a vez chega tem 10 s. Quem cai durante o turno fica com o que restava, até o máximo de 10 s, contados de quando o servidor nota a queda.
  - Se ele voltar antes de o tempo acabar, recupera o prazo original: o tempo de turno inteiro, contado do começo do turno, sem o tempo em que uma votação o pausou.
  - Na fase de compras, se quem ainda não escolheu cai e todos os outros já escolheram, a fase fecha. Sem ninguém conectado, ela espera o prazo.

### 6.5 Rodada real e vencedor (`VEN`)

- **VEN-01** Quando a fase de apostas fecha, o líder **inicia a rodada real**, que acontece com o baralho físico. **[Decidido]**
- **VEN-02** Ao fim, o líder declara o **vencedor**, que leva o pote. **[Decidido]**
- **VEN-03** Só podem ser declarados vencedores os jogadores que continuam na rodada (quem saiu não pode). **[Padrão]**
- **VEN-04** **Empate:** o líder marca vários vencedores e o pote é dividido. Os valores são sempre inteiros, e a sobra da divisão vai para o primeiro, entre os vencedores, na ordem de ação daquela rodada. **[Decidido]**
- **VEN-05** **Convenção de mesa:** as cartas são distribuídas **antes da fase de compras**. O app lembra isso na tela no início de cada rodada. **[Decidido]**
- **VEN-06** **Anular rodada:** se a rodada real não tiver vencedor válido (cartas mal distribuídas, jogo interrompido), o líder pode anulá-la. Cada jogador recebe de volta tudo o que pôs no pote na rodada (ante e apostas). O dinheiro gasto em aprimoramentos não volta, e os efeitos da liquidação (seguro, bônus) não se aplicam. As eliminações (ELI-01) são verificadas normalmente e a ordem avança. Não é "desfazer" (CONF-01): é uma ação nova e explícita. **[Decidido]**
- **VEN-07** **Arredondamento:** todos os valores são inteiros, e o `engine` usa uma única função de arredondamento, coberta por testes. **[Decidido]**
  - Valores de efeitos são arredondados **para baixo**. A fração do seguro (EFE-02) fica no pote e vai para os vencedores; a fração do bônus (EFE-01) não é criada.
  - Preços (PERS-12) são arredondados para o inteiro mais próximo, com ,5 **para cima**, e nunca ficam abaixo de 1.

### 6.6 Aprimoramentos, o twist (`APR`)

- **APR-01** O dinheiro virtual compra aprimoramentos, além de pagar apostas. **[Decidido]**
- **APR-02** Há quatro tipos de alvo: **o comprador** (vantagem para quem compra), **um jogador** (desvantagem para outro jogador), **todos os outros** (desvantagem para todos os outros) e **todos** (todos os jogadores não eliminados, inclusive o comprador e quem já saiu da rodada). **[Decidido]** (o alvo "todos" entrou em D-1)
- **APR-03** **Quanto mais caro, maior o efeito.** É o princípio de preço do catálogo (seção 6.12); os personalizados custam o que o líder definir (PERS-07). **[Decidido]**
- **APR-04** A compra acontece na **fase de compras**, no início de cada rodada, depois do ante e antes das apostas. Todos escolhem **ao mesmo tempo**, com o tempo de turno como prazo, e cada jogador compra **no máximo 1** aprimoramento por rodada. **[Decidido]** (antes era "na própria vez, durante as apostas"; mudou em P-05) Quem não tem saldo para nenhum aprimoramento ativo (APR-18) conta como já escolhido, sem precisar tocar em "não comprar". **[Decidido]** (dono, 25/12/2026)
- **APR-05** O dinheiro gasto **sai do jogo**: não vai para o pote nem para ninguém. Isso reduz o dinheiro em circulação e ajuda a partida a terminar. Depois que a fase de compras fecha, o dinheiro de um aprimoramento **nunca volta**, em nenhum caso (sair da rodada, votação, anulação). **[Decidido]** Também não volta se a rodada ou a partida acabar durante a própria fase de compras. **[Decidido]** (dono, 25/12/2026)
- **APR-06** Os efeitos podem ser de dois tipos. **[Decidido]**
  - **Executados pelo app:** o app aplica sozinho. São os tipos de efeito da seção 6.11 (bônus de vitória, seguro, bloquear aumento, escudo, sabotagem, reflexo, voto duplo).
  - **Físicos:** atuam nas cartas reais. Exemplos: "gira a mesa"; "carta aberta"; "descarte e compra". O app **só anuncia** o efeito, que é cumprido na base da honra. Esses efeitos dependem do jogo que está sendo jogado.
- **APR-07** O **saldo nunca fica negativo**: toda cobrança de um efeito é limitada ao saldo do alvo. A eliminação só acontece na liquidação (ELI-02), então um aprimoramento nunca elimina alguém no meio da rodada. **[Decidido]** (antes era "um efeito não tira mais que o mínimo"; mudou em P-06)
- **APR-08** Além do catálogo pré-definido, o líder escolhe quais aprimoramentos valem na sala e pode criar personalizados (seção 6.10). **[Decidido]**
- **APR-09** **Sigilo:** as compras são secretas até a revelação. Durante as fases de compras e de apostas, cada jogador vê o próprio saldo real e as próprias compras, e vê o saldo dos outros como era antes das compras. Vazamento aceito: o teto (APO-07) usa o saldo real, então pode indicar que o dono da menor pilha comprou algo. **[Decidido]** O líder, eliminado ou não, **não tem visão privilegiada**: o líder vê o mesmo que qualquer jogador, e o líder eliminado vê o mesmo que os espectadores (ELI-05). **[Decidido]** Durante a fase de compras, todos veem **quem já escolheu**, mas não se comprou ou não. **[Decidido]** (dono, 25/12/2026)
- **APR-10** Efeitos que agem durante as apostas (como "X não pode aumentar") passam a valer quando a fase de compras fecha. O alvo é avisado **em privado**, sem saber quem comprou; o resto da mesa só descobre na revelação. **[Decidido]**
- **APR-11** **Revelação:** quando a fase de apostas fecha (inclusive na vitória automática de APO-09), o app mostra a todos as compras da rodada: comprador, aprimoramento e alvo. **[Decidido]** Se a rodada acabar antes disso, em qualquer fase (só resta um ativo, ou o líder declara o vencedor da partida), as compras são reveladas junto com o resultado dela. **[Decidido]** (dono, 25/12/2026)
- **APR-12** **Nenhum efeito cria dinheiro:** todo pagamento sai do pote ou do saldo de algum jogador, e cada tipo de efeito declara a origem e o destino do dinheiro. Exemplo: o seguro sai do pote, não do banco. **[Decidido]** **Única exceção:** o bônus de vitória (EFE-01) é criado pelo banco. **[Decidido]** (D-1)
- **APR-13** **Ordem fixa da liquidação:** (1) os seguros dos perdedores ([glossário](../GLOSSARY.md)) saem do pote; (2) o resto do pote é dividido entre os vencedores (VEN-04); (3) os bônus dos vencedores são pagos pelo banco (EFE-01); (4) eliminações (ELI-01); (5) a ordem avança (ORD-02). **[Decidido]**
- **APR-14** **Compras repetidas:** se mais de um jogador compra o mesmo efeito contra o mesmo alvo na mesma rodada, o efeito vale uma vez e todos os compradores pagam. Como as compras são secretas (APR-09), isso faz parte do risco de comprar. **[Decidido]** Se forem o mesmo tipo com parâmetros diferentes, vale o de maior parâmetro. **[Decidido]** Os efeitos físicos não têm tipo: conta como repetido o **mesmo aprimoramento** contra o mesmo alvo. **[Decidido]** (dono, 25/12/2026)
- **APR-15** **Efeitos físicos:** são cumpridos **depois da revelação**, antes de o líder iniciar a rodada real. A tela mostra a lista "efeitos a cumprir", e o modal do líder ao iniciar a rodada real repete essa lista. A informação ganha com um efeito físico vale para a rodada real, não para as apostas. **[Decidido]** Na revelação, cada efeito físico aparece num **banner** para todos, com o texto do efeito, o comprador e o alvo, e fica registrado no histórico da rodada. Ninguém confirma o cumprimento; o líder só confere a lista ao iniciar a rodada real. **[Decidido]** (D-2) Detalhes **[Decidido]** (dono, 25/12/2026):
  - Os efeitos são cumpridos na ordem da lista, que é a do catálogo (seção 6.12), com os personalizados depois, na ordem em que foram criados.
  - A lista diz quem participa de cada efeito, já sem quem tem escudo ou espelho. Um efeito anulado, ou cujo alvo saiu da rodada, aparece na revelação como sem efeito e fica fora da lista a cumprir.
- **APR-16** **Alvo de efeito:** na compra, o alvo é um jogador não eliminado. Quando o efeito age, o alvo precisa **continuar na rodada**; se já saiu (por "sair", tempo esgotado ou votação), o efeito não se aplica a ele, e o dinheiro da compra não volta (APR-05). "Todos os outros" são os outros que continuam na rodada no momento em que o efeito age. **[Decidido]** Exceção: o alvo "todos" (APR-02) inclui também quem já saiu da rodada, e o efeito continua mesmo se o comprador sair. **[Decidido]**
- **APR-17** **Comprador que sai da rodada:** os efeitos que beneficiam o próprio comprador (bônus, seguro, efeitos físicos como "descarte e compra") deixam de valer se ele sair da rodada (por "sair", tempo esgotado ou votação). Os efeitos contra os outros continuam valendo, porque já agiram quando a fase de compras fechou (APR-10). O dinheiro não volta (APR-05). **[Decidido]** (D-4) O escudo e o reflexo também já agiram nessa hora (EFE-08), e continuam protegendo quem saiu; o voto duplo deixa de valer. **[Decidido]** (dono, 25/12/2026)
- **APR-18** **Compra com saldo suficiente:** uma compra só é aceita se o saldo do comprador, depois de pagar, continuar **maior ou igual ao valor mínimo**. Assim, uma compra nunca derruba o teto da rodada (APO-07) para menos de 1x, de propósito ou sem querer. **[Decidido]**
- **APR-19** **Descrição sempre à vista:** onde o nome de um aprimoramento aparece para apresentá-lo ou dizer quem o comprou, a descrição vai junto: no catálogo, ao começar o jogo, na compra, na revelação, no modal do líder, no fim da rodada e da partida e no histórico. Para o texto caber, ela tem até 140 caracteres, também nos personalizados (PERS-09). **[Decidido]** (dono, 26/12/2026) Se vários compraram o mesmo, ela aparece uma vez só. As frases que já dizem o que o efeito fez (o seguro e o bônus pagos, o voto duplo, o aumento bloqueado) não a repetem. **[Padrão]**
- **Risco de design (aceito):** quem lidera compra mais vantagem e dispara na frente, e efeitos contra todos tendem a ser fortes demais. Os preços vão precisar de testes reais.

### 6.7 Eliminação e fim de jogo (`ELI`)

- **ELI-01** Quem termina a liquidação com **saldo menor que o valor mínimo** é eliminado, até sobrar uma pessoa, que vence a partida. Assim, todo jogador que continua consegue pagar o ante (APO-11). O líder também pode eliminar um jogador ou declarar o vencedor manualmente (ELI-06, ELI-07). **[Decidido]** (antes era "saldo zero"; mudou em P-02) O saldo que sobra a quem é eliminado assim fica parado com ele até o fim da partida: não é usado nem sai do jogo. **[Decidido]** (dono, 24/12/2026)
- **ELI-02** A eliminação por saldo é verificada na **liquidação** de cada rodada. A eliminação manual (ELI-06) pode acontecer a qualquer momento. **[Padrão]**
- **ELI-03** No MVP, as únicas formas de eliminação são o saldo abaixo do mínimo (ELI-01) e a eliminação manual pelo líder (ELI-06); a remoção (INA-04) e a saída (SALA-16) tiram o jogador da sala. Reavaliar depois das primeiras partidas reais. **[Decidido]** (D-6)
- **ELI-04** **Sem garantia de fim:** não há limite de rodadas nem de tempo. O ante (APO-11), a eliminação abaixo do mínimo (ELI-01) e o dinheiro que sai do jogo (APR-05, INA-02) empurram a partida para o fim. Se o grupo quiser parar antes, o líder pode declarar o vencedor (ELI-07), ou o grupo simplesmente abandona a sala, que é apagada depois de 1 h sem atividade (SALA-13). Risco aceito: com saldos iniciais altos, a partida pode durar horas. **[Decidido]** (D-5)
- **ELI-05** Jogadores eliminados que não são o líder continuam na sala como **espectadores**: veem a mesa, sem comandos além de sair da sala (SALA-16) e de assumir a liderança quando ela fica livre (LID-02). Por causa do sigilo (APR-09), veem as compras só na revelação, como os jogadores. **[Decidido]**
- **ELI-06** **Eliminação manual:** o líder pode eliminar qualquer jogador não eliminado, a qualquer momento da partida, com modal. Serve para jogos de cartas que eliminam alguém por regra própria, antes de o saldo ficar abaixo do mínimo. **[Decidido]** Detalhes **[Decidido]**:
  - O eliminado vira espectador (ELI-05), ou líder eliminado, se for o líder (LID-01). É diferente de remover (INA-04), que tira a pessoa da sala.
  - Se houver uma rodada em andamento, conta como "sair": o que ele já pôs no pote fica no pote. O saldo restante sai do jogo.
  - Se sobrar só um jogador, ele vence a partida (ELI-01).
- **ELI-07** **Vencedor manual:** o líder pode declarar o vencedor da partida a qualquer momento, com modal, e a partida vai para o `FIM`. Serve para jogos em que a vitória vem do próprio jogo (por exemplo, no Presidente, vence quem acaba as cartas primeiro), antes de sobrar um só jogador. **[Decidido]** Detalhes **[Decidido]**:
  - O vencedor é um único jogador não eliminado.
  - Se houver uma rodada em andamento, ela é anulada antes (VEN-06): as apostas voltam e o dinheiro dos aprimoramentos, não.
  - O conflito de interesse (o líder pode se declarar vencedor) é aceito, como na declaração do vencedor da rodada.
- **ELI-08** **Ninguém sobra:** se as eliminações de uma liquidação (ELI-01) deixariam zero jogadores, a partida vai para o `FIM` e vence quem tiver o **maior saldo** depois da liquidação; em caso de empate, a vitória é **compartilhada** entre os empatados. Pode acontecer numa rodada anulada (VEN-06), em que as apostas voltam, mas o dinheiro das compras não. É o único caso com mais de um vencedor da partida; no vencedor manual (ELI-07), o vencedor é sempre um só. **[Decidido]**

### 6.8 Confirmações, sem desfazer (`CONF`)

- **CONF-01** **Não existe desfazer** nem voltar atrás em nenhum comando. **[Decidido]**
- **CONF-02** **Toda ação final** de qualquer usuário passa por um **modal de confirmação**. **[Decidido]** Isso inclui:
  - Jogador: passar, cobrir, aumentar (mostrando o novo total, APO-12), sair, máximo, comprar ou não comprar aprimoramento (mostrando o custo, o alvo e o efeito), abrir votação (mostrando o custo), votar, assumir a liderança, sair da sala (SALA-16).
  - Líder: começar o jogo (o modal mostra o resumo dos aprimoramentos ativos), iniciar a rodada real, declarar vencedor(es), anular a rodada, eliminar um jogador, declarar o vencedor da partida, começar uma nova partida, remover um jogador, reatribuir um assento, passar a liderança.
- **CONF-03** O modal mostra o resumo da ação e o **saldo depois dela**. **[Padrão]** Antes da revelação (APR-11), o saldo dos outros na pré-visualização é o que quem vê já conhece (APR-09), com o aviso "sem contar as compras secretas"; o próprio saldo é sempre o real. O que depende de uma compra alheia, como um bônus ou uma eliminação, não é previsto. **[Decidido]** (dono, 25/12/2026)
- **CONF-04** O servidor ignora comandos repetidos, como um toque duplo ou um reenvio depois de uma queda de conexão. Cada comando do cliente leva um `idComando` (UUID), usado para descartar duplicatas, e a `versao` do estado que o cliente via; o servidor recusa comandos feitos sobre um estado antigo (por exemplo, um modal aberto antes de outra ação). **[Decidido]** Quatro exceções, para os pedidos não caírem sem motivo **[Decidido]** (dono, 25/12/2026; a do `ENTRAR`, 27/12/2026):
  - O `ENTRAR` vale enquanto a sala estiver no lobby, mesmo que outros já tenham entrado e a `versao` tenha subido, para várias pessoas entrarem ao mesmo tempo. O apelido único e o limite de jogadores continuam valendo.
  - O `VOTAR` diz de qual votação é e vale enquanto **ela** estiver aberta, mesmo que outros já tenham votado e a `versao` tenha subido.
  - O `COMPRAR` e o `NAO_COMPRAR` dizem de qual fase de compras são e valem enquanto **ela** estiver aberta, mesmo que outros já tenham escolhido e a `versao` tenha subido.
  - Mudanças de presença (ARQ-09), incluindo o `LIDER_OFFLINE` e o prazo da INA-05, não sobem a `versao`. Se uma delas fecha a fase de compras (INA-05), a `versao` sobe, porque o jogo mudou.

### 6.9 Liderança (`LID`)

- **LID-01** **Líder eliminado:** continua líder, com todos os controles da mesa, mas não aposta mais. Pode passar a liderança, se quiser. **[Decidido]**
- **LID-02** **Líder desconectado:** a liderança **nunca passa sozinha**, a não ser que o líder saia da sala (SALA-16). Depois de **2 minutos** com o líder offline, os outros jogadores conectados (ativos ou eliminados) veem o botão "assumir liderança", com modal; o primeiro que confirmar vira o líder. Se o líder voltar antes disso, o botão some. Se ele voltar depois de substituído, não recupera a liderança sozinho. Vale em qualquer fase, também no lobby e no `FIM` (dono, 25/12/2026). **[Decidido]** (antes a transferência era automática; mudou em P-09)
- **LID-03** A liderança só pode ser passada para um jogador **conectado**, ativo ou eliminado. **[Decidido]**

### 6.10 Aprimoramentos personalizados e seleção (`PERS`)

- **PERS-01** Nas configurações da sala, antes de começar, o líder vê o catálogo pré-definido e **liga ou desliga** cada aprimoramento. **[Decidido]** Uma sala nova começa com o catálogo inteiro **ligado**, e um botão liga ou desliga todos de uma vez. **[Decidido]** (dono, 25/12/2026)
- **PERS-02** O líder pode **criar aprimoramentos personalizados**, que valem **só naquela sala**. Não são salvos para reusar em outras salas. **[Decidido]** Ele também pode editá-los e **excluí-los** no lobby; excluir pede confirmação. **[Decidido]** (dono, 26/12/2026)
- **PERS-03** Há dois tipos de personalizado. **[Decidido]**
  - **Físico:** nome, descrição livre, preço e alvo. O app só mostra um banner para todos; o efeito é cumprido na base da honra.
  - **Financeiro:** o líder escolhe um dos **tipos de efeito** que o motor já sabe executar (seção 6.11: bônus de vitória, seguro, bloquear aumento, escudo, sabotagem, reflexo, voto duplo) e ajusta o parâmetro, quando o tipo tem um (o percentual do bônus e do seguro), mais nome, preço e alvo. O alvo segue o que o tipo permite (seção 6.11). A **descrição é escrita pelo app**, para nunca dizer outra coisa que não o efeito: é a do aprimoramento oficial com o mesmo tipo e o mesmo alvo (CAT-01 a CAT-08), com o percentual escolhido. O líder não a edita. **[Decidido]** (dono, 26/12/2026)
- **PERS-04** **Não existe efeito financeiro livre** (uma regra qualquer escrita em texto), porque o app não teria como executá-lo. Um efeito financeiro novo só pode combinar os tipos que existem. **[Decidido]**
- **PERS-05** Os personalizados aparecem na mesma lista dos pré-definidos, também com liga/desliga. **[Decidido]** Um recém-criado começa **ligado**, e o botão que liga ou desliga todos (PERS-01) vale também para eles. **[Decidido]** (dono, 26/12/2026)
- **PERS-06** Ao começar o jogo, a lista **congela**: ninguém cria, edita, exclui, liga ou desliga aprimoramentos durante a partida. Ela descongela no lobby de uma nova partida (SALA-14). Se a liderança mudar, o novo líder herda a lista congelada. **[Decidido]**
- **PERS-07** **Sem preço sugerido:** todo aprimoramento personalizado começa com preço **1x** o valor mínimo, e o líder ajusta se quiser, dentro dos limites de PERS-09. **[Decidido]** (antes o app calculava um preço sugerido; mudou em D-1)
- **PERS-08** Se nenhum aprimoramento estiver ativo, o jogo funciona normalmente, sem a etapa de compra. **[Padrão]**
- **PERS-09** Limites de validação. **[Decidido]**
  - Preço mínimo de 0,5x o valor mínimo, em passos de 0,5x, com um aviso (sem bloqueio) quando o preço passar do saldo inicial. O preço máximo é de 1.000x, só para barrar números absurdos. **[Decidido]** (dono, 26/12/2026)
  - Limites de parâmetro da seção 6.11 (bônus de 10% a 100%; seguro de 10% a 50%), em passos de 5%, começando em 20%. O passo e o começo: **[Decidido]** (dono, 26/12/2026)
  - Nome com até 30 caracteres e descrição com até 140. O nome e a descrição do físico são obrigatórios e seguem a limpeza do apelido (SALA-02): sem espaços no começo e no fim e sem caracteres invisíveis, a não ser os que fazem parte de um emoji. **[Decidido]** (dono, 26/12/2026)
  - O nome é único na sala, comparado como o apelido (SALA-02), sem diferenciar maiúsculas de minúsculas, e também não repete o de um oficial, mesmo desligado. **[Decidido]** (dono, 26/12/2026)
  - No máximo 20 personalizados por sala.
  - Texto exibido sempre como texto, nunca como HTML.
- **PERS-10** Os personalizados usam um **visual padrão**: uma moldura pixelada genérica, diferente da usada pelos oficiais. **[Decidido]**
- **PERS-11** Para dar variedade, o líder escolhe um **ícone** entre 8 e 12 genéricos (poção, caveira, relógio, troféu, estrela...) e uma **cor** da paleta do jogo. **[Padrão]** As cores são as 10 de ficha (VIS-07), e a cor pinta **só o ícone**, não a moldura nem o texto. **[Decidido]** (dono, 26/12/2026) Nenhum ícone genérico repete um ícone que já tem significado no jogo, como a chave do líder e a moeda do pote e dos preços (dono, 24/12/2026).
- **PERS-12** **Preços em múltiplos do mínimo:** todo preço de aprimoramento, pré-definido ou personalizado, é guardado como múltiplo do valor mínimo (por exemplo, 2x). Se o líder mudar o mínimo no lobby, todos os preços se ajustam sozinhos. A interface mostra o múltiplo e o valor ("2x = 20"). **[Decidido]** O valor é arredondado para o inteiro mais próximo, com ,5 para cima, e nunca fica abaixo de 1 (VEN-07). **[Decidido]**

### 6.11 Tipos de efeito (`EFE`)

Os tipos que o `engine` sabe executar. Os aprimoramentos pré-definidos e os personalizados financeiros (PERS-03) são registros que usam um destes tipos com parâmetros (ARQ-05). **[Decidido]** (D-1)

| ID | Tipo | Alvo | Efeito exato | Quando age | Dinheiro |
|---|---|---|---|---|---|
| EFE-01 | `BONUS_VITORIA` | Comprador | Se vencer, recebe +P% do que levou do pote | Liquidação, passo 3 (APR-13) | Criado pelo banco (única exceção de APR-12) |
| EFE-02 | `SEGURO` | Comprador | Se perder, recupera P% do que pôs no pote | Liquidação, passo 1 | Pote → comprador |
| EFE-03 | `BLOQUEAR_AUMENTO` | Um jogador ou todos os outros | O alvo não pode aumentar nem apostar o máximo; só passar, cobrir ou sair | Fase de apostas | Nenhum |
| EFE-04 | `ESCUDO` | Comprador | Anula **qualquer** efeito, de qualquer tipo, cujo alvo inclua o comprador nesta rodada, inclusive os de alvo "todos" e os físicos | Fim da fase de compras | Nenhum |
| EFE-05 | `SABOTAGEM` | Um jogador | Anula a compra do alvo nesta rodada; o dinheiro dele não volta; na revelação, a compra aparece como "sabotada" | Fim da fase de compras | Nenhum |
| EFE-06 | `REFLEXO` | Comprador | Efeitos de alvo "um jogador" contra o comprador passam a atingir quem os comprou; efeitos contra "todos os outros" ou "todos" só deixam de atingi-lo | Fim da fase de compras | Nenhum |
| EFE-07 | `VOTO_DUPLO` | Comprador | Nas votações desta rodada (INA-02), o voto do comprador vale 2 | Fase de apostas | Nenhum |

Parâmetros: P do bônus de 10% a 100%; P do seguro de 10% a 50%. **[Decidido]** Os valores calculados são arredondados para baixo (VEN-07).

Regras de resolução:

- **EFE-08** **Ordem ao fechar a fase de compras:** (1) escudos e reflexos passam a valer; (2) sabotagens anulam as compras-alvo; (3) os demais efeitos passam a valer, já filtrados por escudos e reflexos. **[Decidido]**
- **EFE-09** Uma sabotagem **não anula outra sabotagem**. Assim, se A sabota B e B sabota A, nenhuma das duas tem efeito (a compra-alvo de cada uma é uma sabotagem), e não há paradoxo. Uma sabotagem refletida também não faz nada. **[Decidido]** O sabotado só descobre na revelação: até lá, a tela mostra o que ele comprou, sem dizer que o efeito está valendo. **[Decidido]** (dono, 25/12/2026)
- **EFE-10** O bônus de vitória é calculado sobre o que o comprador levou do pote (sua parte, no empate), depois dos seguros. **[Decidido]** Vale também na vitória automática (APO-09), mas não na rodada anulada (VEN-06). **[Decidido]** (dono, 25/12/2026)
- **EFE-11** Com voto duplo, a maioria de INA-02 passa a ser contada sobre o total de votos possíveis, já com o peso 2. **[Decidido]**
- **EFE-12** Quem comprou um efeito ofensivo nunca tem escudo nem reflexo na mesma rodada (uma compra por rodada, APR-04), então um efeito refletido sempre atinge o atacante. **[Decidido]**

### 6.12 Catálogo pré-definido (`CAT`)

Catálogo inicial de aprimoramentos, aprovado em 23/12/2026 (D-1). Preços em múltiplos do valor mínimo M (PERS-12): com M = 10, 2x custa 20. O líder liga ou desliga cada item por sala (PERS-01). Os números serão ajustados depois das primeiras partidas reais. **[Decidido]**

| ID | Nome | Descrição | Tipo | Alvo | Parâmetro | Preço |
|---|---|---|---|---|---|---|
| CAT-01 | Pote gordo | Se você vencer a rodada, recebe 20% a mais do que levou do pote, pago pelo banco. | `BONUS_VITORIA` | Comprador | +20% | 2x |
| CAT-02 | Seguro | Se você perder a rodada, recupera 20% do que pôs no pote. | `SEGURO` | Comprador | 20% | 2x |
| CAT-03 | Cadeado | O jogador escolhido só pode passar, cobrir ou sair nesta rodada; ele pode cobrir qualquer aposta, até o máximo, mas não aumentar. | `BLOQUEAR_AUMENTO` | Um jogador | — | 1x |
| CAT-04 | Cadeado geral | Todos os outros jogadores só podem passar, cobrir ou sair nesta rodada; podem cobrir qualquer aposta, mas não aumentar. | `BLOQUEAR_AUMENTO` | Todos os outros | — | 3x |
| CAT-05 | Escudo | Anula qualquer aprimoramento que atinja você nesta rodada. | `ESCUDO` | Comprador | — | 1,5x |
| CAT-06 | Sabotagem | Anula o aprimoramento que o jogador escolhido comprou nesta rodada, sem devolver o dinheiro dele. | `SABOTAGEM` | Um jogador | — | 2x |
| CAT-07 | Espelho | Aprimoramentos lançados só contra você voltam para quem os comprou; os lançados contra vários jogadores só deixam de atingir você. | `REFLEXO` | Comprador | — | 2,5x |
| CAT-08 | Voz dupla | Seu voto vale 2 nas votações desta rodada. | `VOTO_DUPLO` | Comprador | — | 0,5x |
| CAT-09 | Gira a mesa | Todos os jogadores sem escudo nem espelho passam a mão inteira para o próximo, no sentido dos turnos. | Físico | Todos | — | 3x |
| CAT-10 | Rodada de compra | Todos os jogadores sem escudo nem espelho compram 2 cartas, um de cada vez, na ordem dos turnos. | Físico | Todos | — | 1x |
| CAT-11 | Carta aberta | O jogador escolhido joga a rodada real com uma carta da mão, à escolha dele, virada para cima. | Físico | Um jogador | — | 1,5x |
| CAT-12 | Passa uma | Todos os jogadores sem escudo nem espelho passam uma carta, à escolha, para o próximo, no sentido dos turnos. | Físico | Todos | — | 1x |
| CAT-13 | Descarte e compra | Você descarta até 2 cartas da mão e compra o mesmo número. | Físico | Comprador | — | 1,5x |

Notas:

- No alvo "todos", participam todos os jogadores não eliminados, inclusive quem já saiu da rodada, exceto quem tem escudo ou espelho (APR-02, EFE-04, EFE-06).
- O cadeado tira só os botões de aumentar e de máximo. Como o teto da rodada nunca passa do saldo de nenhum jogador ativo (APO-07), o alvo sempre consegue cobrir qualquer aposta.
- Ficaram fora do catálogo: entrada extra, espião, imunidade, tributo, mesa barata, última palavra, preso na mesa, troca às cegas, "olhe uma carta de um adversário" e "troque uma carta". Podem voltar depois dos testes.

## 7. Travamentos previstos e como cada um é resolvido

| Situação | Solução | Regra |
|---|---|---|
| Jogador não age na vez | Tempo de turno com saída automática; qualquer jogador pode abrir uma votação paga para tirá-lo da rodada | INA-01, INA-02 |
| Jogador não escolhe na fase de compras | O prazo acaba e ele não compra; ninguém espera por ele | INA-01, APR-04 |
| Jogador foi embora da mesa | Ele sai da sala pelo app, ou o líder o remove; enquanto isso, o turno dele dura 10 s | SALA-16, INA-04, INA-05 |
| Jogador trocou de aparelho ou perdeu o token | O líder reatribui o assento por um link de uso único | SALA-09 |
| Líder desconecta | Depois de 2 min, qualquer jogador conectado pode assumir a liderança | LID-02 |
| Líder eliminado | Continua líder, com os controles, sem apostar | LID-01 |
| Jogador sem saldo para o mínimo | Não acontece: é eliminado na liquidação em que o saldo fica abaixo do mínimo | ELI-01 |
| Todos saem menos um | Vitória automática | APO-09 |
| Alguém fica com saldo 0 depois do ante | O teto da rodada é 0: só dá para passar ou sair | APO-07 |
| Todos apostaram o teto | Ninguém pode mais aumentar e a fase fecha | APO-07, APO-10 |
| Guerra de aumentos | Sem limite de quantidade **[Decidido]**, mas cada aumento é de pelo menos o valor mínimo, e as apostas são limitadas pela menor pilha | APO-05, APO-07, APO-12 |
| Empate | Pote dividido; a sobra vai para o primeiro, entre os vencedores, na ordem de ação | VEN-04 |
| Vencedor declarado era alguém que saiu | Servidor recusa | VEN-03 |
| Aprimoramento zera alguém no meio da rodada | Cobranças limitadas ao saldo e eliminação só na liquidação | APR-07, ELI-02 |
| Dois jogadores compram o mesmo efeito contra o mesmo alvo | O efeito vale uma vez e todos pagam | APR-14 |
| Compra que deixaria o comprador quase sem saldo e zeraria o teto | Recusada: depois de pagar, o saldo precisa continuar maior ou igual ao mínimo | APR-18 |
| Todos ficam abaixo do mínimo na mesma liquidação | Vence o maior saldo; o empate divide a vitória | ELI-08 |
| Partida que nunca termina | O ante cobra de todos a cada rodada, inclusive de quem sai ou está ausente; sem limite de rodadas (risco aceito); o líder pode declarar o vencedor | APO-11, ELI-01, ELI-04, ELI-07 |
| Dois comandos ao mesmo tempo ou toque duplo | O servidor é a única fonte da verdade: valida o estado em cada comando e ignora duplicatas e comandos feitos sobre um estado antigo | CONF-04 |
| Rodada real sem vencedor válido | O líder anula a rodada e as apostas voltam | VEN-06 |
| O jogo de cartas define um vencedor ou um eliminado antes das regras de saldo | O líder declara o vencedor da partida ou elimina o jogador manualmente | ELI-06, ELI-07 |
| O grupo quer jogar de novo | Nova partida na mesma sala, com a mesma configuração e o mesmo link | SALA-14 |
| Erro do líder | Sem desfazer; o modal de confirmação previne | CONF-01, CONF-02 |
| Dois jogadores com o mesmo apelido | O segundo é recusado ao entrar | SALA-02 |
| Deploy muda o formato do estado no meio de uma partida | O estado é migrado ao carregar; se a migração falhar, a sala aparece como expirada | ARQ-12 |
| Nenhum aprimoramento ativo | O jogo roda sem a etapa de compra | PERS-08 |
| Personalizado desbalanceado ou com preço absurdo | Limites por parâmetro e preço de 0,5x a 1.000x o valor mínimo; o preço começa em 1x e o líder ajusta | PERS-07, PERS-09 |
| Personalizado com o nome de um oficial ou de outro personalizado | Recusado ao salvar | PERS-09 |
| Líder altera aprimoramentos no meio da partida | Bloqueado: a lista congela no início | PERS-06 |

## 8. Fora de escopo

- Dinheiro real, compra de fichas ou prêmios.
- Publicar nas lojas de app ou tornar o app instalável (PWA): ele abre pelo link, no navegador. (A PWA saiu do MVP por decisão do dono em 27/12/2026.)
- O app conhecer ou validar o jogo de cartas.
- Desfazer comandos.
- Contas e login.
- Suporte específico a jogos em dupla (Truco, Buraco): nem modo dupla, nem saldo compartilhado. Declarar os dois vencedores (VEN-04) funciona, mas o app não explica nem trata esse caso.

## 9. Arquitetura

- **ARQ-01** **Servidor autoritativo:** o cliente só envia **comandos** (`aumentar para 50`, `sair`, `comprar X`). O servidor valida, aplica as regras e manda a cada jogador a **sua visão** do novo estado (ARQ-07). O cliente nunca decide regras. **[Padrão]**
- **ARQ-02** **Regras como função pura:** `(estado, comando) → novo estado`, num pacote compartilhado entre servidor e frontend. Fica fácil testar todos os casos da seção 7. O frontend usa o pacote só para pré-visualizar (por exemplo, o saldo depois da ação, CONF-03), nunca para decidir. O `engine` nunca chama `Math.random()` nem `Date.now()`: o servidor gera a semente do sorteio e o horário e os passa dentro do comando. Assim os testes e o log de eventos reproduzem a partida. **[Decidido]**
- **ARQ-03** **Uma sala = uma instância de servidor** (um Durable Object), com o estado da sala e da partida e os WebSockets dos jogadores. **[Padrão]**
- **ARQ-04** **Log de eventos:** cada comando aplicado vira um evento gravado no armazenamento SQLite da sala (o Durable Object); um comando recusado não. O log permite reproduzir uma partida para depurar e é apagado junto com a sala. O Workers Logs serve só para erros operacionais. Não há desfazer. **[Decidido]**
  - **O histórico que o app mostra não vem do log:** o `engine` mantém no estado um `historico` público da partida atual (apostas, compras reveladas, vencedores, eliminações), filtrado pela `visaoDoJogador` (ARQ-07). Mandar o log cru ao cliente vazaria as compras secretas (APR-09).
  - Ele guarda só as **últimas 20 rodadas**, porque o estado inteiro é regravado e reenviado a cada comando e a partida não tem limite de rodadas (ELI-04). **[Decidido]** (dono, 25/12/2026)
- **ARQ-05** **Aprimoramentos são dados, não código:** cada um é um registro `{ id, nome, descricao, precoMultiplo, alvo, efeito: { tipo, ...parametros }, origem: "padrao" | "personalizado" }`; o personalizado tem também o ícone e a cor (PERS-11). O `engine` só sabe executar alguns **tipos de efeito**, e cada tipo declara de onde sai e para onde vai o dinheiro (APR-12). Os pré-definidos são esses registros preenchidos de fábrica, e os personalizados são preenchidos pelo líder num formulário validado com Zod. Assim os personalizados saem quase de graça e o balanceamento fica mais fácil, porque ajustar um aprimoramento vira mudar um número. **[Padrão]**
- **ARQ-06** O servidor é um adaptador fino sobre o `engine`. Se for preciso sair da Cloudflare, troca-se só o adaptador (por exemplo, por Node + Socket.IO). **[Padrão]**
- **ARQ-07** **Visão por jogador:** por causa do sigilo (APR-09), o servidor não manda o mesmo estado para todos. Uma função pura do `engine`, `visaoDoJogador(estado, idJogador)`, monta o que cada um pode ver. O líder, eliminado ou não, não recebe nada além disso (APR-09). **[Padrão]**
- **ARQ-08** **Persistência e timers:** com a hibernação, o Durable Object pode ser descarregado entre mensagens (T-01). Por isso, o estado é gravado no armazenamento SQLite da sala a cada comando (`storage: "sqlite"` no `cloudflare.config.ts`, exigência do plano gratuito), e nenhum timer fica em memória. **[Decidido]**
  - Todos os prazos do jogo (turno, fase de compras, votação, líder offline) ficam no estado. O da limpeza da sala (SALA-13), que é só do servidor, fica no mesmo armazenamento, fora das três tabelas da ARQ-11.
  - Um **único alarme** é marcado para o prazo mais próximo. Quando dispara, vira um comando do sistema (`TEMPO_ESGOTADO`, `LIDER_OFFLINE`...) aplicado pelo `engine` como qualquer outro, e o próximo prazo é agendado.
  - Cuidados de implementação (T-09): agendar com `this.ctx.storage.setAlarm` e tratar o disparo no `onAlarm` do PartyServer, nunca sobrescrevendo `alarm`, `webSocketMessage`, `webSocketClose` ou `webSocketError`; endereçar cada sala pelo nome (`idFromName`/`getServerByName`), para o `this.name` valer também nos alarmes; usar partyserver 0.5.10 ou mais recente.
- **ARQ-09** **Presença:** o app manda um ping a cada 10 a 15 s, respondido pelo `setWebSocketAutoResponse` sem acordar o Durable Object. Um jogador está **offline** quando o último ping (`getWebSocketAutoResponseTimestamp`) tem mais de 30 s. No cliente, o PartySocket reconecta sozinho, em 1 a 2 s, para voltar dentro dos 10 s da INA-05. **[Decidido]**
  - **Quando o servidor confere:** a cada comando, quando um jogador se conecta ou a conexão dele fecha e, em qualquer fase, enquanto houver jogador conectado, numa verificação a cada 30 s, que entra como mais um prazo no alarme único (ARQ-08). Vale também fora da partida por causa da LID-02 (dono, 25/12/2026). É ela que libera o botão "assumir liderança" (LID-02) e encurta o turno de quem caiu (INA-05). Se o aparelho some sem fechar a conexão, a queda pode levar até 60 s para ser notada, e os prazos dessas regras contam desse momento. **[Padrão]**
  - A verificação não é atividade (SALA-13), não sobe a `versao` (CONF-04) e só vai para o log de eventos quando muda o estado. **[Padrão]**
  - Cuidados de implementação (T-09): o ping é a string fixa `"ping"`, respondida com `"pong"`, e faz parte do protocolo (ARQ-10); o par é registrado no `onStart`, porque a memória some a cada hibernação; enquanto a conexão ainda não mandou ping, o timestamp é `null`, e vale o horário da conexão; o `state` da conexão guarda só o id do jogador e o link de assento que espera para abrir (SALA-09) (limite de 16 KiB), e o resto fica no SQLite.
- **ARQ-10** **Versão do protocolo:** ao conectar, o cliente informa a versão do protocolo de mensagens. Se for incompatível com a do servidor, o servidor recusa a conexão e o cliente recarrega a página; o token mantém o assento. Isso cobre as abas antigas depois de um deploy. **[Decidido]**
  - **Códigos de fechamento da conexão:** 4001, versão incompatível; 4004, sala expirada ou inexistente; 1013, visitantes demais (seção 10.1). Com os dois primeiros, o cliente para de reconectar.
  - O cliente recarrega sozinho no máximo uma vez por minuto; depois, mostra a tela com o botão "Recarregar", para não entrar em ciclo.
  - O cliente manda um comando por vez e, se a conexão cair, reenvia o mesmo, com o mesmo `idComando` (CONF-04).
- **ARQ-11** **Formato da persistência:** o SQLite da sala tem três tabelas, gravadas na **mesma transação** a cada comando. **[Decidido]**
  - `estado`: uma linha com o estado inteiro da sala em JSON, regravada a cada comando.
  - `eventos`: o log de ARQ-04, só com inserções (comando, horário, semente, quem estava conectado, partida e versão).
  - `sessoes`: os tokens da SALA-08 (token → id do jogador) e os códigos de uso único da SALA-09, com o tipo de cada um. Nem o token nem o código vão para `eventos`, porque são segredos.
  - Não é event sourcing puro: o servidor lê o estado direto da tabela, sem reconstruí-lo a partir do log. O log serve para reproduzir uma partida ao depurar; o histórico que o app mostra fica no estado (ARQ-04).
- **ARQ-12** **Versão do esquema do estado:** o estado guarda um campo `versaoEsquema`. Ao carregar a sala, o servidor aplica as migrações em sequência até a versão atual e valida o resultado com Zod. Cada migração tem um teste com um estado antigo de exemplo. Se uma migração falhar, a sala é descartada e os jogadores veem "esta sala expirou, crie outra", em vez de uma sala quebrada. Complementa ARQ-10, que cobre o cliente desatualizado. **[Decidido]** Migrações obrigatórias a partir do MVP no ar: até lá, uma mudança no formato do estado só aumenta a `versaoEsquema`, e as salas antigas expiram.

## 10. Stack (100% gratuita)

A stack é **[Padrão]**, menos os componentes, as ferramentas, o estado do cliente e a licença, que são **[Decidido]** (seção 15). Os motivos estão na seção 14.5. Este documento fixa só as linhas maiores e os mínimos; as versões exatas ficam no lockfile.

| Camada | Escolha |
|---|---|
| Linguagem | TypeScript em tudo |
| Repositório | **Monorepo `pixel-pot`, público, no perfil pessoal do GitHub** **[Decidido]**, com pnpm workspaces |
| Licença | MIT, num arquivo `LICENSE` na raiz |
| Ferramentas | Node 26 LTS (`engines: ">=26"` e `.nvmrc`); pnpm na versão mais recente, travada no campo `packageManager`; TypeScript em modo `strict`; Biome 2 para lint e formatação (no lugar de ESLint + Prettier) |
| Regras | `packages/engine` (função pura) + Zod para validar as mensagens |
| Frontend | React 19 + Vite 8 + Tailwind CSS 4 + Motion (antigo Framer Motion) |
| Estado e rotas no cliente | O estado do cliente é a visão que chega do servidor (ARQ-07), guardada num store Zustand. Sem biblioteca de rotas: são só duas telas, a inicial (criar sala) e a sala (`/s/:id`), resolvidas por um roteador mínimo |
| Componentes | Peças próprias, em `src/client/pecas/`, feitas com os sprites e o tema (VIS-04) sobre os primitivos da Radix (`radix-ui`), a única biblioteca de primitivos. Os do 8bitcn/ui e do shadcn/ui, instalados na E-07, não chegaram a ser usados e saíram em 26/12/2026 |
| Avisos e som | `sonner` para os recados na tela e Howler.js para os sons (VIS-04) |
| Tela acesa | Wake Lock API, para a tela não apagar com a sala aberta |
| Tempo real | Cloudflare Workers + Durable Objects (armazenamento SQLite), com PartyServer (0.5.10 ou mais recente) e **hibernação de WebSocket ligada**, e PartySocket no cliente; timers por um único alarme (ARQ-08); presença por ping do cliente (ARQ-09) |
| Hospedagem | Cloudflare Workers (frontend e backend num único deploy, pelo `@cloudflare/vite-plugin` 2.x, configurado no `cloudflare.config.ts`), domínio `pixel-pot.<conta>.workers.dev` |
| Ambiente local e deploy | `vite dev` (React + Worker + Durable Object no runtime da Cloudflare) e `cf deploy` (o Wrangler não publica builds do plugin 2.x) |
| Testes | Vitest 5 no monorepo inteiro. fast-check no `engine` (casos da seção 7 e testes de propriedade dos invariantes); `@cloudflare/vitest-plugin` (sucessor do `@cloudflare/vitest-pool-workers`) para o Durable Object, com `runDurableObjectAlarm()` para os alarmes e Istanbul para a cobertura, com mínimo de 90% de linhas e de ramos no `engine`; Playwright com o Chromium (vários contextos simulando jogadores) e, só no teste de nitidez da arte (E-47 do roteiro), também com o WebKit. A estratégia por etapa está na seção 3 do [roteiro](roteiro-mvp.md) |
| CI | GitHub Actions, com Node lido do `.nvmrc`: roda os testes em cada PR, e o merge na `main` exige que passem; o push na `main` faz o `cf deploy`, quando ele está ligado (token da Cloudflare nos segredos do repositório) |
| Logs | Log de eventos no Durable Object (para reproduzir uma partida, ARQ-04) + Workers Logs (erros operacionais) |

Estrutura do repositório **[Decidido]** (T-04):

```
pixel-pot/
├── packages/
│   └── engine/          # regras puras: estados, comandos, aprimoramentos, visões, mensagens, testes
├── apps/
│   └── pixel-pot/       # um app só, com @cloudflare/vite-plugin
│       ├── cloudflare.config.ts  # Worker, assets e Durable Object (SQLite)
│       ├── src/client/  # React + Vite + Tailwind + Motion; a arte em PNG fica em arte/
│       ├── src/worker/  # Worker + Durable Object (uma instância por sala)
│       ├── sprites/     # o gerador da arte: confere os PNGs, troca as cores e monta o atlas
│       ├── nitidez/     # página só de teste, com toda a arte
│       └── public/      # ícone, prévia do link, cabeçalhos de segurança e licenças
├── e2e/                 # Playwright simulando vários jogadores
├── scripts/             # a conferência da documentação
├── docs/                # este documento, o roteiro, o guia visual, adr/ e agents/
├── .github/             # CI e modelo de PR
├── README.md            # o que é, como rodar e onde procurar
├── CLAUDE.md            # instruções para os agentes
├── GLOSSARY.md          # o vocabulário do domínio
├── LICENSE              # MIT
├── .nvmrc               # Node 26
├── biome.json
└── pnpm-workspace.yaml
```

### 10.1 Custos

- O plano gratuito da Cloudflare **não pede cartão**. Se os limites diários estourarem, as requisições falham até o limite zerar no dia seguinte. **Não há cobrança surpresa.**
- O uso entre amigos fica muito abaixo das cotas, desde que a **hibernação de WebSocket** esteja ligada. É ela que mantém baixo o consumo de tempo dos Durable Objects.
- Os limites do plano gratuito podem mudar. Confira a página de preços da Cloudflare antes de começar e o painel de uso depois das primeiras partidas.
- **Risco aceito: abuso da URL pública.** O endereço `workers.dev` é público, e quem o descobrir pode criar salas em massa e esgotar a cota diária. Não há cobrança, mas o app fica fora do ar até o dia seguinte. No MVP não há limite de criação de salas; acompanhar o painel de uso e, se acontecer, acrescentar um limite de criação por IP. **[Decidido]**
- **Limites por sala:** quem tem o link pode abrir conexões e mandar mensagens à vontade. Cada sala mantém até 30 conexões de visitantes: com mais que isso, sai a mais antiga, que só tenta voltar depois de um minuto; nunca sai quem tem assento nem quem acabou de chegar, que pode ser um jogador voltando (SALA-08). Uma mensagem com mais de 16 mil caracteres é recusada, e uma inválida é respondida sem ler o estado da sala. Não há limite de mensagens válidas por conexão, nem de conexões de quem tem assento. **[Padrão]** (revisão de 26/12/2026)
- Custos opcionais: domínio próprio (um `.com.br` custa cerca de R$ 40 por ano). Lojas de app não são necessárias, porque o app abre pelo link, no navegador.

## 11. Visual

- **VIS-01** **Estilo pixel art**, com animações que deem um acabamento profissional. **[Decidido]**
- **VIS-02** Diretrizes técnicas. **[Padrão]**
  - `image-rendering: pixelated` e escala só por números inteiros (2x, 3x, 4x) **nos sprites e ilustrações**. A interface (textos, botões, listas) é responsiva e se adapta a celulares, tablets e notebooks já no MVP, com as fontes pixeladas em tamanhos múltiplos da grade delas. **[Decidido]** (T-07; ampliada para tablets e notebooks pelo dono em 23/12/2026)
  - **Sem mixels:** a arte (sprites, ícones, fichas, medalhões, molduras) tem um só tamanho de pixel por tela, sempre um número inteiro de pixels do aparelho, e é desenhada num editor e guardada como PNG; as cores de cada jogador saem de cores-chave trocadas no build. O texto é outra camada, na grade da própria fonte; letras que fazem parte da arte, como a inicial do medalhão, são sprites. **[Decidido]** (dono, 24/12/2026; [ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md), E-47 do roteiro)
  - Paleta fechada: a [AAP-64](https://lospec.com/palette-list/aap-64) (Adigun A. Polack, 64 cores, Lospec), aplicada também à interface. As únicas cores fora dela são o brilho do tapete de fundo e o risco do nome eliminado, aceitas pelo dono ([guia visual](guia-visual.md), seção 2). **[Decidido]** (dono, no protótipo visual, 24/12/2026; VIS-05)
  - Fonte pixelada: a [Jersey 10](https://fontsource.org/fonts/jersey-10), uma só, com os acentos do português (ã, ç, é, ô), servida pelo próprio app via Fontsource, sem CDN do Google. **[Decidido]** (T-08; as candidatas Pixelify Sans, Press Start 2P e VT323 foram recusadas pelo dono, que escolheu a Jersey 10 no protótipo visual em 24/12/2026, VIS-06)
  - Animar só `transform` e `opacity` (60 fps em Android intermediário), usar springs do Motion e respeitar `prefers-reduced-motion`.
  - Mesa de feltro vista de cima, a versão Feltro do protótipo: você embaixo, num cartão próprio; os outros na ordem sorteada, com fichas e pote visíveis; as ações num rodapé. A tela do jogo nunca rola, do celular de 360×640, em pé ou deitado, ao notebook; a exceção é a lista de aprimoramentos, que rola dentro do próprio painel (dono, 25/12/2026). Os outros ficam ao redor, sentados na borda da mesa, em volta do pote (escolhido pelo dono entre fileiras, ao redor e placar). **[Decidido]** (T-07; a mesa circular, oval ou em lista deu lugar à versão Feltro, pelo dono, em 24/12/2026, VIS-06)
  - Toques que valorizam o jogo: tremor de tela na eliminação, piscar ao ganhar, partículas no pote, sons 8 bits (jsfxr, Howler.js) e vibração em "sua vez" (funciona no Android; no iPhone, o Safari não suporta). Vibração em "sua vez": depois do MVP (adiada pelo dono no roteiro de 23/12/2026).
- **VIS-03** **Mistura de animação:** quadro a quadro em sprites para o que tem vida própria (fichas girando, cartas, explosões de efeito) e movimento suave com Motion para deslocamentos (fichas indo ao pote, banners entrando). **[Decidido]** (D-7)
- **VIS-04** **Visual centralizado desde o primeiro componente**, para que o design possa ser ajustado durante o desenvolvimento sem retrabalho. **[Decidido]**
  - Cores, fontes e tamanhos de texto são variáveis no `@theme` do Tailwind v4, num arquivo só (`tema.css`). Os componentes usam só os nomes (`bg-feltro-sombra`, `text-ouro-claro`), nunca valores escritos direto.
  - Os sons tocam sempre por uma única função, `tocarSom('aposta')`, com uma tabela que liga cada nome a um arquivo.
  - A grade dos sprites é de **16×16 px**, ampliada só por múltiplos inteiros (VIS-02). É a escolha mais cara de mudar depois, porque obriga a redesenhar os sprites.
  - A fonte foi a primeira coisa escolhida no protótipo, antes de montar as telas. Trocá-la agora pode quebrar os layouts no celular: as fontes pixeladas têm larguras muito diferentes (a Press Start 2P ocupa 2,5 vezes a largura da VT323).
- **VIS-05** A paleta, a fonte e os sons são decididos em protótipos testados no celular com os amigos (o visual também num tablet e num notebook) e registrados nesta seção. Nada disso trava o `engine` nem o servidor. **[Decidido]**
  - **Protótipo visual (E-06, `prototype/visual`, 24/12/2026):** o dono recusou as candidatas da proposta de design (E-05) e escolheu a paleta AAP-64 e a fonte Jersey 10 (VIS-02), a mesa na versão Feltro (VIS-02), as cores de ficha (VIS-07) e as decisões de layout e de estilo, no [guia visual](guia-visual.md), seção 8.
  - **Protótipo dos sons (E-40, 28/12/2026):** o dono ouviu os três candidatos de cada som e escolheu os 13 abaixo. **[Decidido]** A página e os arquivos estão na branch `prototype/sounds`, em `prototipo-sons/`; a coluna "Arquivo" traz o nome de lá. No app, cada som tem o próprio nome (`aposta.wav`).

    | Som | Escolhido | Arquivo |
    |---|---|---|
    | `aposta` (cobrir ou aumentar) | duas fichas batendo | `aposta-1.wav` |
    | `passar` | dois toques na mesa | `passar-1.wav` |
    | `sair` | um escorregão | `sair-2.wav` |
    | `sua-vez` | campainha de duas notas | `sua-vez-1.wav` |
    | `compra` | moeda no caixa | `compra-1.wav` |
    | `revelacao` | escala subindo com brilho | `revelacao-1.wav` |
    | `efeito` | feitiço que treme | `efeito-1.wav` |
    | `votacao` | sino de assembleia | `votacao-2.wav` |
    | `prazo-acabando` | três tiques | `prazo-acabando-1.wav` |
    | `vitoria-rodada` | quatro notas subindo | `vitoria-rodada-1.wav` |
    | `eliminacao` | quatro notas tristes | `eliminacao-2.wav` |
    | `vitoria-partida` | fanfarra | `vitoria-partida-1.wav` |
    | `erro` | um bloqueio surdo | `erro-3.wav` |

- **VIS-06** **Design aberto a ajustes:** o guia visual, a paleta, a fonte e as demais decisões visuais podem mudar a qualquer momento, inclusive depois do protótipo visual (E-06), com o aval do dono. A mudança vai para o [guia visual](guia-visual.md) e, quando muda uma regra VIS, também para esta seção, num commit de documentação na `main`. **[Decidido]** (dono, 23/12/2026)
- **VIS-07** **Cor de ficha:** cada jogador recebe, ao entrar na sala, uma das 10 cores de ficha, sorteada e sem repetir na sala. A cor fica com ele enquanto estiver na sala, também nas partidas seguintes, e ninguém a escolhe. O medalhão, o ícone da aposta e a pilha dele no pote usam essa cor; quem foi eliminado fica cinza. **[Decidido]** (dono, no protótipo visual, 24/12/2026)
- **Ferramentas:** sem Figma. O [guia visual](guia-visual.md) parte de referências profissionais de pixel art e fixa um só padrão de estilo para toda a arte. O agente gera os sprites e os ícones com as skills `codixel` e `pixelfx`, no contrato de PNG da E-47 do roteiro; o dono revisa e, se quiser, retoca num editor de pixel art (Aseprite recomendado; Piskel e LibreSprite servem).

### 11.1 Skills públicas do Claude Code relevantes

Todas são de terceiros. Antes de instalar, revise o `SKILL.md` e os scripts.

A `pixelfx` e a `codixel` foram revisadas na E-39 e estão instaladas só neste projeto, em `.claude/skills/`, fora do git, até o dono aprovar a arte da E-42 e da E-43 (E-39 do roteiro). Elas não entram no repositório de skills nem são publicadas (decisão do dono em 27/12/2026). As cópias são fixas, dos commits `5294518` (`pixelfx`) e `604a9dc` (`codixel`). O código delas que entrar no jogo leva junto o aviso da licença MIT. As outras duas não estão instaladas.

- **pixelfx** (`patch-gg/pixelfx`): cerca de 244 efeitos em pixel art feitos em código, com uma categoria de UI. É a mais útil para efeitos de vitória, aprimoramento e eliminação.
- **codixel** (`mankidev/codixel`): sprites, avatares, ícones e efeitos.
- **pixel-art-animator** (`willibrandon`): animação quadro a quadro via um MCP do Aseprite. Só vale se o Aseprite for usado.
- **css-animation-skill** (`neonwatty`): animações em CSS, como complemento.

## 12. Projetos parecidos (pesquisa de 23/12/2026)

A base do app (fichas virtuais no celular para jogar com baralho real) **já existe em vários apps**. Não foi encontrado nenhum **app auxiliar de mesa com aprimoramentos comprados com fichas**. O diferencial do Pixel Pot é a combinação de quatro coisas: aprimoramentos, visual pixel art, qualquer jogo de cartas (não só poker) e entrada por link, sem instalar nada.

**Apps parecidos (referência de experiência de uso):**

- **Chips of Fury / Poker 4 Friends** (iOS): fichas virtuais com baralho próprio, sem cadastro, até 10 jogadores.
- **Rocket Poker Chips** (iOS e Android): fichas digitais sincronizadas para até 6 jogadores, via WiFi ou Bluetooth.
- **Poker Chip** (pokerchip.app): fichas digitais para jogos em casa, grátis com recursos premium.
- **Pocket Poker Chips** (Android): fichas virtuais para Texas Hold'em.

**Código aberto (referência técnica; conferir a licença antes de reaproveitar):**

- `Benjam11n/Chip`: web app que substitui as fichas físicas.
- `w3rr0/pokerchips`: FastAPI + React, fichas em tempo real.
- `iliasderos/virtual-chips`: fichas com Firebase (de 2018).

**Poker com power-ups (fora da proposta, mas servem de inspiração para os aprimoramentos):**

- **PokerStars Power Up**: poker online, não um app auxiliar. Tinha efeitos como destruir uma carta da mesa ou trocar as cartas da mão.
- `pitta-bread/powerup-poker` (GitHub): projeto pessoal de poker com power-ups no estilo Balatro, jogado contra um bot.

**Nome:** não foi encontrado nenhum app ou jogo chamado exatamente "Pixel Pot". Os mais próximos são *Pixel Pocket* (quebra-cabeça) e *PixelPop* (colorir por números), de outros gêneros.

## 13. Decisões (D-1 a D-8)

Os itens D-1 a D-8 vêm da versão anterior deste documento (antiga seção 11, na mesma ordem) e foram todos decididos em 23/12/2026. Novas pendências entram aqui, com uma recomendação. Os problemas encontrados na revisão estão na seção 14, e as decisões do grilling, na seção 15.

**D-1 Catálogo inicial de aprimoramentos e escala de preço** *(resolvido em 23/12/2026)*
Os tipos de efeito estão na seção 6.11 e o catálogo pré-definido, com preços em múltiplos do mínimo, na seção 6.12. Não há preço sugerido: os personalizados começam em 1x e o líder ajusta (PERS-07).

**D-2 Como os efeitos físicos aparecem** *(resolvido em 23/12/2026)*
Banner na revelação, para todos, com o texto do efeito, o comprador e o alvo, e registro no histórico; sem confirmação de cumprimento (APR-15).

**D-3 Limite de compras por turno** *(resolvido por P-05)*
No máximo 1 aprimoramento por jogador por rodada, na fase de compras (APR-04).

**D-4 Aprimoramentos e "sair"** *(resolvido em 23/12/2026)*
Os efeitos que beneficiam o comprador caem se ele sair da rodada; os efeitos contra os outros continuam; o dinheiro não volta (APR-17).

**D-5 Garantia de fim de partida** *(resolvido em 23/12/2026)*
Sem garantia: nenhum limite de rodadas ou de tempo. O ante e a eliminação abaixo do mínimo empurram a partida para o fim (ELI-04).

**D-6 Outras formas de eliminação** *(resolvido em 23/12/2026)*
Nenhuma regra automática além do saldo abaixo do mínimo; reavaliar depois das primeiras partidas (ELI-03). Depois, entrou a eliminação manual pelo líder (ELI-06).

**D-7 Mistura de estilo de animação** *(resolvido em 23/12/2026)*
Sprites quadro a quadro para o que tem vida própria e Motion para deslocamentos (VIS-03).

**D-8 Domínio próprio** *(resolvido em 23/12/2026)*
O nome do projeto e do repositório é **Pixel Pot** (`pixel-pot`). **[Decidido]**
Usar o subdomínio grátis `pixel-pot.<conta>.workers.dev` até o projeto estabilizar. Antes de comprar um domínio ou usar o nome como marca, confirmar que não surgiu nenhum app ou jogo chamado "Pixel Pot" (seção 12). **[Decidido]**

## 14. Registro da revisão de 23/12/2026: brechas, inconsistências e validação da stack

Histórico da revisão. Cada item traz o problema, as regras afetadas, a decisão e as alternativas descartadas. **Todos foram decididos em 23/12/2026 e aplicados às regras** da seção 6, que prevalecem sobre este registro. A tabela indica os que mudaram uma regra **[Decidido]**.

### 14.1 Resumo

| ID | Problema | Tipo | Gravidade | Muda regra [Decidido]? | Situação |
|---|---|---|---|---|---|
| P-01 | Sair da rodada não custa nada | Brecha | Alta | Não (define SALA-05) | Resolvido |
| P-02 | Saldo abaixo do mínimo não cabe no teto da menor pilha | Inconsistência | Alta | Sim (ELI-01) | Resolvido |
| P-03 | Não há aumento mínimo | Brecha | Média | Não | Resolvido |
| P-04 | O teto da menor pilha e o "all-in" são ambíguos | Inconsistência | Média | Não | Resolvido |
| P-05 | Comprar durante as apostas quebra o teto e o "nesta rodada" | Inconsistência e brecha | Alta | Sim (APR-04) | Resolvido |
| P-06 | Origem e destino do dinheiro dos efeitos financeiros | Inconsistência e brecha | Alta | Não | Resolvido |
| P-07 | Quando as cartas são dadas e os efeitos físicos são cumpridos | Lacuna | Média | Não | Resolvido |
| P-08 | Rodada real sem vencedor válido | Lacuna | Média | Não | Resolvido |
| P-09 | Liderança transferida no meio da rodada real | Brecha | Alta | Sim (LID-02) | Resolvido |
| P-10 | Jogador que vai embora ou troca de aparelho | Lacuna | Alta | Não | Resolvido |
| P-11 | Forçar saída pode ser usado contra um adversário | Brecha | Baixa | Sim (INA-02) | Resolvido |
| P-12 | Preço absoluto contra preço em múltiplos do mínimo | Inconsistência | Baixa | Não | Resolvido |
| P-13 | Log de eventos contra Workers Logs | Inconsistência | Baixa | Não | Resolvido |
| P-14 | Etiquetas conflitantes | Inconsistência | Baixa | Não | Resolvido |
| P-15 | Lacunas menores | Lacuna | Baixa | Não | Resolvido |
| T-01 | Hibernação apaga a memória e os timers | Stack | Alta | Não | Resolvido |
| T-02 | Detectar quem está offline com o celular bloqueado | Stack | Média | Não | Resolvido |
| T-03 | Aleatoriedade, tempo e duplicatas num `engine` puro | Stack | Média | Não | Resolvido |
| T-04 | Dois apps contra um único deploy | Stack | Média | Não | Resolvido |
| T-05 | Versão antiga do app no meio da partida | Stack | Média | Não | Resolvido |
| T-06 | Testes não cobrem os invariantes da economia | Stack | Baixa | Não | Resolvido |
| T-07 | Escala inteira contra layout responsivo | Stack | Baixa | Não | Resolvido |
| T-08 | Fontes e CI | Stack | Baixa | Não | Resolvido |
| T-09 | Revisão da stack (pesquisa de 23/12/2026) | Stack | Média | Sim (ARQ-08, ARQ-09) | Resolvido |

### 14.2 Regras do jogo e da sala

#### P-01 Sair da rodada não custa nada

**Regras:** SALA-05, APO-04, INA-01, ELI-01, ELI-04.

**Problema:** o "valor mínimo para participar" não diz quem paga nem quando. Pode ser uma entrada paga por todos (ante), a aposta de abertura do primeiro jogador ou só o valor mínimo para cobrir. Nas duas últimas leituras, quem sai da rodada não perde nada. As consequências:

1. Um jogador pode sair de todas as rodadas, nunca ser eliminado e chegar à disputa final só esperando os outros se eliminarem.
2. Quem vai embora da mesa sai por tempo esgotado a cada rodada sem perder saldo. Nunca é eliminado, e a partida nunca termina, porque ELI-01 exige que reste uma pessoa.
3. Sem aprimoramentos ativos (PERS-08), não sobra nenhum fator que force o fim (ELI-04).

**Decisão (23/12/2026):** ante para todos.

- No início de cada rodada, antes do primeiro turno, todos os jogadores não eliminados pagam o valor mínimo para o pote, automaticamente (APO-11).
- Quem sai da rodada perde o ante.
- Se ninguém aumentou, o jogador pode **passar**; se alguém aumentou, pode **cobrir**, **aumentar de novo**, **sair** ou apostar o **máximo** (APO-03). APO-05 (sem limite de aumentos) continua valendo.

Alternativas descartadas: blinds rotativos, só o primeiro abrir a rodada, multa por sair, e cobrar o ante na vez de cada jogador.

#### P-02 Saldo abaixo do mínimo não cabe no teto da menor pilha

**Regras:** APO-07, APO-08, ELI-01.

**Problema:** APO-08 manda quem tem menos que o mínimo entrar em all-in com o que tem, e APO-07 limita as apostas à menor pilha. Exemplo: mínimo de 10 e o jogador C com 4. Ou o teto cai para 4 e ninguém consegue pagar o mínimo, ou os outros pagam 10 e C paga 4. No segundo caso, se C vencer, ele só pode levar 4 de cada um, o que é um pote paralelo, e potes paralelos estão fora do MVP. O mesmo conflito aparece com o ante de P-01.

**Decisão (23/12/2026):** eliminar quem termina a liquidação com saldo menor que o valor mínimo (ELI-01). APO-08 foi removida. Os potes paralelos continuam fora do MVP.

Alternativas descartadas: antecipar os potes paralelos para o MVP; baixar o teto da rodada para o saldo do jogador curto.

#### P-03 Não há aumento mínimo

**Regras:** APO-05, APO-06.

**Problema:** sem um valor mínimo de aumento, alguém pode aumentar de 1 em 1. Cada aumento reabre a vez de todos, e a fase de apostas pode durar centenas de turnos (com 60 s cada), por estratégia ou só para irritar.

**Decisão (23/12/2026):** aumento mínimo igual ao valor mínimo da sala (APO-12).

Alternativas descartadas: aumento mínimo igual ao último aumento; limite de aumentos por jogador.

#### P-04 O teto da menor pilha e o "all-in" são ambíguos

**Regras:** APO-03, APO-07, APO-10.

**Problema:** com o teto de APO-07:

1. O "all-in" de quem tem pilha grande não é all-in: ele aposta o teto e fica com saldo.
2. Não está definido se o teto usa o saldo do começo da rodada ou o atual, nem se ele sobe quando o dono da menor pilha sai.
3. "Todos em all-in" (APO-10) quase nunca acontece; o caso real é "ninguém mais pode aumentar".

**Decisão (23/12/2026):** teto fixo, calculado uma vez no início da fase de apostas como o menor saldo real entre os ativos (APO-07). O botão "all-in" virou "máximo", e só se chama "all-in" quando é o saldo inteiro (APO-03). APO-10 foi reescrita. O pequeno vazamento do sigilo pelo teto foi aceito (APR-09).

Alternativas descartadas: teto dinâmico; potes paralelos.

#### P-05 Comprar durante as apostas quebra o teto e o "nesta rodada"

**Regras:** APR-04, APR-06, APR-07, D-3, D-4.

**Problema:** comprar na própria vez, no meio das apostas, gera estes conflitos:

1. A compra reduz o saldo do comprador depois de o teto ser definido. Ele pode ficar sem saldo para cobrir a aposta que já está na mesa.
2. Efeitos "nesta rodada" podem mirar quem já agiu: "X não pode aumentar" depois de X ter aumentado; "X paga o dobro do mínimo" depois de X ter pago ou saído.
3. Como um aumento reabre a vez, "1 compra por turno" (D-3) permite várias compras na mesma rodada, inclusive o mesmo efeito acumulado (4 seguros de 25% dão 100%: aposta sem risco).
4. Quem é pulado por uma vitória automática (APO-09) não tem vez e não compra.

**Decisão (23/12/2026):** fase de compras separada, com sigilo. A rodada fica: ante → compras → apostas → revelação → rodada real.

- As compras são **simultâneas**: todos escolhem ao mesmo tempo, com o tempo de turno como prazo, e cada um compra no máximo 1 aprimoramento por rodada (APR-04, INA-01).
- As compras são **secretas** até a revelação: cada um vê o saldo dos outros como era antes das compras (APR-09). Isso exige uma visão do estado por jogador (ARQ-07).
- Efeitos que agem nas apostas valem quando a fase de compras fecha, e o alvo é avisado em privado (APR-10).
- A revelação acontece quando a fase de apostas fecha (APR-11).
- D-3 foi resolvido: no máximo 1 compra por rodada.

Alternativas descartadas: manter a compra na vez com efeito só na rodada seguinte; comprar só na primeira vez de cada jogador; compras em turnos; compras públicas; aceitar só efeitos que agem depois das apostas.

#### P-06 Origem e destino do dinheiro dos efeitos financeiros

**Regras:** APR-05, APR-06, APR-07, ARQ-05, D-1.

**Problema:** os exemplos de APR-06 não dizem de onde vem nem para onde vai o dinheiro:

- **Seguro** ("recupera 25%"): se o dinheiro vem do banco, o efeito cria dinheiro, o que contradiz APR-05 (reduzir o dinheiro em circulação para a partida terminar).
- **Bônus** ("+30% do pote, pago pelos perdedores"): sai do saldo restante dos perdedores? Quem só pagou o ante paga 30% do pote? Pode passar do teto de APR-07 ("não tirar mais que o mínimo") e deixar alguém com saldo negativo na liquidação.
- **Entrada extra** ("todos os outros pagam +N"): o dinheiro vai para o pote (e o comprador pode ganhá-lo) ou sai do jogo?
- Não há ordem de aplicação quando vários efeitos valem na mesma liquidação, nem regra para o mesmo efeito comprado duas vezes.
- Como as compras são secretas e simultâneas (P-05), o app não pode recusar uma compra repetida (dois jogadores comprando o mesmo efeito contra o mesmo alvo) sem revelar a outra. A regra precisa dizer quem paga e o que vale.

**Decisão (23/12/2026):** invariantes no `engine`.

- Nenhum efeito cria dinheiro; cada tipo de efeito declara origem e destino (APR-12).
- O saldo nunca fica negativo; isso substitui o antigo teto "não tirar mais que o mínimo" (APR-07).
- A liquidação segue uma ordem fixa (APR-13).
- O mesmo efeito comprado por mais de um jogador contra o mesmo alvo vale uma vez, e todos pagam (APR-14).
- Atualização de D-1: a "entrada extra" saiu do catálogo, e o bônus de vitória passou a ser criado pelo banco, como única exceção de APR-12 (EFE-01).

Alternativas descartadas: só efeitos de restrição no MVP; o banco criar dinheiro (depois aceito só para o bônus de vitória, em D-1); devolver o dinheiro das compras repetidas; somar as compras repetidas.

#### P-07 Quando as cartas são dadas e os efeitos físicos são cumpridos

**Regras:** APR-06, D-2, VEN-01.

**Problema:** o fluxo não diz quando as cartas são distribuídas. "Olhe uma carta de um adversário" só faz sentido se as cartas já estiverem na mão. Também não está definido em que momento o efeito físico é cumprido. Desde P-05, as compras são secretas até a revelação, então cumprir um efeito físico antes das apostas entregaria quem comprou.

**Decisão (23/12/2026):** as cartas são distribuídas antes da fase de compras (VEN-05), e os efeitos físicos são cumpridos depois da revelação, antes da rodada real (APR-15).

Alternativas descartadas: abrir uma exceção ao sigilo para os efeitos físicos; deixar o momento para cada grupo combinar.

#### P-08 Rodada real sem vencedor válido

**Regras:** VEN-02, CONF-01.

**Problema:** se a rodada real for anulada (cartas mal distribuídas, jogo interrompido, ninguém venceu), o líder é obrigado a declarar algum vencedor. Não há saída.

**Decisão (23/12/2026):** comando `ANULAR_RODADA` do líder (VEN-06). As apostas voltam; o dinheiro dos aprimoramentos, não.

Alternativas descartadas: anular devolvendo também os aprimoramentos; declarar todos os ativos vencedores.

### 14.3 Pessoas, conexão e liderança

#### P-09 Liderança transferida no meio da rodada real

**Regras:** LID-02.

**Problema:** durante a rodada real o líder está jogando cartas, não olhando o celular. A tela bloqueia (o Wake Lock não impede ninguém de apertar o botão), a aba vai para segundo plano e o navegador do celular derruba a conexão. Uma rodada real passa fácil de 2 minutos, então a liderança tende a mudar justamente no momento em que o líder vai declarar o vencedor. E o jogo fica esperando o líder durante toda a rodada real, então não dá para limitar a contagem às fases em que ele é necessário.

**Decisão (23/12/2026):** sem transferência automática. Depois de 2 minutos com o líder offline, qualquer jogador conectado pode assumir a liderança pelo botão "assumir liderança", com modal (LID-02, comando `ASSUMIR_LIDERANCA`).

Alternativas descartadas: transferência automática com prazo maior; manter os 2 minutos com transferência automática.

#### P-10 Jogador que vai embora ou troca de aparelho

**Regras:** SALA-07, SALA-08, INA-02.

**Problema:**

1. Não existia como tirar alguém da partida, só da rodada. Quem vai embora custa 60 s em toda rodada e só é eliminado quando o ante (APO-11) esgotar o saldo dele.
2. Quem troca de celular, limpa os dados do navegador ou abre outro navegador perde o token e não tem como voltar, porque a sala está travada. Navegadores embutidos em outros apps também podem perder o armazenamento.
3. No lobby, não há como tirar alguém que entrou por engano ou em duplicata.

**Decisão (23/12/2026):** remover e reatribuir.

- O líder pode remover um jogador da sala, no lobby ou na partida (INA-04, `REMOVER_JOGADOR`).
- O líder pode reatribuir um assento a outro aparelho por um link de uso único (SALA-09, `REATRIBUIR_ASSENTO`).
- O turno de um jogador desconectado dura 10 s, e a fase de compras não espera por desconectados (INA-05).

Alternativas descartadas: só remover; remover e reatribuir sem encurtar o turno; contas com login.

#### P-11 Forçar saída pode ser usado contra um adversário

**Regras:** INA-02.

**Problema:** o líder pode tirar da rodada qualquer jogador, a qualquer momento da vez dele. Pode derrubar quem ia cobrir uma aposta alta, de propósito ou por toque errado. O conflito de interesse foi aceito, mas esse comando o torna muito barato.

**Decisão (23/12/2026):** o "forçar saída" gratuito do líder foi substituído por uma **votação paga**, aberta por qualquer jogador contra o jogador da vez (INA-02). Ela custa um múltiplo do mínimo definido na sala, 5x por padrão (SALA-10), e o dinheiro sai do jogo. Votam todos, inclusive o alvo, e passa com mais da metade dos eleitores, em 20 s. Quem sai pela votação recebe de volta as apostas, mas não o ante. No máximo uma votação por turno do alvo. Também ficou explícito que o dinheiro de aprimoramentos nunca volta depois da fase de compras (APR-05).

Acrescentado na aplicação e confirmado no grilling (seção 15): só pode abrir a votação quem, depois de pagar, ainda consegue cobrir o teto. Sem isso, o pagamento no meio das apostas recriaria o problema de P-05 (quem paga fica sem saldo para cobrir).

Alternativas descartadas: o comando do líder só depois de metade do tempo; remover o comando; manter como estava.

### 14.4 Inconsistências do documento

#### P-12 Preço absoluto contra preço em múltiplos do mínimo

**Regras:** PERS-09, D-1.

**Problema:** D-1 define os preços do catálogo em múltiplos do mínimo; PERS-09 trata o preço dos personalizados como valor absoluto (mínimo de 1, aviso acima do saldo inicial). Se o líder mudar o mínimo no lobby, não está claro o que acontece com cada um.

**Decisão (23/12/2026):** todos os preços, pré-definidos e personalizados, são guardados em múltiplos do valor mínimo (PERS-12). O registro do aprimoramento usa `precoMultiplo` (ARQ-05), e o preço mínimo passou a ser 0,5x (PERS-09).

Alternativa descartada: guardar o preço absoluto e converter os pré-definidos.

#### P-13 Log de eventos contra Workers Logs

**Regras:** ARQ-04, D-2, seção 10.

**Problema:** ARQ-04 fala de um log de eventos para histórico, e a stack só cita o Workers Logs. O Workers Logs serve para depuração: tem retenção curta e o app não consegue lê-lo para mostrar o histórico da rodada (D-2).

**Decisão (23/12/2026):** log de eventos no armazenamento do Durable Object; Workers Logs só para erros operacionais (ARQ-04).

Alternativa descartada: guardar só o estado atual.

#### P-14 Etiquetas conflitantes (já corrigido)

- O tempo de turno estava como [Padrão] na seção de sala e [Decidido] na de inatividade. Ficou [Decidido] (SALA-06).
- O valor mínimo estava como [Padrão] na seção de sala, mas "fixo durante a partida" era [Decidido]. Ficou [Decidido] (SALA-05).

#### P-15 Lacunas menores

Aceitas em 23/12/2026 e aplicadas:

- **Jogadores eliminados (não líderes):** espectadores, sem comandos (ELI-05).
- **Sobra do empate:** vai para o primeiro, entre os vencedores, na ordem de ação da rodada (VEN-04).
- **"Perdedores" nos efeitos:** os ativos que chegaram à rodada real e não venceram ([glossário](../GLOSSARY.md)).
- **Passar a liderança:** só para um jogador conectado, ativo ou eliminado (LID-03).
- **Começar o jogo:** exige pelo menos 2 jogadores conectados (SALA-11).
- **Link da sala:** ID aleatório e impossível de adivinhar (SALA-12).
- **Ciclo de vida da sala:** apagar a sala depois de **1 h** sem atividade (SALA-13; a recomendação era 24 h).

Decididas de outra forma:

- **Alvo de efeito:** o alvo precisa continuar na rodada quando o efeito age; se saiu antes, o efeito não se aplica e o dinheiro não volta (APR-16).
- **Jogos em dupla:** fora de escopo (seção 8).

### 14.5 Validação da stack

**Veredito: a stack é adequada ao objetivo.** Um Durable Object por sala é o padrão recomendado pela Cloudflare para salas em tempo real; ele é criado perto de quem conecta primeiro, e todos os jogadores estão no mesmo lugar, então a latência fica baixa. O plano gratuito sobra para partidas entre amigos. React, Vite, Tailwind e Motion atendem ao visual; Radix (via shadcn/ui ou 8bitcn/ui) dá modais acessíveis, o que importa porque toda ação passa por um modal (CONF-02); Zod compartilhado e Playwright com vários contextos de navegador servem bem. Nenhuma peça precisa ser trocada. Os pontos abaixo são cuidados de implementação, sendo T-01 o mais importante.

#### T-01 Hibernação apaga a memória e os timers

**Problema:** com a hibernação ligada, o Durable Object pode ser descarregado entre duas mensagens. Variáveis em memória somem e `setTimeout` não sobrevive. O jogo precisa de pelo menos três timers (tempo de turno, líder offline e limpeza da sala), e cada Durable Object tem **um único alarme**. Além disso, no plano gratuito os Durable Objects precisam usar o armazenamento SQLite, o que é configurado na primeira migração do `wrangler` (`new_sqlite_classes`).

**Decisão (23/12/2026):** PartyServer com hibernação, estado gravado no SQLite a cada comando e um único alarme para o prazo mais próximo (ARQ-08).

Alternativas descartadas: Agents SDK (a sincronização automática de estado conflita com a visão por jogador de ARQ-07); desligar a hibernação.

#### T-02 Detectar quem está offline com o celular bloqueado

**Problema:** LID-02 e INA-05 dependem de saber quem está offline. Um celular que bloqueia nem sempre fecha o WebSocket de forma limpa, então o servidor pode achar que o jogador continua conectado.

**Decisão (23/12/2026):** ping do cliente com resposta automática da Cloudflare; offline = sem ping há 30 s (ARQ-09).

Alternativas descartadas: ping do servidor; confiar só no fechamento do WebSocket.

#### T-03 Aleatoriedade, tempo e duplicatas num `engine` puro

**Problema:** o sorteio (ORD-01) é aleatório e os timers dependem do relógio, mas o `engine` é uma função pura (ARQ-02). CONF-04 pede para ignorar duplicatas, mas não diz como reconhecê-las.

**Decisão (23/12/2026):** aleatoriedade e horário entram no comando (ARQ-02); cada comando leva `idComando` e `versao` (CONF-04).

Alternativa descartada: o `engine` chamar `Math.random()` e `Date.now()` direto.

#### T-04 Dois apps contra um único deploy

**Problema:** a stack diz "frontend e backend num único deploy", mas a estrutura tem `apps/web` e `apps/server` separados. Um Worker com assets estáticos serve uma pasta só; com dois apps, é preciso orquestrar a ordem dos builds e rodar dois servidores de desenvolvimento.

**Decisão (23/12/2026):** um app só (`apps/pixel-pot`) com o `@cloudflare/vite-plugin`; o `engine` continua em `packages/engine`. A estrutura está na seção 10.

Alternativa descartada: manter `apps/web` e `apps/server` separados.

#### T-05 Versão antiga do app no meio da partida

**Problema:** uma aba aberta pode continuar rodando o JavaScript antigo depois de um deploy. Um cliente antigo conversando com um servidor novo pode mandar ou receber mensagens incompatíveis no meio de uma partida.

**Decisão (23/12/2026):** versão do protocolo no handshake, com recarga do cliente quando for incompatível (ARQ-10).

#### T-06 Testes não cobrem os invariantes da economia

**Problema:** testes de exemplo cobrem os casos da seção 7, mas não garantem invariantes como "o dinheiro total só aumenta pelo bônus de vitória" ou "nenhum saldo fica negativo" em combinações de efeitos (P-06). O Durable Object também fica sem teste no runtime real.

**Decisão (23/12/2026):** fast-check para os invariantes do `engine` e `@cloudflare/vitest-pool-workers` para o Durable Object (seção 10).

Alternativas descartadas: só fast-check; manter só testes de exemplo e Playwright.

#### T-07 Escala inteira contra layout responsivo

**Problema:** VIS-02 pede escala só por números inteiros, mas os celulares têm larguras variadas (360, 390, 412 px...), e uma interface inteira em escala inteira sobra ou falta espaço. Uma mesa circular com 10 assentos, nomes e saldos não cabe bem em 360 px.

**Decisão (23/12/2026):** escala inteira só nos sprites; interface responsiva; mesa oval ou em lista com mais de 6 jogadores (VIS-02).

**Ampliação (23/12/2026, dono):** a interface responsiva vale para celulares, tablets e notebooks já no MVP, não só para as larguras de celular. Em telas largas, as telas usam a largura disponível em vez de uma coluna estreita de celular; os layouts por tamanho de tela saem do protótipo visual (E-06) e ficam no [guia visual](guia-visual.md).

**Complemento (24/12/2026, dono):** a escala inteira é contada em pixels do aparelho, não em pixels CSS, para não haver mixels em telas de densidade quebrada (2,625, 2,75, Windows a 125%). A arte vira PNG com cores-chave, e o texto fica numa camada própria, na grade da fonte ([ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md)).

**Revisão (24/12/2026, dono):** a mesa circular, oval ou em lista deu lugar à versão Feltro do protótipo visual, que cabe sem rolagem do celular de 360×640 ao notebook (VIS-02, [guia visual](guia-visual.md), seção 8).

Alternativa descartada: uma tela de tamanho fixo escalada por inteiro.

#### T-08 Fontes e CI

**Problema:** a stack citava o Google Fonts e deixava duas opções de CI em aberto.

**Decisão (23/12/2026):** fontes servidas pelo próprio app via Fontsource, conferindo os acentos do português (VIS-02); CI no GitHub Actions, com os testes bloqueando o deploy (seção 10).

**Revisão (24/12/2026, dono):** a fonte é a Jersey 10, escolhida no protótipo visual; as três candidatas da VIS-02 (Pixelify Sans, Press Start 2P e VT323) foram recusadas. Continua servida pelo Fontsource.

Alternativas descartadas: Google Fonts pela CDN; o build integrado da Cloudflare.

#### T-09 Revisão da stack (pesquisa de 23/12/2026)

**Problema:** a pesquisa de versões e compatibilidade (branch descartável `research/stack`, commit `3bf344c`) achou quatro pontos desatualizados na stack: o Node 24 saiu da LTS ativa; o `@cloudflare/vite-plugin` 2.x não lê mais o `wrangler.jsonc` e não publica pelo Wrangler; o `@cloudflare/vitest-pool-workers` foi depreciado; e o 8bitcn/ui trocou a base Radix pela UI SDK, em beta.

**Decisão (23/12/2026):** Node 26; plugin de Vite 2.x, com `cloudflare.config.ts` e `cf deploy`; `@cloudflare/vitest-plugin` com Vitest 5; 8bitcn nas variantes `radix/`, com shadcn/ui (Radix) onde faltar; cuidados do PartyServer registrados em ARQ-08 e ARQ-09. Substitui o `new_sqlite_classes` de T-01 e o `@cloudflare/vitest-pool-workers` de T-06 (seção 10).

Alternativas descartadas: plugin de Vite 1.x (adiaria uma migração certa); 8bitcn na UI SDK (biblioteca em beta no modal de CONF-02); só shadcn/ui com estilo próprio.

**Riscos e planos B:**

- **`cf` CLI recém-lançado (1.x):** o `cf deploy` não foi testado num deploy real. A forma de receber o token no CI está documentada: o `cf` autentica pelo segredo `CLOUDFLARE_API_TOKEN`, sem `CLOUDFLARE_ACCOUNT_ID`. Falta só o deploy real, feito na etapa E-03 do roteiro; se falhar por defeito do CLI, volta-se ao plugin 1.x com `wrangler.jsonc` e `wrangler deploy`.
- **Variantes `radix/` do 8bitcn:** saem do registro no próximo lançamento. Os arquivos já copiados continuam funcionando; o que faltar vem do shadcn/ui reestilizado.
- **Ritmo do partyserver:** a última versão, 0.5.10, é de 03/08/2026. Acompanhar; ARQ-06 mantém a troca do adaptador possível.

## 15. Registro do grilling de 23/12/2026

Sessão de perguntas para encontrar o que ainda precisava ser decidido antes da implementação. Todas as recomendações foram aceitas em 23/12/2026 e aplicadas às regras, que prevalecem sobre este registro.

| ID | Pergunta | Decisão | Regras |
|---|---|---|---|
| G-01 | Uma compra pode zerar o teto da mesa? | A compra só é aceita se o saldo depois dela continuar maior ou igual ao mínimo | APR-18 |
| G-02 | E se todos forem eliminados ao mesmo tempo? | Vence o maior saldo; o empate divide a vitória | ELI-08, seção 5.1 |
| G-03 | Como arredondar percentuais e divisões? | Efeitos para baixo; preços para o inteiro mais próximo, com ,5 para cima e mínimo 1 | VEN-07, PERS-12 |
| G-04 | Faixas e padrões da configuração da sala | Tabela de faixas e padrões | SALA-15 |
| G-05 | O líder vê as compras secretas? | Não: o líder e a mesa não têm visão privilegiada | APR-09, ARQ-07 |
| G-06 | Como guardar o estado no Durable Object? | Tabelas `estado` e `eventos`, numa transação por comando | ARQ-11 |
| G-07 | shadcn/ui ou 8bitcn/ui? | 8bitcn/ui, com shadcn/ui puro onde faltar | Seção 10 |
| G-08 | Quando escolher paleta, fonte e sons? | No protótipo visual | VIS-05 |
| G-09 | Ferramentas do monorepo | Node 24 LTS (passou a 26 em T-09), pnpm travado, TS strict, Biome, Zustand, roteador mínimo | Seção 10 |
| G-10 | Proteção contra abuso da URL pública | Risco aceito no MVP; limite por IP se acontecer | Seção 10.1 |
| G-11 | Como ajustar o design durante o desenvolvimento sem retrabalho? | Tema centralizado, `tocarSom`, grade de 16×16 e fonte escolhida primeiro | VIS-04 |
| G-12 | O que acontece com uma sala aberta quando sai uma versão nova? | `versaoEsquema` com migrações; se falhar, a sala aparece como expirada | ARQ-12 |
| G-13 | Regras do apelido | De 1 a 12 caracteres (eram 16 até 24/12/2026), único na sala, trocável só no lobby | SALA-02, seção 5.2 |
| G-14 | Licença do repositório (público e sem licença) | MIT | Seção 10 |
| G-15 | Confirmar as regras [Padrão] que entraram junto com as decisões | Confirmadas e marcadas como [Decidido] | SALA-13, SALA-14, INA-02, APR-14, ELI-06, ELI-07, PERS-06, PERS-09, EFE-10 |

## 16. Próximos passos

Os próximos passos estão no [roteiro de implementação do MVP](roteiro-mvp.md). Quando uma decisão mudar uma fase, atualize também o fluxo e a máquina de estados (seção 5).
