# 📚 Guia de Boas Práticas em Arquitetura de Jogos (Web & Python)

Como um desenvolvedor Sênior de Jogos (Web/JS/HTML e Python), a organização de código dita o sucesso e a escalabilidade de um projeto. Um projeto não organizado começa rápido, mas se torna insustentável ("Spaghetti Code"). Aqui estão as melhores práticas adotadas pela indústria.

## 1. Estruturação Clássica de Pastas
A regra de ouro é **Separation of Concerns (Separação de Responsabilidades)**. Arquivos diferentes lidam com lógicas diferentes. Uma estrutura madura de jogo Web/Python segue este padrão:

```text
/meu-jogo
 ├── /assets/             # Todos os recursos de mídia (nunca misture com código)
 │    ├── /img/           # Sprites, Meeples, Backgrounds
 │    ├── /audio/         # Efeitos sonoros, BGM
 │    └── /data/          # Arquivos JSON puros com status de cartas, diálogos, mapas.
 ├── /src/                # Código-fonte (Source)
 │    ├── /core/          # O coração do jogo (Main Loop, Game State)
 │    ├── /entities/      # Classes de Jogador, Inimigos, Itens (Heróis)
 │    ├── /ui/            # Tudo que toca no DOM, Modais, HUDs, Toasts
 │    ├── /systems/       # Regras globais (Sistema de Combate, Turnos, Física)
 │    └── /utils/         # Funções auxiliares matemáticas (Geometria Hexagonal, Rolagem de Dados)
 ├── /tools/              # Scripts em Python para pipelines (ex: autocrop.py)
 ├── /docs/               # GDD (Game Design Document), balanceamentos e anotações.
 ├── index.html           # Apenas o esqueleto básico do DOM.
 └── style.css            # Estilos centralizados.
```

## 2. Boas Práticas em JavaScript (Web Game Dev)

### 2.1. Fuja do "God Object" e Monólitos
No início do projeto, é comum ter um `script.js` único (como no nosso caso). Porém, em produção, utilizamos **ES6 Modules**. 
* **Mau:** Um arquivo de 3.000 linhas lidando com UI, dados e física.
* **Bom:** 
  ```javascript
  import { Player } from './entities/player.js';
  import { RenderMap } from './systems/render.js';
  import { GAME_STATE } from './core/state.js';
  ```

### 2.2. Arquitetura ECS (Entity-Component-System)
Para jogos complexos, não usamos Herança Profunda Clássica, mas sim a composição ECS.
- **Entidade:** O Herói (Apenas um ID).
- **Componente:** `Health { max: 10, current: 8 }`, `Position { x: 5, y: 10 }`.
- **Sistema:** O Sistema de Movimento pega todos que tem "Posição" e processa; O Sistema de Combate pega todos que tem "Health" e processa.

### 2.3. Data-Driven Design (Design Orientado a Dados)
Nunca chumbe (hardcode) balanceamento no código.
* **Mau:** `if (card.name === 'Sustento') player.acoes += 1;`
* **Bom:** Todos os status e cartas vêm de um arquivo `.json` limpo e fácil de equilibrar por um Game Designer. O motor (Engine) em JS só lê o JSON e o executa.

### 2.4. Minimize a manipulação de DOM durante o "Main Loop"
* O DOM (HTML) é muito lento. Se o seu jogo usar um loop como `requestAnimationFrame()`, atualizar o HTML 60 vezes por segundo fará o jogo travar.
* Solução: Atualize o DOM **apenas** quando o estado muda (arquitetura baseada em eventos ou arquitetura reativa). Para mapas pesados, usa-se a tag `<canvas>`.

## 3. Boas Práticas no HTML/CSS

### 3.1. Variáveis CSS (CSS Tokens)
Utilize variáveis globais no CSS para gerenciar temas e cores de forma unificada.
```css
:root {
  --color-primary-elion: #40e0d0;
  --hud-bg: rgba(0, 0, 0, 0.8);
  --border-glow: 0 0 10px rgba(14, 165, 233, 0.5);
}
```

### 3.2. Hierarquia de Z-Index
É o maior causador de dor de cabeça em UI de jogos Web.
* Mantenha uma tabela documentada de camadas:
  - Fundo / Background: `z-index: 0`
  - Mapa: `z-index: 10`
  - Meeples: `z-index: 20`
  - HUD Inferior: `z-index: 50`
  - Modais (Popups e Eventos): `z-index: 100`

## 4. Boas Práticas em Python (Utilitários e Lógica Backend)

Python é perfeito para automatizar assets, calcular algoritmos complexos ou até rodar o Backend de um jogo Multiplayer.

### 4.1. Ambientes Virtuais (VENV)
Nunca instale dependências globalmente. Se o seu `autocrop.py` precisa da biblioteca `Pillow` ou `rembg`, crie um `venv` (Ambiente Virtual) na sua pasta `/tools` e deixe as dependências isoladas nele.

### 4.2. Tipagem Estática (Type Hinting)
Em jogos, enviar um objeto em vez de um número (int) pode quebrar o jogo silenciosamente. Python possui *Type Hints*.
```python
# Ruim
def calcular_dano(atk, def):
    return atk - def

# Bom (Profissional)
def calcular_dano(ataque: int, defesa: int) -> int:
    dano_real = ataque - defesa
    return max(0, dano_real)
```

### 4.3. Scriptização de Processo Crítico (Pipelines)
Sempre automatize tarefas enfadonhas. O seu uso de scripts `.py` para remover fundos (backgrounds) e aplicar hexágonos já é uma **excelente prática profissional**. A etapa evolutiva é ter um script mestre, ex: `build_assets.py` que puxa todas as imagens "sujas", remove o fundo, recorta em hexágono e copia para a pasta `assets/` do jogo final automaticamente.

---

> [!TIP]
> **Resumo da sua evolução atual:** Você já alcançou a separação de diretórios movendo scripts para `/tools` e arquivos textuais para `/docs`. O próximo grande avanço evolutivo para o seu código Web (se decidir avançar a complexidade do motor do jogo) será adotar **ES6 Modules** para quebrar o `script.js` em arquivos com especialidades únicas.
