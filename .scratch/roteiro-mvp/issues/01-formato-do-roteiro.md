# Formato do roteiro

Type: grilling
Status: resolved
Blocked by: —

## Question

Onde o roteiro final fica (um arquivo em `docs/`, issues, outro formato) e qual é o modelo de cada etapa: escopo, regras da especificação cobertas, critério de pronto, dependências, e como uma etapa "sem PR" se diferencia de uma etapa com PR.

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas.

1. **Onde fica:** num arquivo versionado na main, `docs/roteiro-mvp.md`. A seção 16 da especificação ("Próximos passos") vira só um link para ele, para não haver duas listas.
2. **Identidade:** cada etapa tem um ID estável `E-01`, `E-02`… que nunca é renumerado, como as regras (seção 0). Uma etapa removida fica marcada como removida; uma etapa inserida depois ganha o próximo número livre. A ordem de execução é a ordem no arquivo, não a dos números. As dependências citam IDs, e o ID aparece nos títulos das PRs e nos commits (por exemplo, `feat(engine): ... (E-04)`).
3. **Três tipos de etapa:**
   - **PR:** branch `<tipo>/<descricao-curta>`, mesclada na main.
   - **Protótipo:** branch `prototype/...`, nunca mesclada; o resultado é uma decisão registrada.
   - **Sem PR:** trabalho manual (conta da Cloudflare, segredos, Figma…).
4. **Modelo de cada etapa:**

   ```markdown
   ### E-07 · <título>

   - **Tipo:** PR | Protótipo | Sem PR
   - **Branch:** `feat/engine-apostas`   (só PR e Protótipo)
   - **Responsável:** agente | dono   (só Sem PR)
   - **Depende de:** E-03, E-05
   - **Regras:** APO-01 a APO-10, CONF-02   (ou "—")
   - **Escopo:** o que entra
   - **Fora:** o que fica explicitamente para outra etapa (com o ID dela)
   - **Pronto quando:** lista verificável (testes, o que se vê no deploy, decisão registrada…)
   - **Status:** pendente | em andamento | concluída (link da PR)
   ```

   O modelo não tem estimativa de tamanho: caber numa sessão de agente é uma regra para dividir as etapas, não um campo. Os testes ficam em "Pronto quando", e o conteúdo deles vem do ticket "Estratégia de testes por etapa".
5. **Status:** a própria PR da etapa marca a etapa como "concluída" no roteiro, sem commit separado. Numa etapa Sem PR, quem fez o trabalho atualiza o Status com um commit de documentação na main.
6. **Agrupamento:** o arquivo tem uma seção por marco (`## Marco N: <nome>`, com uma linha sobre o que fica jogável ou visível ao fim dele), e as etapas ficam dentro dessas seções. Os marcos são decididos em "Marcos do MVP e ordem macro".
7. **Quando o arquivo é escrito:** as decisões ficam nos tickets, e um ticket final, "Montar o roteiro", escreve o arquivo inteiro de uma vez (e troca a seção 16 pelo link). Esse ticket fica em "Not yet specified" até o resto do mapa estar resolvido.
8. **Vocabulário:** "etapa" continua sendo o termo do roteiro, sempre com o ID (`E-05`), para não se confundir com as fases da rodada, que a especificação às vezes também chama de "etapa". "Etapa", "marco" e "roteiro" são termos do processo, não do domínio do jogo: não vão para o glossário e são definidos no cabeçalho de `docs/roteiro-mvp.md`.
