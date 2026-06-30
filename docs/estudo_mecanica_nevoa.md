# 🌫️ Estudo de Game Design: Balanceamento da Névoa

A Névoa em "Crônicas do Nexo" atua como uma barreira de controle de área extrema. Atualmente, se um grupo cooperativo não possui o personagem **Elion**, a presença de uma Névoa no mapa cria um "soft-lock" permanente (um bloqueio irremovível), pois não há mecânicas nativas ou Ações Básicas disponíveis para a equipe lidar com ela.

Para resolver este engessamento tático sem remover o perigo que a Névoa deve representar, elaborei **5 caminhos de design** que podemos adotar. Podemos implementar apenas uma ou misturar várias delas.

---

## 1. A Nova Ação Básica Universal: "Purificar"
*A solução mais robusta e justa para qualquer composição de equipe.*

Assim como os heróis podem "Mover", "Plantar" e "Trocar", podemos adicionar uma nova Ação Básica ao HUD de todos os jogadores.
- **Custo:** 1 Ação + 1 Luz (ou 1 Esperança).
- **Efeito:** O jogador remove 1 token de Névoa da região onde se encontra.
- **Análise:** Isso dá agência aos jogadores. Se uma rota vital for bloqueada, a equipe não perde o jogo por falta do Elion; eles precisam apenas se organizar para farmar uma Luz e limpar o caminho. Isso também valoriza imensamente o recurso "Luz" no jogo.

## 2. Upgrade Direto nas Harmonias do Deck
*A solução guiada pela sorte e recompensa.*

- **Brisa Purificadora (Reformulada):** Quando revelada, ela não apenas cura os status do herói, mas **zera toda a névoa** da região em que a exploração ocorreu.
- **Análise:** É temático e torna a revelação de tokens pelo mapa muito mais emocionante. O lado negativo é que depende da sorte (RNG). A equipe pode ficar presa se a carta demorar a aparecer.

## 3. O Sacrifício Heroico (Mecânica de Absorção)
*A solução de alto risco e recompensa tática.*

- **Regra:** Jogadores passam a poder Mover-se para dentro ou para fora de um bloco com Névoa, mesmo sem habilidades. No entanto, ao forçar a passagem, o herói **absorve a Névoa** para seu corpo: o herói fica **Ferido** (ou Exausto), mas 1 token de Névoa é removido do mapa.
- **Análise:** Combina perfeitamente com a atmosfera de sobrevivência e sacrifício do jogo. Torna a Névoa não uma parede de tijolos, mas um espinheiro que machuca quem o atravessa.

## 4. Sinergia de Plantio (A Terra Reage)
*A solução estratégica para mentes planejadoras.*

- **Regra:** Se um herói conseguir "Plantar" uma Semente ou Luz em um bloco (ou adjacente), a energia do plantio expurga a Névoa.
- **Análise:** Como a Névoa impede o Plantio no mesmo bloco, o grupo teria que plantar Luz nas bordas (blocos vizinhos) e usar mecânicas de expansão. É uma mecânica bem "eurogame", mas pode ser muito complexa para novos jogadores.

## 5. Expansão dos Itens do Suprimento (Stash)
*A solução de farm coletivo.*

- Criar um novo **Item Guardável** permanente no Mercado/Suprimento chamado **Cristal de Vento** ou **Incensário**.
- **Regra:** Qualquer jogador pode gastar recursos (ex: 1 Chave + 1 Fruto) para fabricar este item e guardá-lo no Baú Global. Qualquer um pode sacar e usar para dissipar 2 Névoas.
- **Análise:** Incentiva o uso do Baú da Equipe e a troca de itens, reforçando o lado puramente cooperativo da partida.

---

### 👑 Sugestão do Especialista:
A melhor abordagem para manter o jogo fluido é um modelo híbrido:
**Implementar a Solução 1 (Ação Básica) combinada com a Solução 2 (Harmonia).**

Ao dar uma Ação Básica cara (`1A + 1Luz`), os jogadores sempre terão uma rota de escape garantida, mas vai doer na economia deles. Ao mesmo tempo, puxar a "Brisa Purificadora" será motivo de comemoração, pois economiza esses recursos. E para que o herói **Elion** não fique inútil, as cartas dele devem limpar a névoa com custos paupérrimos (ex: gastando apenas 1 Semente para limpar 2 névoas), consolidando-o como o Rei do Controle de Área.
