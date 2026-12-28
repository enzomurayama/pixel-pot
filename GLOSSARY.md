# Pixel Pot

A mesa de apostas virtual de um grupo que joga cartas com um baralho real: o celular de cada um controla o dinheiro virtual, e o app não conhece o jogo de cartas. As regras citadas pelos IDs estão na [especificação](docs/especificacao-projeto.md).

## Linguagem

### Sala e pessoas

**Sala**:
O lugar onde o grupo joga, com um link de convite próprio. Pode receber várias **Partidas** seguidas (SALA-14).

**Jogador**:
Quem tem um **Assento** na **Sala**. O **Líder** também é jogador.

**Líder**:
Quem criou a **Sala**, ou quem recebeu a liderança. Joga e também controla a **Mesa**. No código, é o primeiro a entrar numa **Sala** vazia, que é quem a criou ou quem chega depois de todos saírem (SALA-16).

**Líder eliminado**:
O **Líder** depois de **Eliminado**: não aposta, mas mantém os controles da **Mesa** (LID-01).
_Evite_: mesa

**Espectador**:
**Jogador** **Eliminado** que não é o **Líder**: continua na **Sala** e vê a **Mesa**, sem comandos além de **Sair da sala** e de assumir a liderança quando ela fica livre (ELI-05).

**Visitante**:
Quem abriu o link da **Sala** e ainda não tem **Assento**. Não faz nada além de entrar na sala; durante a **Partida**, não vê a **Mesa**. Diferente do **Espectador**, que é um jogador eliminado (ELI-05).

**Link do assento**:
O link de uso único, gerado pelo **Líder**, que passa um **Assento** a outro aparelho (SALA-09). Não é o link de convite, que só leva à **Sala**.
_Evite_: link de reatribuição

**Conectado**:
O **Jogador** cujo celular o servidor sabe que está na **Sala** agora. O contrário é **desconectado**, ou offline (ARQ-09).

**Verificação de presença**:
O momento, a cada 30 s, em que o servidor confere quem está **Conectado** (ARQ-09).

**Assento**:
O lugar de um **Jogador** na **Sala**: apelido, **Cor de ficha**, **Saldo** e posição na **Ordem da mesa**. Fica ligado a um aparelho.

**Cor de ficha**:
A cor que identifica um **Jogador** na **Sala**, sorteada ao entrar, sem repetir e sem escolha (VIS-07). Não é dinheiro: o dinheiro é o **Saldo**.

**Removido**:
**Jogador** tirado da **Sala** pelo **Líder** (INA-04). O **Saldo** dele sai do jogo. No código, a lista `removidos` inclui também quem saiu por conta própria.

**Sair da sala**:
Deixar o **Assento** por conta própria (SALA-16), com o mesmo efeito de ser **Removido**. Diferente de **Sair**, que é só da **Rodada**.

**Mesa**:
A mesa virtual da **Sala**: os **Assentos** na **Ordem da mesa**, os **Saldos**, o **Pote** e a vez de quem joga.

**Ordem da mesa**:
Sequência dos **Jogadores**, sorteada no início e usada para os turnos e para sentar na vida real.

### Partida e rodada

**Partida**:
Um jogo completo dentro da **Sala**, do sorteio até haver um vencedor (ou mais de um, só no caso de ELI-08).

**Rodada**:
Um ciclo completo, em seis **Fases**: **Ante**, **Fase de compras**, **Fase de apostas**, **Revelação**, **Rodada real** e **Liquidação**.

**Fase**:
Cada uma das seis partes da **Rodada**. No código, as fases são as da máquina de estados (seção 5.1 da especificação): a **Revelação** é `AGUARDANDO_RODADA_REAL`, e o **Ante** e a **Liquidação** acontecem na hora, dentro do comando que os causa, sem uma fase guardada no estado.
_Evite_: etapa (termo do roteiro de implementação)

**Fase de compras**:
**Fase** da **Rodada**, depois do **Ante** e antes das apostas, em que todos escolhem ao mesmo tempo, em segredo, se compram um **Aprimoramento**.

**Fase de apostas**:
**Fase** da **Rodada** em que os **Jogadores** apostam, em turnos.

