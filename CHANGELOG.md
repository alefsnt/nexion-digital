# 📋 Histórico de Alterações do Código - NEXION

Este documento é atualizado a cada modificação feita nos arquivos do projeto.
Registra **o quê** foi alterado, **por quê**, e **em qual arquivo**.

---

## [v31.5] — 2026-06-29 17:45 (BRT)
### Arquivos alterados: `index.html`, `script.js`, `style.css`, `test_runner.html`

**O que foi feito (Melhorias de UI / Mobile):**
- **Menu Sanduíche**: Redução do tamanho e elevação do `z-index` no `index.html` para não sobrepor aos elementos globais.
- **Painel Superior (`global-dashboard`)**: Transformado em painel retrátil ("minimalista e sugestivo"). Padrão no mobile é encolher os detalhes. Clicar no painel dispara `toggleGlobalDashboard()` que expande a visão geral de ameaças, turnos e botões. Além disso, removido o ícone confuso de raio ao lado do nome "AÇÕES". Adicionada a regra `.dashboard-collapsed` no `style.css`.
- **Zoom de Cartas**: Criados botões `[ - ]` e `[ + ]` próximos a "Ver Todas". Implementado `ajustarZoomCartas(direcao)` no `script.js` que atualiza a variável global `window.mobileCardScale` para expandir e retrair o display das cartas de 0.6x a 1.8x.
- **Painel Dock de Ações**: Diminuição dos tamanhos absolutos e padding de `w-16 h-16` (desktop) para dimensões sensíveis (`w-14 h-14` etc) no mobile (`script.js`).
- **Testes**: `test_runner.html` foi atualizado para verificar se o JS dispara as mudanças de estado corretamente para as abas mobile e o zoom do painel de cartas.

---

## [v31.4] — 2026-06-29 12:12 (BRT)
### Arquivos alterados: `script.js`

**Problema:** Ao clicar em qualquer botão de ação (Mover, Revelar, Plantar, Trocar, Nexo), o jogo exibia a tela vermelha com `Uncaught SyntaxError: Invalid or unexpected token`.

**Causa raiz:** Na refatoração de responsividade anterior, as aspas dentro da string do evento `onclick` foram escapadas de forma equivocada (`onclick: 'setModoAcao(\\\'MOVER\\\', this)'`). Quando isso era renderizado para o HTML final, resultava em `<button onclick="setModoAcao(\'MOVER\', this)">`, o que é uma sintaxe inválida no navegador.

**O que foi feito:**
- **script.js (linhas 3049-3053)**: Substituído o escape triplo por aspas duplas e simples nativas. Agora o Javascript do botão renderiza corretamente como `<button onclick="setModoAcao('MOVER', this)">`.

---

## [v31.3] — 2026-06-29 12:08 (BRT)
### Arquivos alterados: `script.js`

**Problema:** Ao iniciar o jogo (clicar em "Iniciar Partida"), a tela vermelha de erro aparecia:
`TypeError: Cannot read properties of null (reading 'classList')` na linha 799.

**Causa raiz:** A função `switchTab()` (linha 799) usava IDs e classes antigas do sistema de abas
(`hud-panel`, `hud-tab-btn`, `tab-{id}`), mas o HTML havia migrado para o novo sistema de dock
(`dock-tab-content`, `dock-tab-btn`, `dock-tab-{id}`). O `document.getElementById('tab-acoes')`
retornava `null` porque o ID real é `dock-tab-acoes`.

**Correções:**
| Linha | Antes | Depois |
|-------|-------|--------|
| 799 | `function switchTab(tabId, btn) { ... getElementById('tab-${tabId}') ... }` | `function switchTab(tabId, titleText) { switchDockTab(null, tabId, titleText \|\| tabId); }` |
| 2560 | `switchTab('acoes', document.querySelectorAll('.hud-tab-btn')[1])` | `switchDockTab(null, 'acoes', 'Ações de Turno')` |

---

## [v31.2] — 2026-06-29 12:04 (BRT)
### Arquivos alterados: `index.html`

**Problema:** O `window.onerror` antigo usava `document.addEventListener('DOMContentLoaded', ...)`,
o que significava que se o erro ocorresse **depois** que o DOM já havia carregado, a tela vermelha
não apareceria.

**Correção:** Substituído por um check `if (document.body) showErr(); else addEventListener(...)`,
garantindo que erros em qualquer momento do ciclo de vida sejam exibidos.

---

## [v31.1] — 2026-06-29 11:46 (BRT)
### Arquivos alterados: `index.html`

**Problema:** A tela inicial não mostrava personagens para seleção. O jogo ficava em branco.

**Causa raiz:** A tag `<script src="script.js?v=30"></script>` no final do `index.html` foi
removida acidentalmente durante a refatoração de responsividade anterior. Sem ela, nenhuma função
JS executava, e o `initCharSelect()` nunca era chamado.

**Correções:**
- Restaurada a tag `<script src="script.js?v=31"></script>` antes de `</body>`
- Removida duplicação acidental do `<head>` (linhas 1-15 estavam duplicadas com CRLF/LF misto)

---

## [v30] — 2026-06-29 11:27 (BRT)
### Arquivos alterados: `script.js`, `index.html`

**Problema:** Botões do painel inferior enormes no celular; tela de Modo Personalizado
transbordando no mobile; ação "Mover" não destacava blocos vizinhos.

**Correções:**
- `script.js` (linha ~1860): Reinserida chamada `applyHighlights()` em `setModoAcao()`
- `script.js` (linha ~3050): Refatorado `updateDockUI()` com classes responsivas
  (`w-16 h-16 md:w-20 md:h-20`)
- `index.html` (linhas ~290-308): Tela de setup customizado refatorada com
  `md:flex-row`, `grid-cols-1 md:grid-cols-3`
- `index.html`: Cache-bust para `style.css?v=30`

---

## [v28-v29] — 2026-06-27 ~ 2026-06-28
### Arquivos alterados: `script.js`, `index.html`, `style.css`

**Resumo geral (pré-histórico registrado):**
- Sistema de Ilhas e Hub implementado (topologia hexagonal)
- Dock inferior com sistema de abas (Recursos, Ações, Cartas, Mochila, Grupo)
- Leque de cartas flutuante
- Dashboard global arrastável
- Menu sanduíche in-game
- Sistema de crônicas (log)
- Trilha do Esquecimento com timer circular
- Animações de selamento de Nexo
- Telas de vitória e derrota
