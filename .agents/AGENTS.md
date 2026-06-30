# Diretrizes Globais do Projeto (Topologia do Mapa e Lore)

Este documento registra as regras matemáticas e lore-lógicas imutáveis para a construção da topologia do tabuleiro do jogo. **Todos os agentes de IA devem consultar e obedecer** estritamente a estas regras ao editar ou adicionar mundos ao mapa do jogo (em `script.js` ou qualquer outro arquivo de lógica de mundo).

## O Códex Topológico (A Regra de Ouro)

O tabuleiro é gerado em uma grade hexagonal matemática utilizando coordenadas axiais `(q, r)` com as direções: `[{q:0,r:-1}, {q:1,r:-1}, {q:1,r:0}, {q:0,r:1}, {q:-1,r:1}, {q:-1,r:0}]`.

1. **A Encruzilhada**: É a origem universal. Coordenadas fixas `(0,0)`.
2. **NEXOS**: São os corações dos mundos. **Eles NUNCA devem tocar uma Trilha ou a Encruzilhada diretamente.** Isso é crítico. Trilhas e Nexos não são vizinhos (não têm distância axial = 1).
3. **REGIÕES**: Atuam como escudo ou barreira para o Nexo. Um Nexo DEVE sempre estar acompanhado de exatas 3 Regiões ao seu redor (em formato Y, ou seja, nas direções: `(dir+1)`, `(dir+3)`, e `(dir+5)` a partir de um eixo imaginário). As outras 3 arestas vizinhas do Nexo devem ser VAZIAS.
4. **TRILHAS**: Conectam caminhos entre a Encruzilhada e as Regiões, ou entre a Região de um mundo e a Região de outro mundo. 

### Exemplo Matemático para Geração (Simetria em Estrela):
Quando gerar um mundo `W` a uma distância `D=4` da Encruzilhada em uma direção base `d` (de 0 a 5):
- **O Nexo W**: Encontra-se na coordenada resultante de andar 4 vezes a direção `d`.
- **A Região de Entrada do Nexo W**: Ficará virada para a Encruzilhada. Portanto, ela se encontra exatamente a 3 vezes a direção `d`.
- **Trilhas até W**: Existirão Trilhas conectando o centro (0,0) a esta Região. Elas estarão exatamente nas posições de 1 vez a direção `d`, e 2 vezes a direção `d`.
- **Regiões Exteriores**: As outras duas Regiões do Mundo W ficam ao lado da extremidade oposta ao centro, ou seja, nos eixos relativos ao Nexo nas direções `(d+1)%6` e `(d+5)%6`.

**Nunca desvie deste padrão ao criar mundos baseados nesta franquia.** Trilhas levam a Regiões. Regiões dão acesso aos Nexos. Nexos ficam blindados. O mundo é uma malha estelar altamente conectada e matemática.

## Regra: Programação Defensiva em DOM (Anti Null)

**A partir de agora, use programação defensiva para todas as manipulações de DOM em projetos Vanilla JS.** 

Antes de tentar alterar propriedades como `.innerText`, `.innerHTML`, `.style` ou acessar `.classList` e outras propriedades, **você deve obrigatoriamente verificar se o elemento existe** para evitar o famoso crash de 'Cannot set properties of null'.

**Exemplo Errado (Proibido):**
```javascript
document.getElementById('acoes-count-text').innerText = '2/2';
```

**Exemplo Correto (Obrigatório):**
```javascript
const acoesElement = document.getElementById('acoes-count-text');
if (acoesElement) { 
    acoesElement.innerText = '2/2'; 
}
```

Essa regra se aplica a todas as IAs atuando neste projeto. Nunca assuma que um elemento de interface existe sem antes checá-lo, pois o design/HTML costuma mudar com frequência, o que quebra códigos estáticos de manipulação de DOM.

## Regra: Auto-Debugger Contínuo (Prevenção de Quebras)

**Ação Obrigatória:** Sempre que o usuário reportar na conversa um log de erro do tipo 'Global JS Error Detected' ou enviar uma imagem de tela vermelha com stacktrace apontando falha, o agente DEVE atuar proativamente como um Auto-Debugger sem esperar ordens de permissão.

**Passos:**
1. Vá diretamente aos arquivos descritos no StackTrace (ex: script.js).
2. Corrija o ReferenceError ou TypeError imediatamente aplicando programação defensiva.
3. Dispense a necessidade de criar um extenso 'implementation_plan' para correções de sintaxe/bugs imediatos; conserte rápido.
4. Documente as correções no CHANGELOG.md e avise o usuário da resolução.