**Revelação**:
**Fase**, logo depois da **Fase de apostas**, em que o app mostra a todos as compras da **Rodada**.

**Rodada real**:
**Fase** em que se joga a rodada do jogo de cartas, com o baralho físico, fora do app.

**Liquidação**:
**Fase** automática depois da declaração do vencedor, da vitória automática (APO-09) ou da rodada anulada (VEN-06): paga os seguros, divide o **Pote**, paga os bônus, elimina jogadores e avança a **Ordem da mesa**, nessa ordem fixa (APR-13).

**Eliminado**:
**Jogador** que saiu da **Partida** por **Saldo** (ELI-01) ou pelo **Líder** (ELI-06). Não aposta mais e fica como **Espectador** (ELI-05) ou, se for o líder, como **Líder eliminado** (LID-01).

**Histórico**:
O que aconteceu nas últimas 20 **Rodadas** da **Partida**, que todos na **Mesa** podem consultar (ARQ-04). Não é o log de eventos, que só serve para depurar.

**Perdedores**:
Nos efeitos, os **Ativos na rodada** que chegaram à **Rodada real** e não venceram. Quem saiu antes não conta.

### Apostas

**Saldo**:
Dinheiro virtual de um **Jogador**. Também chamado de **pilha**.
_Evite_: fichas

**Saldo inicial**:
**Saldo** de cada **Jogador** no começo da **Partida**. Definido pelo **Líder**.

**Valor mínimo**:
Valor definido pelo **Líder** no lobby e fixo durante a **Partida** (APO-04). É o valor do **Ante**.

**Ante**:
Entrada obrigatória: no início de cada **Rodada**, todos os **Jogadores** não eliminados pagam o **Valor mínimo** para o **Pote**.

**Pote**:
Soma dos **Antes** e das apostas da **Rodada**.

**Aposta**:
Tudo o que um **Jogador** pôs no **Pote** na **Rodada**: o **Ante** mais o que apostou na **Fase de apostas** (APO-13). É o que a tela mostra. No código, o campo `aposta` do `engine` é só a segunda parte, sem o ante.

**Ativo na rodada**:
**Jogador** que não saiu da **Rodada** atual.

**Passar**:
Seguir na **Rodada** sem pagar nada. Só é possível quando ninguém aumentou na rodada.

**Cobrir**:
Igualar a maior aposta da **Rodada**. Só existe quando alguém aumentou.

**Aumentar**:
Apostar acima da maior aposta da **Rodada**.

**Sair**:
Desistir da **Rodada** atual (equivale a "fold" no poker). Não é sair da **Partida** nem **Sair da sala**.

**Teto**:
O máximo que cada **Jogador** pode apostar na **Fase de apostas**, além do **Ante**. Fixo durante a fase (APO-07).

**Máximo**:
Apostar até o **Teto**. Quando o teto é o **Saldo** inteiro do **Jogador**, o botão se chama **all-in**.

**Votação para tirar da rodada**:
Votação paga, aberta por qualquer **Jogador** contra o jogador da vez, que pode tirá-lo da **Rodada** (INA-02).

**Alvo da votação**:
O jogador da vez, contra quem a **Votação para tirar da rodada** foi aberta. O turno dele fica pausado até ela acabar.

**Eleitor**:
Quem pode votar numa **Votação para tirar da rodada**: os **Jogadores** não eliminados e conectados quando ela abriu, com o alvo (INA-02).

**Custo da votação**:
Quanto paga quem abre uma **Votação para tirar da rodada**, em múltiplos do **Valor mínimo** (SALA-10). Sai do jogo.

### Aprimoramentos

**Aprimoramento**:
Efeito comprado com dinheiro virtual. O dinheiro gasto sai do jogo.

**Efeito financeiro**:
Efeito que o app executa sozinho: mexe em dinheiro, restringe apostas ou protege (seção 6.11 da especificação). Também chamado de efeito executado pelo app.

**Efeito físico**:
Efeito sobre as cartas reais. O app só anuncia.

**Alvo**:
Quem o efeito atinge: o comprador, um **Jogador**, todos os outros ou todos (APR-02).

**Personalizado**:
**Aprimoramento** criado pelo **Líder**, válido só naquela **Sala**.
