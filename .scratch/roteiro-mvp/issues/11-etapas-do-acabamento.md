# Etapas do Acabamento

Type: grilling
Status: resolved
Blocked by: 09

## Question

O Marco 6 ([Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md)) abre com a revisão das skills `pixelfx` e `codixel` e inclui sprites quadro a quadro e animações do Motion (VIS-02, VIS-03), efeitos de vitória, eliminação e aprimoramento, sons (escolha e tabela do `tocarSom`), vibração em "sua vez", PWA instalável e Wake Lock. Em quais etapas isso se divide, em que ordem e de quais etapas de interface de [Divisão do servidor e da interface em etapas](09-divisao-do-servidor-e-da-interface-em-etapas.md) cada uma depende? Inclui: quais sprites e ícones (os dos aprimoramentos e os 8 a 12 da PERS-11) substituem os provisórios, quem desenha (dono no Aseprite, skills ou código) e o que é Sem PR, e o que o "Pronto quando" confere à mão num celular.

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas, com um ajuste: a vibração em "sua vez" sai do MVP. Os rótulos `A-A` a `A-G` são provisórios, como os `U-x` de [Divisão do servidor e da interface em etapas](09-divisao-do-servidor-e-da-interface-em-etapas.md): os IDs `E-xx` definitivos saem em "Montar o roteiro".

1. **Quem desenha:** o agente gera os sprites e os ícones com `codixel` e `pixelfx` (spritesheets PNG na grade 16×16 da VIS-04, no repositório; efeitos em código). O dono revisa no celular e pede ajustes na própria PR; retoque à mão, se quiser, no Piskel. Nenhum passo obrigatório do dono no Aseprite, que não está instalado; a `pixel-art-animator` e a `css-animation-skill` ficam de fora.
2. **Revisão das skills:** etapa Sem PR, a primeira do Marco 6, com o agente como responsável e o dono aprovando. O agente lê o `SKILL.md` e os scripts de `pixelfx` e `codixel`, aponta o que é arriscado e, com o aval, faz o commit no repositório de skills, que fica em `~/Downloads/repos/skills` (não em `~/Downloads/Projects/skills`, como dizem a seção 11.1 e o CLAUDE.md global), e as instala.
3. **Inventário de arte** que substitui o provisório: 13 ícones dos oficiais (um por CAT) sobre a moldura dos oficiais; a moldura dos oficiais e a moldura genérica dos personalizados (PERS-10); **10 ícones genéricos** da PERS-11 (raio, escudo, caveira, moeda, olho, coração, estrela, bomba, chave, fogo), separados dos oficiais para um personalizado nunca parecer oficial; sprites animados da VIS-03 (ficha girando, pote, explosão de efeito); ícone do app da PWA (192, 512 e maskable). Sem avatares e sem cartas (o baralho é real).
4. **Sons:** escolhidos numa etapa Protótipo no Acabamento, não no protótipo visual do Marco 1 (⚠ ajusta a VIS-05: "Montar o roteiro" registra que os sons saem do protótipo `prototype/sounds`). Treze nomes no `tocarSom`: `aposta` (cobrir ou aumentar), `passar`, `sair`, `sua-vez`, `compra`, `revelacao`, `efeito`, `votacao`, `prazo-acabando`, `vitoria-rodada`, `eliminacao`, `vitoria-partida`, `erro`. Arquivos `.wav` gerados no jsfxr e tocados pelo Howler.
5. **Quem ouve cada som:** ação de alguém (`aposta`, `passar`, `sair`, `compra`, `erro`) toca só no celular de quem agiu; só para você (`sua-vez`, `prazo-acabando`) toca só no do jogador da vez; evento da mesa (`revelacao`, `efeito`, `votacao`, `vitoria-rodada`, `eliminacao`, `vitoria-partida`) toca em todos. Espectadores e a mesa ouvem só os eventos da mesa.
6. **Botão de som:** liga/desliga no cabeçalho da sala, por aparelho (`localStorage`), começando ligado. O áudio destrava no primeiro toque (Howler).
7. **Wake Lock:** ativo enquanto a página da sala (`/s/:id`) estiver visível, do lobby ao `FIM`, pedido de novo no `visibilitychange`; sem botão; a tela inicial não o pede.
8. **Convite para instalar:** só na tela inicial, nunca dentro da sala. Android: botão "instalar" (`beforeinstallprompt`). iPhone: "Compartilhar → Adicionar à Tela de Início, antes de entrar numa sala", porque instalar depois perde o token (P-10); quem instalar mesmo assim usa a reatribuição (SALA-09).
9. **Vibração:** fora do MVP, adiada pelo dono. ⚠ Ajusta a VIS-02 e o escopo do Marco 6 de [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md): "Montar o roteiro" acrescenta à VIS-02 a nota "vibração em 'sua vez': depois do MVP".
10. **As etapas do Marco 6**, nesta ordem:

    | | Tipo · Branch | Escopo | Depende de |
    |---|---|---|---|
    | A-A | Sem PR (agente, com aval do dono) | Revisar `pixelfx` e `codixel`, commitar no repositório de skills e instalar (item 2) | — |
    | A-B | Protótipo · `prototype/sounds` | Página com 3 a 4 candidatos do jsfxr por evento (item 4); o dono escolhe com os amigos no celular; a tabela vai para a VIS-05 | — (pode correr a qualquer momento, até junto da partida de teste 2) |
    | A-C | PR · `feat/art-icons` | 13 ícones oficiais, as duas molduras e os 10 genéricos (item 3), no lugar dos provisórios de U-H, U-I e U-L | A-A, U-L |
    | A-D | PR · `feat/table-animations` | Sprites animados (ficha girando, pote, explosão de efeito) e deslocamentos com o Motion (fichas ao pote, banners entrando), com `prefers-reduced-motion` | A-A, E-N |
    | A-E | PR · `feat/game-effects` | Efeitos de vitória (piscar), eliminação (tremor de tela) e aprimoramento (explosão na revelação), partículas no pote, com `pixelfx` | A-D |
    | A-F | PR · `feat/sounds` | Howler, tabela do `tocarSom` com os 13 arquivos, quem ouve cada som (item 5), botão de som (item 6) | A-B, E-N |
    | A-G | PR · `feat/pwa` | `vite-plugin-pwa` (`autoUpdate`, `navigateFallbackDenylist` para `/api` e `/parties`), manifesto, ícone do app (codixel), convite só na tela inicial (item 8), Wake Lock (item 7). Última etapa: fecha o MVP | A-A, S-E |

    A-C, A-D e A-F correm em paralelo entre si.

