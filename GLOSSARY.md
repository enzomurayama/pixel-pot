# Glossário do Pixel Pot

A mesa de apostas virtual de um grupo que joga cartas com um baralho real: o celular de cada um controla o dinheiro virtual, e o app não conhece o jogo de cartas. As regras citadas pelos IDs estão na [especificação](docs/especificacao-projeto.md).

Nas definições, uma palavra com inicial maiúscula, como Sala ou Rodada, é outro termo deste glossário.

## Índice

| [1. Sala e pessoas](#1-sala-e-pessoas) | [2. Partida e rodada](#2-partida-e-rodada) | [3. Apostas](#3-apostas) | [4. Aprimoramentos](#4-aprimoramentos) |
|---|---|---|---|
| 1.1 [Sala](#11-sala) | 2.1 [Partida](#21-partida) | 3.1 [Saldo](#31-saldo) | 4.1 [Aprimoramento](#41-aprimoramento) |
| 1.2 [Jogador](#12-jogador) | 2.2 [Rodada](#22-rodada) | 3.2 [Saldo inicial](#32-saldo-inicial) | 4.2 [Efeito financeiro](#42-efeito-financeiro) |
| 1.3 [Líder](#13-líder) | 2.3 [Fase](#23-fase) | 3.3 [Valor mínimo](#33-valor-mínimo) | 4.3 [Efeito físico](#43-efeito-físico) |
| 1.4 [Líder eliminado](#14-líder-eliminado) | 2.4 [Fase de compras](#24-fase-de-compras) | 3.4 [Ante](#34-ante) | 4.4 [Alvo](#44-alvo) |
| 1.5 [Espectador](#15-espectador) | 2.5 [Fase de apostas](#25-fase-de-apostas) | 3.5 [Pote](#35-pote) | 4.5 [Personalizado](#45-personalizado) |
| 1.6 [Visitante](#16-visitante) | 2.6 [Revelação](#26-revelação) | 3.6 [Aposta](#36-aposta) |  |
| 1.7 [Link do assento](#17-link-do-assento) | 2.7 [Rodada real](#27-rodada-real) | 3.7 [Ativo na rodada](#37-ativo-na-rodada) |  |
| 1.8 [Conectado](#18-conectado) | 2.8 [Liquidação](#28-liquidação) | 3.8 [Passar](#38-passar) |  |
| 1.9 [Verificação de presença](#19-verificação-de-presença) | 2.9 [Eliminado](#29-eliminado) | 3.9 [Cobrir](#39-cobrir) |  |
| 1.10 [Assento](#110-assento) | 2.10 [Histórico](#210-histórico) | 3.10 [Aumentar](#310-aumentar) |  |
| 1.11 [Cor de ficha](#111-cor-de-ficha) | 2.11 [Perdedores](#211-perdedores) | 3.11 [Sair](#311-sair) |  |
| 1.12 [Removido](#112-removido) |  | 3.12 [Teto](#312-teto) |  |
| 1.13 [Sair da sala](#113-sair-da-sala) |  | 3.13 [Máximo](#313-máximo) |  |
| 1.14 [Mesa](#114-mesa) |  | 3.14 [Votação para tirar da rodada](#314-votação-para-tirar-da-rodada) |  |
| 1.15 [Ordem da mesa](#115-ordem-da-mesa) |  | 3.15 [Alvo da votação](#315-alvo-da-votação) |  |
|  |  | 3.16 [Eleitor](#316-eleitor) |  |
|  |  | 3.17 [Custo da votação](#317-custo-da-votação) |  |

## 1. Sala e pessoas

### 1.1 Sala

O lugar onde o grupo joga, com um link de convite próprio e uma ou várias Partidas seguidas (SALA-14).

### 1.2 Jogador

Quem tem um Assento na Sala, inclusive o Líder.

### 1.3 Líder

O Jogador que criou a Sala ou recebeu a liderança: joga e também controla a Mesa.

### 1.4 Líder eliminado

O Líder depois de Eliminado: não aposta, mas mantém os controles da Mesa (LID-01).

### 1.5 Espectador

O Jogador Eliminado que não é o Líder: vê a Mesa, mas só pode Sair da sala ou assumir a liderança quando ela fica livre (ELI-05).

### 1.6 Visitante

Quem abriu o link da Sala e ainda não tem Assento; ao contrário do Espectador, não vê a Mesa durante a Partida (ELI-05).

### 1.7 Link do assento

O link de uso único, gerado pelo Líder, que passa um Assento a outro aparelho, diferente do link de convite, que só leva à Sala (SALA-09).

### 1.8 Conectado

O Jogador cujo celular o servidor sabe que está na Sala agora; o contrário é desconectado, ou offline (ARQ-09).

### 1.9 Verificação de presença

O momento, a cada 30 s, em que o servidor confere quem está Conectado (ARQ-09).

### 1.10 Assento

O lugar de um Jogador na Sala, ligado a um aparelho: apelido, Cor de ficha, Saldo e posição na Ordem da mesa.

### 1.11 Cor de ficha

A cor que identifica um Jogador na Sala, sorteada ao entrar e sem repetir, sem relação com o dinheiro, que é o Saldo (VIS-07).

### 1.12 Removido

O Jogador tirado da Sala pelo Líder, cujo Saldo sai do jogo (INA-04).

### 1.13 Sair da sala

Deixar o Assento por conta própria, com o mesmo efeito de ser Removido, diferente de Sair, que é só da Rodada (SALA-16).

### 1.14 Mesa

A mesa virtual da Sala: os Assentos na Ordem da mesa, os Saldos, o Pote e a vez de quem joga.

### 1.15 Ordem da mesa

A sequência dos Jogadores, sorteada no início e usada para os turnos e para sentar na vida real.

<br>

## 2. Partida e rodada

### 2.1 Partida

Um jogo completo dentro da Sala, do sorteio até haver um vencedor, ou mais de um, só no caso de ELI-08.

### 2.2 Rodada

Um ciclo completo, em seis Fases: Ante, Fase de compras, Fase de apostas, Revelação, Rodada real e Liquidação.

### 2.3 Fase

Cada uma das seis partes da Rodada, nunca chamada de "etapa", que é um termo do roteiro.

### 2.4 Fase de compras

A Fase, depois do Ante, em que todos escolhem ao mesmo tempo, em segredo, se compram um Aprimoramento.

### 2.5 Fase de apostas

A Fase em que os Jogadores apostam, em turnos.

### 2.6 Revelação

A Fase, logo depois da Fase de apostas, em que o app mostra a todos as compras da Rodada.

### 2.7 Rodada real

A Fase em que se joga a rodada do jogo de cartas, com o baralho físico, fora do app.

### 2.8 Liquidação

A Fase automática que encerra a Rodada: paga os seguros, divide o Pote, paga os bônus, elimina jogadores e avança a Ordem da mesa, nessa ordem (APR-13).

### 2.9 Eliminado

O Jogador que saiu da Partida por Saldo (ELI-01) ou pelo Líder (ELI-06), e que passa a Espectador ou a Líder eliminado.

### 2.10 Histórico

O que aconteceu nas últimas 20 Rodadas da Partida, à vista de todos na Mesa, diferente do log de eventos, que só serve para depurar (ARQ-04).

### 2.11 Perdedores

Nos efeitos, os Ativos na rodada que chegaram à Rodada real e não venceram, sem contar quem saiu antes.

<br>

## 3. Apostas

### 3.1 Saldo

O dinheiro virtual de um Jogador, também chamado de pilha, mas nunca de "fichas".

### 3.2 Saldo inicial

O Saldo de cada Jogador no começo da Partida, definido pelo Líder.

### 3.3 Valor mínimo

O valor do Ante, definido pelo Líder no lobby e fixo durante a Partida (APO-04).

### 3.4 Ante

A entrada obrigatória: no início de cada Rodada, todos os Jogadores não eliminados pagam o Valor mínimo para o Pote.

### 3.5 Pote

A soma dos Antes e das apostas da Rodada.

### 3.6 Aposta

Tudo o que um Jogador pôs no Pote na Rodada: o Ante mais o que apostou na Fase de apostas (APO-13).

### 3.7 Ativo na rodada

O Jogador que não saiu da Rodada atual.

### 3.8 Passar

Seguir na Rodada sem pagar nada, o que só é possível quando ninguém aumentou.

### 3.9 Cobrir

Igualar a maior aposta da Rodada, o que só existe quando alguém aumentou.

### 3.10 Aumentar

Apostar acima da maior aposta da Rodada.

### 3.11 Sair

Desistir da Rodada atual, como o "fold" do poker, sem sair da Partida nem Sair da sala.

### 3.12 Teto

O máximo que cada Jogador pode apostar na Fase de apostas, além do Ante, fixo durante a fase (APO-07).

### 3.13 Máximo

Apostar até o Teto; quando ele é o Saldo inteiro do Jogador, o botão se chama all-in.

### 3.14 Votação para tirar da rodada

A votação paga, aberta por qualquer Jogador, que pode tirar da Rodada o jogador da vez (INA-02).

### 3.15 Alvo da votação

O jogador da vez, contra quem a Votação para tirar da rodada foi aberta e cujo turno fica pausado até ela acabar.

### 3.16 Eleitor

Quem pode votar numa Votação para tirar da rodada: os Jogadores não eliminados e conectados quando ela abriu, inclusive o alvo (INA-02).

### 3.17 Custo da votação

Quanto paga quem abre uma Votação para tirar da rodada, em múltiplos do Valor mínimo: um dinheiro que sai do jogo (SALA-10).

<br>

## 4. Aprimoramentos

### 4.1 Aprimoramento

Um efeito comprado com dinheiro virtual, que sai do jogo.

### 4.2 Efeito financeiro

O efeito que o app executa sozinho: mexe em dinheiro, restringe apostas ou protege (seção 6.11 da especificação).

### 4.3 Efeito físico

O efeito sobre as cartas reais, que o app só anuncia.

### 4.4 Alvo

Quem o efeito atinge: o comprador, um Jogador, todos os outros ou todos (APR-02).

### 4.5 Personalizado

O Aprimoramento criado pelo Líder, válido só naquela Sala.