11. **"Pronto quando" conferido à mão**, além do `check` verde, com um Android e um iPhone (o dono tem os dois disponíveis, e ambos são exigidos):
    - **A-C:** catálogo, fase de compras e formulário do personalizado mostram os ícones finais em escala inteira, sem borrar; `grep` não acha ícone provisório.
    - **A-D e A-E:** num Android intermediário, sem engasgo visível numa rodada; com "reduzir movimento" ligado no sistema, sem tremor nem partículas, só fade; só `transform` e `opacity` animados (conferido na revisão).
    - **A-F:** com dois aparelhos, cada som toca no evento certo e só nos celulares certos (item 5); o botão desliga e lembra depois de recarregar; no iPhone, o som toca depois do primeiro toque.
    - **A-G:** no Android, instala pelo botão e abre em tela cheia com o ícone; no iPhone, instala seguindo o texto do Safari; a tela não apaga em 5 min com a sala aberta, nos dois; depois de um deploy novo, o app instalado se atualiza; sem rede, `/api` não responde do cache.
12. **Sem partida de teste 3:** o Acabamento não muda regra. O MVP está no ar quando a A-G é mesclada.

Vocabulário: nenhum termo novo do domínio (as categorias de quem ouve um som são detalhe da interface). Sem ADR: tudo é fácil de reverter antes de haver código.
