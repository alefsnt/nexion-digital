        /* 
         * ======================================================================
         * SUMÁRIO DO ARQUIVO (ARQUITETURA DE CÓDIGO)
         * ======================================================================
         * 1. MEEPLES (Arte Vetorial Fiel ao Manual)
         * 2. DECKS GLOBAIS
         * 3. ENGINE CENTRAL E MAPA
         * 3.5. MECÂNICA DE STASH E POCKET
         * 4. SISTEMA DE DRAG AND DROP DO HUD
         * 4. INICIAR PARTIDA
         * 5. AÇÕES E REGRAS DE EXPLORAÇÃO
         * ======================================================================
         */

        /* ======================================================================
           [1] MEEPLES (ARTE VETORIAL FIEL AO MANUAL)
        ====================================================================== */
        const MEEPLES = {
            elion: `<img class="pawn-img" src="assets/elion.png?v=2" alt="Elion">`,
            tessara: `<img class="pawn-img" src="assets/tessara.png?v=2" alt="Tessara">`,
            torven: `<img class="pawn-img" src="assets/torven.png?v=2" alt="Torven">`,
            aurenya: `<img class="pawn-img" src="assets/aurenya.png?v=4" alt="Aurenya">`,
            orien: `<img class="pawn-img" src="assets/orien.png" alt="Orien">`,
            nerion: `<img class="pawn-img" src="assets/nerion.png" alt="Nerion">`
        };

        // --- SISTEMA DE AUTENTICAÇÃO (GATEKEEPER) ---
        let tentativasSenha = 0;
        function verificarSenha() {
            const inputEl = document.getElementById('input-password');
            const errorMsg = document.getElementById('password-error-msg');
            const btn = document.getElementById('btn-password');
            if(!inputEl || !errorMsg || !btn) return; // Programação Defensiva

            const senhaDigitada = inputEl.value;

            if (senhaDigitada === 'FdRt33') {
                document.getElementById('modal-password').classList.add('hidden');
                const charSelect = document.getElementById('modal-char-select');
                if (charSelect) {
                    charSelect.classList.remove('hidden');
                    charSelect.classList.add('flex'); // Retorna o flex que foi suprimido pelo hidden
                }
            } else {
                tentativasSenha++;
                errorMsg.classList.remove('hidden');
                if (tentativasSenha >= 4) {
                    errorMsg.innerText = 'Acesso negado. Entre em contato com o desenvolvedor do jogo.';
                    inputEl.disabled = true;
                    btn.disabled = true;
                    inputEl.classList.add('opacity-50', 'cursor-not-allowed');
                    btn.classList.add('opacity-50', 'cursor-not-allowed');
                } else {
                    errorMsg.innerText = 'Senha inválida. Tente novamente.';
                    inputEl.value = '';
                }
            }
        }

        // --- SISTEMA DE ALVOS ---
        let currentTargetCallback = null;
        function abrirSelecaoAlvo(titulo, desc, filterFn, callback) {
            const list = document.getElementById('target-list');
            list.innerHTML = '';
            const validTargets = gameState.players.filter(filterFn);
            
            if(validTargets.length === 0) {
                showToast("Nenhum alvo válido encontrado.", "fa-ban", "text-orange-400");
                return false;
            }

            validTargets.forEach(tgt => {
                const btn = document.createElement('button');
                btn.className = "w-full text-left bg-slate-800 hover:bg-slate-700 text-white p-3 rounded border border-slate-600 mb-2 transition flex items-center justify-between";
                btn.innerHTML = `<span><i class="fas fa-user text-sky-400 mr-2"></i> ${tgt.char.name}</span> <span class="text-[10px] bg-black/50 px-2 py-1 rounded">Selecionar</span>`;
                btn.onclick = () => {
                    document.getElementById('modal-select-target').classList.add('hidden');
                    callback(tgt);
                };
                list.appendChild(btn);
            });

            document.getElementById('target-modal-title').innerText = titulo;
            document.getElementById('target-modal-desc').innerText = desc;
            document.getElementById('modal-select-target').classList.remove('hidden');
            return true; 
        }
        function fecharTargetModal() { document.getElementById('modal-select-target').classList.add('hidden'); verificarTimerTurno(); }

        const PERSONAGENS = [
            { id: 'elion', themeColor: '#eab308', customSvg: MEEPLES.elion, name: 'Elion, Ecomante', short: 'EL', passivaNome: 'Canção do Zelo', passivaImage: 'assets/deck-elion1.png', passivaDesc: 'Aliados que iniciam seu turno na mesma região que Elion podem realizar sua primeira ação de movimento sem custo.', bg: 'bg-emerald-600', color: 'from-green-500 to-emerald-700', passivaFn: (p) => { logSistema("A Aura de Elion está ativa. O bônus é automático.", "text-emerald-400"); return true;} },
            { id: 'tessara', themeColor: '#ef4444', customSvg: MEEPLES.tessara, name: 'Tessara, Tecelã', short: 'TE', passivaNome: 'Mãos Habilidosas', passivaImage: 'assets/deck-tess1.png', passivaDesc: 'Uma vez por turno, ao realizar Trocar, Tessara pode trocar 1 recurso do inventário com o suprimento por 1 Semente ou 1 Fruto.', bg: 'bg-indigo-600', color: 'from-blue-500 to-indigo-700', passivaAsync: true, passivaFn: (p) => { 
                prepararTransmutacao(); logCr(`Tessara usou Mãos Habilidosas.`, p); showToast("Transmutação Aberta", "fa-magic", "text-yellow-400"); return true; 
            } },
            { id: 'torven', themeColor: '#3b82f6', customSvg: MEEPLES.torven, name: 'Torven, Baluarte', short: 'TO', passivaNome: 'Vigilância Constante', passivaImage: 'assets/deck-torven1.png', passivaDesc: 'Uma vez por rodada, se um jogador no mesmo Mundo receber uma penalidade, Torven pode sofrê-la em seu lugar.', bg: 'bg-rose-700', color: 'from-red-600 to-rose-800', passivaAsync: true, passivaFn: (p) => { 
                return abrirSelecaoAlvo("Vigilância Constante", "Escolha um aliado sofrendo penalidade no mesmo Mundo.", 
                    (op) => op.id !== p.id && mapData.get(`${op.q},${op.r}`).worldName === mapData.get(`${p.q},${p.r}`).worldName && (op.status.ferido || op.status.exausto),
                    (alvo) => {
                        if(alvo.status.ferido) { alvo.status.ferido = false; p.status.ferido = true; logCr(`Torven absorveu o Ferimento de ${alvo.char.short}.`, p); }
                        if(alvo.status.exausto) { alvo.status.exausto = false; p.status.exausto = true; logCr(`Torven absorveu a Exaustão de ${alvo.char.short}.`, p); }
                        p.passivaUsada = true; updateUI(); verificarTimerTurno();
                    }
                );
            } },
            { id: 'aurenya', themeColor: '#22c55e', customSvg: MEEPLES.aurenya, name: 'Aurenya, Germ.', short: 'AU', passivaNome: 'Solo Fértil', passivaImage: 'assets/deck-aurenya1.png', passivaDesc: 'Sempre que um aliado entrar na região de Aurenya, ele pode realizar Plantar gratuitamente.', bg: 'bg-orange-600', color: 'from-yellow-500 to-orange-600', passivaFn: (p) => { logSistema("Solo Fértil permite a aliados plantarem grátis.", "text-orange-400"); return true;} },
            { id: 'orien', themeColor: '#d97706', customSvg: MEEPLES.orien, name: 'Orien, Cartógrafo', short: 'OR', passivaNome: 'Bússola Interna', passivaImage: 'assets/deck-orien1.png', passivaDesc: 'Orien não gasta Chave para transitar de mundo a partir de um bloco de Trilha.', bg: 'bg-cyan-600', color: 'from-cyan-500 to-blue-600', passivaFn: (p) => { logSistema("Bússola Interna é automática.", "text-cyan-400"); return true;} },
            { id: 'nerion', themeColor: '#f8fafc', customSvg: MEEPLES.nerion, name: 'Nerion, Arquiv.', short: 'NE', passivaNome: 'Visão Clara', passivaImage: 'assets/deck-nerion1.png', passivaDesc: 'Uma vez por rodada, Nerion pode olhar o topo do deck de Interferência e decidir mantê-lo ou colocá-lo no fundo.', bg: 'bg-fuchsia-700', color: 'from-purple-500 to-fuchsia-700', passivaAsync: true, passivaFn: (p) => { 

                if(DECK_INTERFERENCIA.length === 0) DECK_INTERFERENCIA = embaralhar(criarDeckOficial(constroiInterferencia()));
                if(DECK_INTERFERENCIA.length > 0) { 
                    const ncTitle = document.getElementById('nerion-card-title');
                    const ncDesc = document.getElementById('nerion-card-desc');
                    const ncModal = document.getElementById('modal-nerion');
                    if(ncTitle) ncTitle.innerText = DECK_INTERFERENCIA[0].nome; 
                    if(ncDesc) ncDesc.innerText = DECK_INTERFERENCIA[0].efeito; 
                    if(ncModal) ncModal.classList.remove('hidden'); 
                    logCr(`Nerion espiou o deck de Ameaça.`, p); 
                    return true;
                } return false;
            } }
        ];

        function resolverPassivaNerion(acao) {
            if(acao === 'fundo') { 
                const c = DECK_INTERFERENCIA.shift(); DECK_INTERFERENCIA.push(c); 
                showToast("Ameaça Pro Fundo", "fa-arrow-down", "text-fuchsia-400"); logCr(`Visão Clara: Ameaça ocultada no fundo.`); 
            } else { 
                showToast("Mantido no Topo", "fa-lock", "text-fuchsia-400"); logCr(`Visão Clara: Destino mantido no topo.`); 
            }
            const ncModal = document.getElementById('modal-nerion');
            if(ncModal) ncModal.classList.add('hidden');
            getActivePlayer().passivaUsada = true; updateUI(); verificarTimerTurno();
        }

        // --- SISTEMA DE TRANSMUTAÇÃO (TESSARA) ---
        function prepararTransmutacao() {
            const p = getActivePlayer();
            const fromSelect = document.getElementById('transmute-from');
            const opts = Object.entries(p.inv).filter(([k,v]) => v>0).map(([k,v]) => `<option value="${k}">${k.toUpperCase()} (Você tem ${v})</option>`).join('');
            if(!opts) { showToast("Inventário Vazio.", "fa-box-open", "text-orange-400"); return; }
            if(fromSelect) fromSelect.innerHTML = opts;
            const modalTrans = document.getElementById('modal-transmute');
            if(modalTrans) modalTrans.classList.remove('hidden');
        }
        function confirmarTransmutacao() {
            const p = getActivePlayer();
            const fromSelect = document.getElementById('transmute-from');
            const toSelect = document.getElementById('transmute-to');
            if(!fromSelect || !toSelect) return;
            const fromKey = fromSelect.value;
            const toKey = toSelect.value;
            if(p.inv[fromKey] < 1) return showToast("Falta recurso.", "fa-times", "text-red-500");
            p.inv[fromKey]--; p.inv[toKey]++;
            logCr(`Tessara transmutou 1 ${fromKey.toUpperCase()} em 1 ${toKey.toUpperCase()}.`, p);
            showToast("Transmutação Feita!", "fa-magic", "text-indigo-400");
            const modalTrans = document.getElementById('modal-transmute');
            if(modalTrans) modalTrans.classList.add('hidden');
            p.passivaUsada = true; updateUI(); verificarTimerTurno();
        }
        function cancelarTransmutacao() { const m = document.getElementById('modal-transmute'); if(m) m.classList.add('hidden'); verificarTimerTurno(); }

        const gerarDeckPersonagem = (id) => {
            let s = [];
            if(id === 'elion') { s = [ 
                {nome: 'Hino da Purificação', image: 'assets/deck-elion2.png', custoStr: '1A + 2Esp', acao:1, req:{esperanca:2}, efeito:'Ignora a próxima Carta de Interferência do ciclo.', onUse: (p) => { gameState.interferenciaProtegida = true; logCr('Hino da Purificação: A próxima Interferência será ignorada.', p); showToast("Proteção Ativa", "fa-shield-alt", "text-sky-300"); } }, 
                {nome: 'Acorde de Convergência', image: 'assets/deck-elion3.png', custoStr: '1A + 1Sem', acao:1, req:{semente:1}, efeito:'Mova até dois aliados para sua região.', needsTarget: true, targetFilter: op => op.id !== id, onUse: (p, alvo) => { alvo.q = p.q; alvo.r = p.r; logCr(`Convergência: ${alvo.char.short} foi puxado.`, p); renderMap(); } }, 
                {nome: 'Melodia do Vigor', image: 'assets/deck-elion4.png', custoStr: '1A + 1Fru', acao:1, req:{fruto:1}, efeito:'Remova Ferido ou Exausto de si ou aliado na região.', needsTarget: true, targetFilter: op => op.q === p.q && op.r === p.r && (op.status.ferido || op.status.exausto), onUse: (p, alvo) => { alvo.status.ferido = false; alvo.status.exausto = false; logCr(`Melodia do Vigor curou ${alvo.char.short}.`, p); showToast("Curado!", "fa-heart", "text-green-400"); } }, 
                {nome: 'Dissonância Contida', image: 'assets/deck-elion5.png', custoStr: '1A + 1Sem', acao:1, req:{semente:1}, efeito:'Remova até 2 tokens de Névoa da região.', onUse: (p) => { const hex = mapData.get(`${p.q},${p.r}`); hex.nevoa = Math.max(0, hex.nevoa - 2); renderMap(); logCr('Névoa dissipada por Elion.', p); } },
                {nome: 'Eco Inspirador', image: 'assets/deck-elion6.png', custoStr: '1A + 1Esp', acao:1, req:{esperanca:1}, efeito:'Aliado ganha Ação de Mover ou Plantar.', needsTarget: true, targetFilter: op => op.id !== id, onUse: (p, alvo) => { alvo.acoes++; logCr(`Eco Inspirador deu +1 Ação para ${alvo.char.short}.`, p); } },
                {nome: 'Frequência Protetora', image: 'assets/deck-elion7.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Protege a região atual contra Névoas.', onUse: (p) => { const hex = mapData.get(`${p.q},${p.r}`); hex.protegidoNevoa = true; logCr('Região temporariamente blindada contra Névoa.', p); } }
            ]; }
            else if(id === 'tessara') { s = [ 
                {nome: 'Dádiva da Abundância', image: 'assets/deck-tess2.png', custoStr: '1A + 1Sem', acao:1, req:{semente:1}, efeito:'Puxe até 2 recursos de região adjacente.', onUse: (p) => { gameState.modoAcao = 'TESSARA_ABUNDANCIA'; showToast("Selecione uma região adjacente.", "fa-hand-pointer", "text-sky-400"); logCr(`Dádiva da Abundância: Aguardando seleção de região.`, p); } }, 
                {nome: 'Colheita Perfeita', image: 'assets/deck-tess3.png', custoStr: '1A', acao:1, req:{}, efeito:'Um aliado com Semente planta grátis.', needsTarget: true, targetFilter: op => op.q===p.q && op.r===p.r && op.inv.semente > 0, onUse: (p, alvo) => { alvo.inv.semente--; const hexAtual = mapData.get(`${alvo.q},${alvo.r}`); hexAtual.resourceTokens.push({tipo: 'semente', plantedBy: alvo.id, growth: 0, hidden: true}); hexAtual.justPlanted = true; logCr(`Colheita Perfeita: ${alvo.char.name} plantou grátis.`, p); showToast("Colheita Perfeita!", "fa-leaf", "text-green-400"); renderMap(); } }, 
                {nome: 'Fio Transmutador', image: 'assets/deck-tess4.png', custoStr: '1A + 1Fru', acao:1, req:{fruto:1}, efeito:'Descarte 1 recurso p/ ganhar Chave ou Luz.', onUse: (p) => { 
                    const itens = Object.keys(p.inv).filter(k => p.inv[k] > 0);
                    if(itens.length === 0) { showToast("Inventário Vazio.", "fa-ban", "text-red-400"); p.acoes++; p.habilidadeUsada = false; return; }
                    const escolhas = itens.map(k => ({ cost: { [k]: 1 }, text: `Descartar 1 ${k.toUpperCase()}` }));
                    const titleEl = document.getElementById('event-title');
                    const descEl = document.getElementById('event-desc');
                    const choicesEl = document.getElementById('event-choices');
                    const modalEl = document.getElementById('modal-event');
                    if(titleEl) titleEl.innerText = 'Fio Transmutador';
                    if(descEl) descEl.innerText = 'Escolha qual recurso descartar para transmutar em Luz.';
                    const html = escolhas.map((e, idx) => `<button class="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 px-4 rounded transition border border-zinc-700 mb-2" onclick="escolherFio(${idx})">${e.text}</button>`).join('');
                    if(choicesEl) choicesEl.innerHTML = html;
                    if(modalEl) modalEl.classList.remove('hidden');
                    window.escolherFio = function(i) {
                        const es = escolhas[i];
                        for(let k in es.cost) { gastarRecurso(p, k, es.cost[k]); }
                        p.inv.luz++; showToast("+1 Luz", "fa-sun", "text-yellow-400");
                        logCr(`Fio Transmutador converteu ${Object.keys(es.cost)[0]} em Luz.`, p);
                        const mEl = document.getElementById('modal-event');
                        if(mEl) mEl.classList.add('hidden');
                        renderMap(); updateUI();
                    };
                } },
                {nome: 'Tear da Realidade', image: 'assets/deck-tess5.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Olhe token oculto adjacente. Pode descartá-lo se for Dissonância.', onUse: (p) => { gameState.modoAcao = 'TESSARA_TEAR'; showToast("Selecione um bloco adjacente.", "fa-eye", "text-sky-400"); logCr('Tear da Realidade: Aguardando seleção de bloco.', p); } },
                {nome: 'Sintonia Arquitetônica', image: 'assets/deck-tess6.png', custoStr: '1A + 1Esp', acao:1, req:{esperanca:1}, efeito:'Em Selar Nexo, um recurso conta como Coringa.', onUse: (p) => { gameState.sintoniaAtiva = true; logCr('Sintonia Arquitetônica ativada. Um recurso contará como coringa no próximo Nexo.', p); showToast("Coringa Arquitetônico", "fa-star", "text-yellow-300"); } },
                {nome: 'Empréstimo do Nexo', image: 'assets/deck-tess7.png', custoStr: '1A', acao:1, req:{}, efeito:'Pegue 1 recurso do suprimento. Adicione 1 Névoa aqui.', onUse: (p) => { p.inv.semente++; const h = mapData.get(`${p.q},${p.r}`); if(h.protegidoNevoa){logCr(`Empréstimo: Semente gerada, Névoa bloqueada.`, p);}else{h.nevoa++; logCr(`Empréstimo: +1 Semente, mas gerou Névoa.`, p);} renderMap(); } }
            ]; }
            else if(id === 'torven') { s = [ 
                {nome: 'Mártir', image: 'assets/deck-torven2.png', custoStr: '1A', acao:1, req:{}, efeito:'Receba Ferido e Exausto. Gere 2 Sacrifícios e 1 Esperança.', onUse: (p) => { p.status.ferido = true; p.status.exausto = true; p.inv.sacrificio += 2; p.inv.esperanca++; logCr(`${p.char.name} tornou-se Mártir.`, p); } }, 
                {nome: 'Vanguarda Inabalável', image: 'assets/deck-torven3.png', custoStr: '1A', acao:1, req:{}, efeito:'Se Ferido/Exausto, Mover ignora restrições.', onUse: (p) => { gameState.vanguardaAtiva = true; logCr('Vanguarda Inabalável: O próximo Mover ignorará Névoas e penalidades.', p); showToast("Vanguarda Ativa", "fa-shield-alt", "text-slate-300"); } }, 
                {nome: 'Bastião de Sangue', image: 'assets/deck-torven4.png', custoStr: '1A + 1Sacr', acao:1, req:{sacrificio:1}, efeito:'Até próximo turno, ignora Interferências.', onUse: (p) => { gameState.interferenciaProtegida = true; logCr('Bastião de Sangue bloqueia a próxima ameaça.', p); showToast("Bastião Erguido", "fa-shield-alt", "text-red-400"); } }, 
                {nome: 'Investida Heroica', image: 'assets/deck-torven5.png', custoStr: '1A + 1Sem', acao:1, req:{semente:1}, efeito:'Mova rápido e absorva dano de aliado.', needsTarget: true, targetFilter: op => op.id !== id && op.status.ferido, onUse: (p, alvo) => { alvo.status.ferido = false; p.status.ferido = true; p.q = alvo.q; p.r = alvo.r; logCr(`Investida Heroica: Torven absorveu o ferimento de ${alvo.char.short}.`, p); renderMap(); } },
                {nome: 'Vínculo Compartilhado', image: 'assets/deck-torven6.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Aliado no mesmo Mundo pode Trocar à distância.', onUse: (p) => { gameState.ignorarDistanciaTroca = true; logCr('Vínculo: A próxima ação de Troca ignora distância.', p); showToast("Alcance Ampliado", "fa-exchange-alt", "text-sky-300"); } },
                {nome: 'Força na Adversidade', image: 'assets/deck-torven7.png', custoStr: '1A', acao:1, req:{}, efeito:'Em Selar Nexo, penalidades valem recursos.', onUse: (p) => { gameState.forcaAdversidadeAtiva = true; logCr('Força na Adversidade ativada. Penalidades reduzirão o custo de Selar Nexo.', p); showToast("Bênção no Sofrimento", "fa-heart", "text-red-400"); } }
            ]; }
            else if(id === 'aurenya') { s = [ 
                {nome: 'Jardim Suspenso', image: 'assets/deck-aurenya2.png', custoStr: '1A', acao:1, req:{}, efeito:'Guarde 2 Frutos/Sementes para aliados usarem.', onUse: (p) => { p.inv.fruto++; p.inv.semente++; logCr(`Jardim Suspenso gerou suprimento.`, p); } }, 
                {nome: 'Polinização Cruzada', image: 'assets/deck-aurenya3.png', custoStr: '1A + 1Sem', acao:1, req:{semente:1}, efeito:'Coloque tokens ocultos em regiões adjacentes.', onUse: (p) => { 
                    gameState.modoAcao = 'POLINIZACAO'; showToast('Clique numa região para plantar a semente oculta!', 'fa-hand-pointer', 'text-cyan-400');
                } }, 
                {nome: 'Jardim Silvestre', image: 'assets/deck-aurenya4.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Plante 1 recurso coringa em um espaço vazio.', onUse: (p) => { 
                    const hex = mapData.get(`${p.q},${p.r}`);
                    if(hex.resourceTokens.length === 0) { hex.resourceTokens.push({tipo: 'semente'}); logCr('Jardim Silvestre foi ativado.', p); renderMap(); }
                    else { showToast("Já há um token aqui", "fa-ban", "text-slate-400"); p.inv.luz++; p.acoes++; p.habilidadeUsada = false; }
                } }, 
                {nome: 'Crescimento Acelerado', image: 'assets/deck-aurenya5.png', custoStr: 'Livre', acao:0, req:{}, efeito:'Sacrifique 1 Semente para ganhar 1 Fruto e 1 Luz.', onUse: (p) => { if(p.inv.semente>=1){ p.inv.semente--; p.inv.fruto++; p.inv.luz++; logCr('Crescimento converteu semente em Luz/Fruto.', p); } else { showToast("Falta semente", "fa-ban", "text-slate-400"); p.habilidadeUsada = false;} } }, 
                {nome: 'Enraizamento', image: 'assets/deck-aurenya6.png', custoStr: '1A', acao:1, req:{}, efeito:'Não pode ser movido este turno e ganha Defesa.', onUse: (p) => { gameState.interferenciaProtegida = true; logCr('Enraizamento ativou barreira contra Ameaça.', p); } }, 
                {nome: 'Reconhecimento de Terreno', image: 'assets/deck-aurenya7.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Olhe e troque tokens ocultos de 2 blocos.', onUse: (p) => { 
                    gameState.modoAcao = 'RECONHECIMENTO'; gameState.reconhecimentoBlocks = []; showToast('Selecione 2 blocos ocultos no mapa.', 'fa-hand-pointer', 'text-cyan-400');
                } }
            ]; }
            else if(id === 'orien') { s = [ 
                {nome: 'Atalho da Fé', image: 'assets/deck-orien2.png', custoStr: '1A + 1Cha', acao:1, req:{chave:1}, efeito:'Mova-se para Nexo revelado.', onUse: (p) => { const nexos = []; mapData.forEach(h => { if(h.type.name.includes('Nexo') && !h.isHidden) nexos.push(h); }); if(nexos.length === 0) { showToast("Nenhum Nexo revelado.", "fa-ban", "text-red-400"); p.acoes++; p.inv.chave++; p.habilidadeUsada = false; return; } p.q = nexos[0].q; p.r = nexos[0].r; logCr(`Atalho da Fé: ${p.char.name} teleportou-se para o Nexo.`, p); renderMap(); } }, 
                {nome: 'Mapeamento Rápido', image: 'assets/deck-orien3.png', custoStr: '1A', acao:1, req:{}, efeito:'Realize Revelar bloco sem custo de Luz.', onUse: (p) => { p.inv.luz++; logCr('Mapeamento: Recebeu Luz para revelar.', p); showToast("+1 Luz", "fa-sun", "text-white"); } }, 
                {nome: 'Marcha Incansável', image: 'assets/deck-orien4.png', custoStr: '1A + 1Fru', acao:1, req:{fruto:1}, efeito:'Mova-se até 3 blocos; coleta só no destino.', onUse: (p) => { p.acoes+=2; logCr('Marcha: Ganhou 2 ações exclusivas para mover.', p); showToast("Marcha Acelerada", "fa-shoe-prints", "text-orange-300"); } },
                {nome: 'Reconhecimento de Terreno', image: 'assets/deck-orien5.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Olhe e troque tokens ocultos de 2 blocos.', onUse: (p) => { 
                    gameState.modoAcao = 'RECONHECIMENTO'; gameState.reconhecimentoBlocks = []; showToast('Selecione 2 blocos ocultos no mapa.', 'fa-hand-pointer', 'text-cyan-400');
                } }, 
                {nome: 'Bússola Compartilhada', image: 'assets/deck-orien6.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Próximo acesso aliado a novo mundo não custa Chave.', onUse: (p) => { p.inv.chave++; logCr('Bússola: Gerou 1 Chave provisória para fendas.', p); showToast("+1 Chave", "fa-key", "text-yellow-400"); } },
                {nome: 'Portal Vinculado', image: 'assets/deck-orien7.png', custoStr: '1A + 1Cha', acao:1, req:{chave:1}, efeito:'Aliado pode se transportar de Nexo para cá.', needsTarget: true, targetFilter: op => op.id !== id, onUse: (p, alvo) => { alvo.q = p.q; alvo.r = p.r; logCr(`Portal Vinculado puxou ${alvo.char.name}.`, p); renderMap(); } }
            ]; }
            else { s = [ 
                {nome: 'Presciência', image: 'assets/deck-nerion2.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Reorganize 3 primeiras cartas de Interferência.', onUse: (p) => { 
                    if(DECK_INTERFERENCIA.length < 3) DECK_INTERFERENCIA = DECK_INTERFERENCIA.concat(embaralhar(criarDeckOficial(constroiInterferencia())));
                    const top3 = DECK_INTERFERENCIA.slice(0, 3);
                    const escolhas = top3.map((c, i) => ({ text: `Colocar '${c.nome}' no Topo`, idx: i }));
                    const titleEl = document.getElementById('event-title');
                    const descEl = document.getElementById('event-desc');
                    const choicesEl = document.getElementById('event-choices');
                    const modalEl = document.getElementById('modal-event');
                    if(titleEl) titleEl.innerText = 'Presciência';
                    if(descEl) descEl.innerText = 'Escolha qual das 3 próximas Interferências você deseja colocar no topo do deck.';
                    const html = escolhas.map((e, i) => `<button class="w-full bg-fuchsia-800 hover:bg-fuchsia-700 text-white font-bold py-3 px-4 rounded transition border border-fuchsia-700 mb-2" onclick="escolherPresciencia(${i})">${e.text}</button>`).join('');
                    if(choicesEl) choicesEl.innerHTML = html;
                    if(modalEl) modalEl.classList.remove('hidden');
                    window.escolherPresciencia = function(i) {
                        const picked = top3.splice(i, 1)[0];
                        top3.unshift(picked);
                        DECK_INTERFERENCIA.splice(0, 3, ...top3);
                        logCr(`Presciência manipulou as linhas do tempo.`, p);
                        showToast("Futuro Reescrito", "fa-eye", "text-purple-400");
                        const mEl = document.getElementById('modal-event');
                        if(mEl) mEl.classList.add('hidden');
                    };
                } }, 
                {nome: 'Conhecimento Arquivado', image: 'assets/deck-nerion3.png', custoStr: '1A + 1Esp', acao:1, req:{esperanca:1}, efeito:'Aliado recupera 1 Habilidade.', needsTarget: true, targetFilter: op => op.id !== id, onUse: (p, alvo) => { if(alvo.deck.length > 0) alvo.hand.push(alvo.deck.shift()); logCr(`Conhecimento: ${alvo.char.name} resgatou uma Habilidade do deck.`, p); updateUI(); } }, 
                {nome: 'Análise de Frequência', image: 'assets/deck-nerion4.png', custoStr: '1A', acao:1, req:{}, efeito:'Troque itens com aliado de qualquer região.', onUse: (p) => { gameState.ignorarDistanciaTroca = true; logCr('Análise: Sua próxima Troca ignora limites de distância.', p); showToast("Sinal de Troca Aberto", "fa-exchange-alt", "text-purple-400"); } }, 
                {nome: 'Reescrever Axioma', image: 'assets/deck-nerion5.png', custoStr: '1A + 1Fru', acao:1, req:{fruto:1}, efeito:'Substitua um token de recurso por um novo.', onUse: (p) => { const hex = mapData.get(`${p.q},${p.r}`); if(hex.resourceTokens.length > 0) { hex.resourceTokens.pop(); } hex.resourceTokens.push({tipo: 'esperanca'}); logCr('Axioma reescrito. Token local agora é Esperança.', p); renderMap(); } },
                {nome: 'Memória Eidética', image: 'assets/deck-nerion6.png', custoStr: '1A + 1Luz', acao:1, req:{luz:1}, efeito:'Copie a passiva de outro personagem.', needsTarget: true, targetFilter: op => op.id !== id, onUse: (p, alvo) => { 
                    p.char.passivaNome = alvo.char.passivaNome; p.char.passivaDesc = alvo.char.passivaDesc;
                    p.char.passivaImage = alvo.char.passivaImage;
                    p.char.passivaFn = alvo.char.passivaFn; p.char.passivaAsync = alvo.char.passivaAsync;
                    p.passivaUsada = false; // Permite usar a nova passiva imediatamente
                    logCr(`Memória Eidética: Nerion copiou a passiva '${alvo.char.passivaNome}'.`, p); 
                    showToast("Memória Copiada", "fa-brain", "text-fuchsia-300"); 
                } },
                {nome: 'Mente Focada', image: 'assets/deck-nerion7.png', custoStr: '1A + 1Sem', acao:1, req:{semente:1}, efeito:'Remova Exausto de si e ganhe +1 Ação.', onUse: (p) => { p.status.exausto = false; p.acoes++; logCr(`Mente Focada curou Exaustão e deu +1 Ação.`, p); } }
            ]; }
            return s.sort(()=>Math.random()-0.5);
        };

        /* ======================================================================
           [2] DECKS GLOBAIS
        ====================================================================== */
        let DECK_DISSONANCIA = []; let DECK_HARMONIA = []; let DECK_INTERFERENCIA = [];
        
        const criarDeckOficial = (cartas) => { let d = []; cartas.forEach(c => { for(let i=0; i<4; i++) d.push({...c}); }); return d.sort(() => Math.random() - 0.5); }
        function embaralhar(arr) { return arr.sort(() => Math.random() - 0.5); }

        const constroiDissonancia = () => [
            { tipo: 'Dissonância', nome: 'Solo Inóspito', efeito: 'Descarte 1 Semente ou 1 Fruto. Se não puder pagar, a região ganha Névoa.', escolha: [{cost: {semente:1}, text: 'Descartar 1 Semente'}, {cost: {fruto:1}, text: 'Descartar 1 Fruto'}], fallback: (p, hex) => { if(hex) { if(hex.protegidoNevoa) logMecanica(`Solo Inóspito: Névoa dissipada pelo escudo.`); else { hex.nevoa++; showToast("Névoa Adicionada", "fa-cloud", "text-slate-400"); logMecanica(`Solo Inóspito: Névoa surgiu.`); } } } },
            { tipo: 'Dissonância', nome: 'Cristais Cortantes', efeito: 'Escolha: receber Ferido OU descartar 1 Luz ou 1 Chave.', escolha: [{ferido: true, text: 'Receber Ferido'}, {cost: {luz:1}, text: 'Descartar 1 Luz'}, {cost: {chave:1}, text: 'Descartar 1 Chave'}], fallback: (p) => { p.status.ferido = true; showToast("Ferido!", "fa-tint", "text-red-500"); logMecanica(`Cristais Cortantes feriram o herói.`); } },
            { tipo: 'Dissonância', nome: 'Gêiser de Névoa', efeito: 'Adicione 1 Névoa à região. Proibido Plantar aqui.', acao: (p, hex) => { if(hex) { if(hex.protegidoNevoa) logMecanica(`Gêiser de Névoa contido pelo escudo.`); else { hex.nevoa++; hex.geiser = true; showToast("+1 Névoa", "fa-cloud", "text-slate-400"); logMecanica(`Gêiser de Névoa corrompeu a região.`); } } } },
            { tipo: 'Dissonância', nome: 'Gravidade Densa', efeito: 'Perde 1 Ação. Se já gastou, recebe Exausto.', acao: (p) => { if(p.acoes > 0) { p.acoes--; showToast("-1 Ação", "fa-minus-circle", "text-red-400"); logMecanica(`Gravidade consumiu 1 Ação.`);} else { p.status.exausto = true; showToast("Exausto", "fa-battery-empty", "text-orange-500"); logMecanica(`Gravidade esgotou a mente (Exausto).`);} } },
            { tipo: 'Dissonância', nome: 'Fenda Cativa', efeito: 'Região pegajosa. Pague 1 Ação extra ou 1 Semente para sair.', acao: (p, hex) => { if(hex) hex.fenda = true; showToast("Fenda Cativa", "fa-link", "text-red-500"); logMecanica(`Fenda Cativa ativada na região.`); } },
            { tipo: 'Dissonância', nome: 'Vórtice de Estática', efeito: 'Zona de supressão mística. Nenhuma Habilidade Ativa pode ser jogada aqui.', acao: (p, hex) => { if(hex) hex.vortice = true; showToast("Vórtice de Estática", "fa-bolt", "text-purple-500"); logMecanica(`Vórtice silenciou a região.`); } },
            { tipo: 'Dissonância', nome: 'Eco Parasita', efeito: 'Prenda 1 recurso seu nesta carta. Para recuperá-lo, gaste 1 Ação no bloco.', dinamico: 'parasita', fallback: () => { showToast("Sem recursos para parasitar.", "fa-check", "text-green-500"); } }
        ];

        const constroiHarmonia = () => [
            { tipo: 'Harmonia', nome: 'Colheita de Sustento', efeito: 'Item Guardável: 1A + 1Fru para remover Ferido e Exausto de um aliado na mesma região E dar +1 Ação no turno.', acao: (p) => { gameState.teamStash.items.push({nome: 'Sustento', isItem: true, custoStr: '1A+1Fru', acao: 1, req: {fruto:1}, efeito: 'Remove Ferido e Exausto de aliado, dá +1 Ação ao aliado.', onUse: (player, alvo) => { alvo.status.ferido = false; alvo.status.exausto = false; alvo.acoes += 1; logMecanica(`Sustento curou ${alvo.char.name} e deu ação extra.`); }, needsTarget: true, targetFilter: op => op.q === p.q && op.r === p.r}); showToast("Item pro Suprimento", "fa-box-open", "text-amber-400"); } },
            { tipo: 'Harmonia', nome: 'Anomalia de Pocket', efeito: 'Item Guardável (Uso Único): Desbloqueia permanentemente o Bolso, protegendo até 3 recursos contra o limite de carga do Exausto.', acao: (p) => { gameState.teamStash.items.push({nome: 'Pocket', isItem: true, custoStr: 'Livre', acao: 0, req: {}, efeito: 'Uso Único: Desbloqueia o Pocket para este personagem.', onUse: (player) => { player.hasPocket = true; renderStashUI(); updateUI(); showToast("Bolso Desbloqueado Permanentemente", "fa-shield-alt", "text-sky-400"); }}); showToast("Item pro Suprimento", "fa-box-open", "text-amber-400"); } },
            { tipo: 'Harmonia', nome: 'Brotar da Vida', efeito: 'A terra respondeu. Receba 1 Semente.', acao: (p) => { p.inv.semente++; showToast("+1 Semente", "fa-leaf", "text-green-400"); logMecanica(`A terra floresceu (+1 Semente).`); } },
            { tipo: 'Harmonia', nome: 'Centelha do Nexo', efeito: 'Energia pura. Receba 1 Luz.', acao: (p) => { p.inv.luz++; showToast("+1 Luz", "fa-sun", "text-white"); logMecanica(`Luz rara encontrada.`);} },
            { tipo: 'Harmonia', nome: 'Brisa Purificadora', efeito: 'Remove os estados Ferido e Exausto de si, E limpa toda a Névoa da sua região.', acao: (p) => { p.status.ferido = false; p.status.exausto = false; const hex = mapData.get(`${p.q},${p.r}`); if(hex) hex.nevoa = 0; showToast("Curado e Purificado", "fa-wind", "text-green-400"); logMecanica(`Brisa curou o jogador e purificou a região.`); } },
            { tipo: 'Harmonia', nome: 'Memória Resgatada', efeito: 'A Trilha do Esquecimento recua 1 espaço.', acao: () => { gameState.oblivionTrack = Math.max(0, gameState.oblivionTrack - 1); showToast("Ameaça Recuou", "fa-arrow-left", "text-fuchsia-400"); logMecanica(`Memória resgatada! A Ameaça recuou globalmente.`);} },
            { tipo: 'Harmonia', nome: 'Jardim Silvestre', efeito: 'Adicione 2 Frutos na região (colheita automática).', acao: (p, hex) => { if(hex) { hex.resourceTokens.push({tipo: 'fruto', hidden: false}); hex.resourceTokens.push({tipo: 'fruto', hidden: false}); showToast("+2 Frutos no Solo", "fa-apple-alt", "text-orange-400"); logMecanica(`Jardim Silvestre brotou 2 frutos na região.`); renderMap(); } } }
        ];

        const constroiInterferencia = () => [
            { tipo: 'Interferência', nome: 'Avanço do Vazio', efeito: 'A Trilha avança 1 espaço (Ou 2 se alguém estiver na Névoa/Dissonância).', acao: () => { 
                let avanco = 1;
                const inDanger = gameState.players.some(p => { const hex = mapData.get(`${p.q},${p.r}`); return hex && (hex.nevoa > 0 || hex.tokenValue === 'DISSONANCIA'); });
                if(inDanger) avanco = 2;
                avancarEsquecimento(avanco); logSistema(`O Vazio devorou fragmentos. Trilha avançou +${avanco}.`); 
            } },
            { tipo: 'Interferência', nome: 'Bruma Corrosiva', efeito: 'Adicione 1 Névoa à região do jogador alvo. Se já tiver Névoa, ele fica Ferido.', dinamico: 'bruma' },
            { tipo: 'Interferência', nome: 'Erosão Entrópica', efeito: 'O personagem mais rico descarta 1 Semente ou Luz. Senão, a Trilha avança 1.', dinamico: 'erosao', fallback: () => { avancarEsquecimento(1); showToast("Trilha Avançou!", "fa-skull", "text-red-500"); logSistema(`Ninguém pagou a Erosão. Trilha avançou.`); } },
            { tipo: 'Interferência', nome: 'Sobrecarga Anímica', efeito: 'Se alguém estiver Exausto, a Trilha avança 1. Senão, escolha alguém para ficar Exausto.', dinamico: 'sobrecarga' },
            { tipo: 'Interferência', nome: 'Instabilidade Dimensional', efeito: 'Quem estiver na Trilha fica Ferido, exceto se descartar 1 recurso qualquer.', acao: () => {
                gameState.players.forEach(p => {
                    const h = mapData.get(`${p.q},${p.r}`);
                    if(h && h.type.name === 'Trilha') {
                        let temItem = Object.keys(p.inv).find(k => p.inv[k] > 0);
                        if(temItem) { p.inv[temItem]--; logSistema(`${p.char.name} descartou ${temItem} para evitar Instabilidade.`); }
                        else { p.status.ferido = true; logSistema(`${p.char.name} foi ferido pela Instabilidade!`); }
                    }
                });
                updateUI(); showToast("Instabilidade Resolvida", "fa-bolt", "text-red-400");
            } }
        ];

        function getCartaDissonancia() { if(DECK_DISSONANCIA.length === 0) DECK_DISSONANCIA = embaralhar(criarDeckOficial(constroiDissonancia())); return DECK_DISSONANCIA.shift(); }
        function getCartaHarmonia() { if(DECK_HARMONIA.length === 0) DECK_HARMONIA = embaralhar(criarDeckOficial(constroiHarmonia())); return DECK_HARMONIA.shift(); }
        function getCartaInterferencia() { if(DECK_INTERFERENCIA.length === 0) DECK_INTERFERENCIA = embaralhar(criarDeckOficial(constroiInterferencia())); return DECK_INTERFERENCIA.shift(); }

        /* ======================================================================
           [3] ENGINE CENTRAL E MAPA
        ====================================================================== */
        const gameState = { oblivionTrack: 0, maxOblivion: 10, turn: 1, players: [], currentPlayerIndex: 0, modoAcao: null, skillPendente: null, btnAtivo: null, esperandoFim: false, transitandoTurno: false, nexosSelados: 0, cam: { x: 0, y: 0, scale: 1 }, timer: null, lastHexClicked: null, cartaInterfAtiva: null, matchMode: 'padrao', isUndoing: false, teamStash: { semente: 0, fruto: 0, luz: 0, chave: 0, esperanca: 0, sacrificio: 0, items: [] } };
        const getActivePlayer = () => gameState.players[gameState.currentPlayerIndex];

        let historyStack = [];

        function salvarEstado() {
            if(gameState.turn === 0 || !gameState.players || gameState.players.length === 0) return;
            
            const mapSnap = [];
            mapData.forEach((hex, key) => {
                mapSnap.push({
                    key: key, q: hex.q, r: hex.r,
                    type: hex.type.name, isHidden: hex.isHidden,
                    biome: hex.biome, worldName: hex.worldName, regionName: hex.regionName,
                    isSealed: hex.isSealed, estado: hex.estado,
                    tokenState: hex.tokenState, tokenValue: hex.tokenValue, nevoa: hex.nevoa,
                    resourceTokens: hex.resourceTokens.map(t => ({ tipo: t.tipo, hidden: t.hidden, plantedBy: t.plantedBy, growth: t.growth }))
                });
            });

            const playersSnap = gameState.players.map(p => ({
                id: p.char.id, q: p.q, r: p.r, _acoes: p._acoes,
                passivaUsada: p.passivaUsada, habilidadeUsada: p.habilidadeUsada,
                lastSoloFogTurn: p.lastSoloFogTurn,
                startedTurnFerido: p.startedTurnFerido, startedTurnExausto: p.startedTurnExausto,
                status: { ferido: p.status.ferido, exausto: p.status.exausto },
                inv: { ...p.inv },
                pocket: { ...p.pocket }, hasPocket: p.hasPocket,
                hand: p.hand.map(c => ({ nome: c.nome, owner: c.owner || p.char.id, originalOwner: c.originalOwner })),
                deck: p.deck.map(c => ({ nome: c.nome, owner: c.owner || p.char.id, originalOwner: c.originalOwner }))
            }));

            const stateSnap = {
                oblivionTrack: gameState.oblivionTrack, turn: gameState.turn, currentPlayerIndex: gameState.currentPlayerIndex,
                modoAcao: gameState.modoAcao, nexosSelados: gameState.nexosSelados,
                vanguardaAtiva: gameState.vanguardaAtiva, interferenciaProtegida: gameState.interferenciaProtegida,
                teamStash: { ...gameState.teamStash, items: [...gameState.teamStash.items] }
            };
            
            historyStack.push({ mapSnap, playersSnap, stateSnap });
            if(historyStack.length > 20) historyStack.shift();
            
            autoSave();
        }

        function autoSave() {
            try {
                const mapSnap = JSON.stringify(Array.from(mapData.entries()));
                const playersSnap = JSON.stringify(gameState.players);
                const stateSnap = JSON.stringify(gameState);
                const logEl = document.getElementById('log-content');
                localStorage.setItem('antiGravitySaveGame', JSON.stringify({ 
                    historyStack: historyStack, 
                    currentState: { mapSnap, playersSnap, stateSnap },
                    log: logEl ? logEl.innerHTML : '' 
                }));
            } catch(e) { console.error("Falha no Auto-Save", e); }
        }

        function desfazerAcao() {
            if(historyStack.length === 0) return;
            gameState.isUndoing = true;
            const snap = historyStack.pop();

            gameState.oblivionTrack = snap.stateSnap.oblivionTrack;
            gameState.turn = snap.stateSnap.turn;
            gameState.currentPlayerIndex = snap.stateSnap.currentPlayerIndex;
            gameState.modoAcao = snap.stateSnap.modoAcao;
            gameState.nexosSelados = snap.stateSnap.nexosSelados;
            gameState.vanguardaAtiva = snap.stateSnap.vanguardaAtiva;
            gameState.interferenciaProtegida = snap.stateSnap.interferenciaProtegida;
            gameState.teamStash = { ...snap.stateSnap.teamStash };

            snap.mapSnap.forEach(s => {
                const hex = mapData.get(s.key);
                if(!hex) return;
                let tKey = Object.keys(TERRAIN).find(k => TERRAIN[k].name === s.type);
                if(tKey) hex.type = TERRAIN[tKey];
                hex.isSealed = s.isSealed || false;
                hex.estado = s.estado || 'corrompido';
                hex.isHidden = s.isHidden; hex.tokenState = s.tokenState; hex.tokenValue = s.tokenValue;
                if(s.biome !== undefined) hex.biome = s.biome;
                if(s.worldName !== undefined) hex.worldName = s.worldName;
                if(s.regionName !== undefined) hex.regionName = s.regionName;
                hex.nevoa = s.nevoa; hex.resourceTokens = s.resourceTokens.map(t => ({ tipo: t.tipo, hidden: t.hidden, plantedBy: t.plantedBy, growth: t.growth }));
            });

            snap.playersSnap.forEach((ps, idx) => {
                const p = gameState.players[idx];
                p.q = ps.q; p.r = ps.r; p._acoes = ps._acoes;
                p.passivaUsada = ps.passivaUsada; p.habilidadeUsada = ps.habilidadeUsada;
                p.lastSoloFogTurn = ps.lastSoloFogTurn;
                p.startedTurnFerido = ps.startedTurnFerido; p.startedTurnExausto = ps.startedTurnExausto;
                p.status.ferido = ps.status.ferido; p.status.exausto = ps.status.exausto;
                
                Object.keys(ps.inv).forEach(k => { p.inv[k] = ps.inv[k]; });
                Object.keys(ps.pocket).forEach(k => { p.pocket[k] = ps.pocket[k]; });
                p.hasPocket = ps.hasPocket;
                
                const restoreCard = (cData) => {
                    for(let opData of PERSONAGENS) {
                        let d = gerarDeckPersonagem(opData.id);
                        let found = d.find(c => c.nome === cData.nome);
                        if(found) { found.owner = cData.owner; found.originalOwner = cData.originalOwner; return found; }
                    }
                    let allHarm = CARTAS_CICLO_HARMONIA;
                    let foundHarm = allHarm.find(c => c.nome === cData.nome);
                    if(foundHarm) { let copy = {...foundHarm}; copy.owner = cData.owner; copy.originalOwner = cData.originalOwner; return copy; }
                    
                    let allDiss = CARTAS_CICLO_DISSONANCIA;
                    let foundDiss = allDiss.find(c => c.nome === cData.nome);
                    if(foundDiss) { let copy = {...foundDiss}; copy.owner = cData.owner; copy.originalOwner = cData.originalOwner; return copy; }
                    return null;
                };

                p.hand = ps.hand.map(restoreCard).filter(c=>c);
                p.deck = ps.deck.map(restoreCard).filter(c=>c);
            });

            if(historyStack.length === 0) {
                const btn = document.getElementById('btn-undo');
                if(btn) { btn.disabled = true; btn.classList.add('opacity-50', 'cursor-not-allowed'); }
            }

            gameState.isUndoing = false;
            logSistema("Ação desfeita pelo usuário.", "text-slate-400");
            renderMap(); updateUI();
        }



        // --- SISTEMA DE SAVE/LOAD ---
        function salvarPartidaLocalStorage() {
            salvarEstado();
            if(historyStack.length === 0) { showToast("Nada para salvar ainda.", "fa-ban", "text-slate-400"); return; }
            localStorage.setItem('antiGravitySaveGame', JSON.stringify({ 
                historyStack: historyStack, 
                log: document.getElementById('log-content').innerHTML 
            }));
            showToast("Partida Salva!", "fa-save", "text-green-400");
        }

        function carregarPartidaLocalStorage() {
            const dataStr = localStorage.getItem('antiGravitySaveGame');
            if(!dataStr) { showToast("Nenhum save encontrado", "fa-exclamation-triangle", "text-yellow-400"); return; }
            try {
                const data = JSON.parse(dataStr);
                if(data.currentState) {
                    if(data.historyStack) historyStack = data.historyStack;
                    
                    const cs = data.currentState;
                    const mapEntries = JSON.parse(cs.mapSnap);
                    mapData.clear();
                    mapEntries.forEach(([key, s]) => { mapData.set(key, s); });
                    
                    const pSnaps = JSON.parse(cs.playersSnap);
                    pSnaps.forEach((ps, idx) => { Object.assign(gameState.players[idx], ps); });
                    
                    Object.assign(gameState, JSON.parse(cs.stateSnap));
                    
                    // Esconde as telas de setup
                    document.getElementById('modal-char-select')?.classList.add('hidden');
                    document.getElementById('modal-custom-setup')?.classList.add('hidden');

                    if(data.log) {
                        document.getElementById('log-content').innerHTML = data.log;
                        const modalContent = document.getElementById('log-content-modal');
                        if(modalContent) modalContent.innerHTML = data.log;
                    }
                    showToast("Partida Carregada!", "fa-folder-open", "text-blue-400");
                    renderMap(true);
                    mostrarPaineisJogo();
                    updateUI();
                } else if(data.historyStack && data.historyStack.length > 0) {
                    historyStack = data.historyStack;
                    
                    // Se foi um reload na tela inicial, gameState.players estará vazio.
                    // Precisamos reinjetar a estrutura básica antes de desfazerAcao preenchê-la.
                    const topSnap = historyStack[historyStack.length - 1];
                    if (gameState.players.length === 0) {
                        topSnap.playersSnap.forEach(ps => {
                            const pData = PERSONAGENS.find(c => c.id === ps.id);
                            gameState.players.push({
                                char: pData, q: 0, r: 0, acoesMax: 2, _acoes: 2, 
                                passivaUsada: false, habilidadeUsada: false, lastSoloFogTurn: -2, 
                                status: { ferido: false, exausto: false }, 
                                inv: { semente: 0, fruto: 0, esperanca: 0, luz: 0, chave: 0, sacrificio: 0 },
                                pocket: { semente: 0, fruto: 0, esperanca: 0, luz: 0, chave: 0, sacrificio: 0 }, hasPocket: false,
                                deck: [], hand: []
                            });
                        });
                        gerarMapa(); // Garante que mapData tem todos os blocos instanciados
                    }

                    historyStack.push(topSnap); // clona topo
                    
                    desfazerAcao(); // Restaura usando a função nativa do jogo
                    
                    // Esconde as telas de setup iniciais caso tenha carregado da tela de início
                    document.getElementById('modal-char-select')?.classList.add('hidden');
                    document.getElementById('modal-custom-setup')?.classList.add('hidden');

                    if(data.log) {
                        document.getElementById('log-content').innerHTML = data.log;
                        const modalContent = document.getElementById('log-content-modal');
                        if(modalContent) modalContent.innerHTML = data.log;
                    }
                    mostrarPaineisJogo();
                    showToast("Partida Carregada!", "fa-folder-open", "text-blue-400");
                }
            } catch(e) {
                console.error(e);
                showToast("Erro ao carregar", "fa-bomb", "text-red-500");
            }
        }

        /* ======================================================================
           [3.5] MECÂNICA DE STASH E POCKET
        ====================================================================== */
        function fecharModalStash() { document.getElementById('modal-stash').classList.add('hidden'); }
        function abrirModalStash(force = false) {
            if (!force && typeof stashHasMoved !== 'undefined' && stashHasMoved) return;
            const p = getActivePlayer();
            document.getElementById('modal-stash').classList.remove('hidden');
            if (!p.hasPocket) {
                document.getElementById('tab-btn-pocket').classList.add('opacity-50', 'cursor-not-allowed');
                document.getElementById('tab-btn-pocket').onclick = () => showToast("Bolso Dimensional Bloqueado.", "fa-lock", "text-slate-400");
                switchStashTab('team');
            } else {
                document.getElementById('tab-btn-pocket').classList.remove('opacity-50', 'cursor-not-allowed');
                document.getElementById('tab-btn-pocket').onclick = () => switchStashTab('pocket');
            }
            renderStashUI();
        }
        function switchStashTab(tab) {
            document.getElementById('stash-tab-team').classList.add('hidden');
            document.getElementById('stash-tab-pocket').classList.add('hidden');
            document.getElementById('tab-btn-teamstash').classList.remove('bg-amber-800/60', 'shadow-inner');
            document.getElementById('tab-btn-pocket').classList.remove('bg-slate-800/60', 'shadow-inner');
            
            if(tab === 'team') {
                document.getElementById('stash-tab-team').classList.remove('hidden');
                document.getElementById('tab-btn-teamstash').classList.add('bg-amber-800/60', 'shadow-inner');
            } else {
                document.getElementById('stash-tab-pocket').classList.remove('hidden');
                document.getElementById('tab-btn-pocket').classList.add('bg-slate-800/60', 'shadow-inner');
            }
            renderStashUI();
        }
        
        function renderStashUI() {
            const p = getActivePlayer();
            const resources = ['semente', 'fruto', 'esperanca', 'luz', 'chave', 'sacrificio'];
            const icons = { semente: 'token_seed_transparent.png', fruto: 'token-fruit.png', esperanca: 'token-hope.png', luz: 'token-light.png', chave: 'token-key.png', sacrificio: 'token-sacrif.png' };
            const names = { semente: 'Semente', fruto: 'Fruto', esperanca: 'Esperança', luz: 'Luz', chave: 'Chave', sacrificio: 'Sacrifício' };

            // Render Team Stash
            let teamInvHtml = ''; let teamStashHtml = '';
            resources.forEach(r => {
                const invCount = p.inv[r];
                const stashCount = gameState.teamStash[r];
                
                teamInvHtml += `
                <div class="flex flex-col items-center bg-amber-900/40 p-2 rounded cursor-pointer hover:bg-amber-800 transition ${invCount > 0 ? '' : 'opacity-50'}" onclick="guardarNoTeamStash('${r}')">
                    <img src="assets/${icons[r]}" class="w-7 h-7 mb-1">
                    <span class="font-black text-amber-200 text-xs">${invCount}</span>
                </div>`;

                teamStashHtml += `
                <div class="flex flex-col items-center bg-amber-700/30 p-2 rounded cursor-pointer hover:bg-amber-600/50 transition border border-amber-600/50 ${stashCount > 0 ? '' : 'opacity-50'}" onclick="sacarDoTeamStash('${r}')">
                    <img src="assets/${icons[r]}" class="w-7 h-7 mb-1 drop-shadow-[0_0_5px_#d97706]">
                    <span class="font-black text-amber-300 text-xs">${stashCount}</span>
                </div>`;
            });
            document.getElementById('team-inv-grid').innerHTML = teamInvHtml;
            document.getElementById('team-stash-grid').innerHTML = teamStashHtml;

            let teamItemsHtml = '';
            if(gameState.teamStash.items.length === 0) {
                teamItemsHtml = '<span class="text-[10px] text-cyan-600/50 italic">Nenhum item guardado.</span>';
            } else {
                gameState.teamStash.items.forEach((item, idx) => {
                    teamItemsHtml += `
                    <div class="flex items-center justify-between bg-cyan-900/40 border border-cyan-700/50 rounded px-3 py-2 w-full max-w-sm">
                        <div class="text-left">
                            <span class="text-xs font-bold text-cyan-300 block">${item.nome}</span>
                            <span class="text-[9px] text-cyan-200/70 leading-tight block">${item.efeito}</span>
                        </div>
                        <button onclick="sacarItemDoStash(${idx})" class="ml-2 px-3 py-1 bg-cyan-700 hover:bg-cyan-600 text-white text-[10px] uppercase font-bold rounded shadow-md transition">Sacar</button>
                    </div>`;
                });
            }
            document.getElementById('team-items-grid').innerHTML = teamItemsHtml;

            // Render Pocket
            if(p.hasPocket) {
                let pInvHtml = ''; let pStashHtml = '';
                let totalNoBolso = resources.reduce((acc, r) => acc + p.pocket[r], 0);
                document.getElementById('pocket-status-desc').innerText = `O Bolso Dimensional blinda seus recursos de Interferências. (Espaço Ocupado: ${totalNoBolso} / 3)`;

                resources.forEach(r => {
                    const invCount = p.inv[r];
                    const pocketCount = p.pocket[r];
                    
                    pInvHtml += `
                    <div class="flex flex-col items-center bg-slate-900/50 p-2 rounded cursor-pointer hover:bg-slate-800 transition ${invCount > 0 && totalNoBolso < 3 ? '' : 'opacity-50'}" onclick="guardarNoPocket('${r}')">
                        <img src="assets/${icons[r]}" class="w-8 h-8 mb-1">
                        <span class="font-black text-white text-sm">${invCount}</span>
                    </div>`;

                    pStashHtml += `
                    <div class="flex flex-col items-center bg-fuchsia-900/30 p-2 rounded cursor-pointer hover:bg-fuchsia-800/50 transition border border-fuchsia-700/50 ${pocketCount > 0 ? '' : 'opacity-50'}" onclick="sacarDoPocket('${r}')">
                        <img src="assets/${icons[r]}" class="w-8 h-8 mb-1 drop-shadow-[0_0_5px_#d946ef]">
                        <span class="font-black text-fuchsia-300 text-sm">${pocketCount}</span>
                    </div>`;
                });
                document.getElementById('pocket-inv-grid').innerHTML = pInvHtml;
                document.getElementById('pocket-stash-grid').innerHTML = pStashHtml;
            }
        }

        function guardarNoTeamStash(res) {
            const p = getActivePlayer();
            if(p.inv[res] > 0) {
                salvarEstado();
                p.inv[res]--;
                gameState.teamStash[res]++;
                renderStashUI(); updateUI();
                showToast(`-1 ${res} (Doado)`, 'fa-hand-holding-heart', 'text-amber-400');
            }
        }

        function sacarDoTeamStash(res) {
            if(gameState.teamStash[res] > 0) {
                salvarEstado();
                gameState.teamStash[res]--;
                getActivePlayer().inv[res]++;
                renderStashUI(); updateUI();
                showToast(`+1 ${res} do Suprimento!`, 'fa-box-open', 'text-amber-400');
            }
        }

        function sacarItemDoStash(idx) {
            if(gameState.teamStash.items[idx]) {
                salvarEstado();
                const item = gameState.teamStash.items.splice(idx, 1)[0];
                getActivePlayer().hand.push(item);
                renderStashUI(); updateUI();
                showToast(`Item Resgatado: ${item.nome}`, 'fa-hand-sparkles', 'text-cyan-400');
            }
        }

        function guardarNoPocket(res) {
            const p = getActivePlayer();
            const totalNoBolso = Object.values(p.pocket).reduce((a, b) => a + b, 0);
            if(p.inv[res] > 0 && totalNoBolso < 3) {
                salvarEstado();
                p.inv[res]--;
                p.pocket[res]++;
                renderStashUI(); updateUI();
            } else if (totalNoBolso >= 3) {
                showToast("Bolso Cheio (Max 3)!", "fa-ban", "text-red-400");
            }
        }

        function sacarDoPocket(res) {
            const p = getActivePlayer();
            if(p.pocket[res] > 0) {
                salvarEstado();
                p.pocket[res]--;
                p.inv[res]++;
                renderStashUI(); updateUI();
            }
        }

        /* ======================================================================
           [4] SISTEMA DE DRAG AND DROP DO HUD
        ====================================================================== */

        const logWidget = document.getElementById('log-widget'); const logFab = document.getElementById('log-fab'); const logHeader = document.getElementById('log-body-header'); let isDraggingLog = false, logOffsetX, logOffsetY, logHasMoved = false, logStartX, logStartY;
        if(logFab) {
            logFab.addEventListener('mousedown', (e) => {
                isDraggingLog = true; logHasMoved = false; logStartX = e.clientX; logStartY = e.clientY;
                const rect = logWidget.getBoundingClientRect(); logOffsetX = e.clientX - rect.left; logOffsetY = e.clientY - rect.top;
                logWidget.style.transition = 'none';
            });
        }
        if(logHeader) {
            logHeader.addEventListener('mousedown', (e) => {
                isDraggingLog = true; logHasMoved = false; logStartX = e.clientX; logStartY = e.clientY;
                const rect = logWidget.getBoundingClientRect(); logOffsetX = e.clientX - rect.left; logOffsetY = e.clientY - rect.top;
                logWidget.style.transition = 'none';
            });
        }

        let isDraggingHUD = false, hudOffsetX, hudOffsetY, hudHasMoved = false, hudStartX, hudStartY;
        const hudCont = document.getElementById('coop-hud-container');
        if(hudCont) {
            hudCont.addEventListener('mousedown', (e) => {
                if(e.target.closest('button')) return; 
                isDraggingHUD = true; hudHasMoved = false; hudStartX = e.clientX; hudStartY = e.clientY;
                const rect = hudCont.getBoundingClientRect(); hudOffsetX = e.clientX - rect.left; hudOffsetY = e.clientY - rect.top;
                hudCont.style.transition = 'none';
            });
        }

        let isDraggingStash = false, stashOffsetX, stashOffsetY, stashHasMoved = false, stashStartX, stashStartY;
        const stashWidget = document.getElementById('stash-hud-container'); const stashFab = document.getElementById('global-stash-fab');
        if(stashFab) {
            stashFab.addEventListener('mousedown', (e) => {
                isDraggingStash = true; stashHasMoved = false; stashStartX = e.clientX; stashStartY = e.clientY;
                const rect = stashWidget.getBoundingClientRect(); stashOffsetX = e.clientX - rect.left; stashOffsetY = e.clientY - rect.top;
                stashWidget.style.transition = 'none';
            });
        }

        let isDraggingProgress = false, progOffsetX, progOffsetY, progHasMoved = false, progStartX, progStartY;
        const progWidget = document.getElementById('global-progress-hud'); const progFab = document.getElementById('global-progress-fab');
        if(progFab) {
            progFab.addEventListener('mousedown', (e) => {
                isDraggingProgress = true; progHasMoved = false; progStartX = e.clientX; progStartY = e.clientY;
                const rect = progWidget.getBoundingClientRect(); progOffsetX = e.clientX - rect.left; progOffsetY = e.clientY - rect.top;
                progWidget.style.transition = 'none';
            });
        }

        document.addEventListener('mousemove', (e) => { 
            if (isDraggingLog) {
                if(Math.abs(e.clientX - logStartX) > 8 || Math.abs(e.clientY - logStartY) > 8) logHasMoved = true;
                if(logHasMoved) {
                    logWidget.style.left = `${e.clientX - logOffsetX}px`; 
                    logWidget.style.top = `${e.clientY - logOffsetY}px`; 
                    logWidget.style.right = 'auto'; 
                    logWidget.style.bottom = 'auto'; 
                }
            }
            if (isDraggingHUD) {
                if(Math.abs(e.clientX - hudStartX) > 8 || Math.abs(e.clientY - hudStartY) > 8) hudHasMoved = true;
                if(hudHasMoved) {
                    hudCont.style.left = `${e.clientX - hudOffsetX}px`; 
                    hudCont.style.top = `${e.clientY - hudOffsetY}px`; 
                }
            }
            if (isDraggingStash) {
                if(Math.abs(e.clientX - stashStartX) > 8 || Math.abs(e.clientY - stashStartY) > 8) stashHasMoved = true;
                if(stashHasMoved) {
                    stashWidget.style.left = `${e.clientX - stashOffsetX}px`; 
                    stashWidget.style.top = `${e.clientY - stashOffsetY}px`; 
                    stashWidget.style.right = 'auto'; 
                }
            }
            if (isDraggingProgress) {
                if(Math.abs(e.clientX - progStartX) > 8 || Math.abs(e.clientY - progStartY) > 8) progHasMoved = true;
                if(progHasMoved) {
                    progWidget.style.left = `${e.clientX - progOffsetX}px`;
                    progWidget.style.top = `${e.clientY - progOffsetY}px`;
                    progWidget.style.right = 'auto';
                }
            }
        });
        document.addEventListener('mouseup', () => { 
            isDraggingLog = false; isDraggingHUD = false; isDraggingStash = false; isDraggingProgress = false; 
            if(logWidget) logWidget.style.transition = '';
            if(hudCont) hudCont.style.transition = '';
            if(stashWidget) stashWidget.style.transition = '';
            if(progWidget) progWidget.style.transition = '';
        });

        function toggleLogPanel(force = false) { 
            if (!force && logHasMoved) return;
            const panel = document.getElementById('log-widget');
            panel.classList.toggle('collapsed');
            if(!panel.classList.contains('collapsed')) {
                const c = document.getElementById('log-body-content');
                if(c) c.scrollTop = c.scrollHeight;
            }
        }

        function toggleGlobalProgress(force = false) {
            if (!force && typeof progHasMoved !== 'undefined' && progHasMoved) return;
            const panel = document.getElementById('global-progress-panel');
            if (panel.classList.contains('opacity-0')) {
                panel.classList.remove('opacity-0', 'pointer-events-none', 'invisible', 'translate-x-8', 'scale-95');
                panel.classList.add('opacity-100', 'pointer-events-auto', 'visible', 'translate-x-0', 'scale-100');
            } else {
                panel.classList.remove('opacity-100', 'pointer-events-auto', 'visible', 'translate-x-0', 'scale-100');
                panel.classList.add('opacity-0', 'pointer-events-none', 'invisible', 'translate-x-8', 'scale-95');
            }
        }

        function formatLogText(text) {
            return text
                .replace(/\b(\d*\s*Luz)\b/gi, '<span class="text-yellow-400 font-bold">$1</span>')
                .replace(/\b(\d*\s*Chave(s)?)\b/gi, '<span class="text-amber-400 font-bold">$1</span>')
                .replace(/\b(\d*\s*Semente(s)?)\b/gi, '<span class="text-green-400 font-bold">$1</span>')
                .replace(/\b(\d*\s*Fruto(s)?)\b/gi, '<span class="text-orange-400 font-bold">$1</span>')
                .replace(/\b(\d*\s*Esperança)\b/gi, '<span class="text-cyan-400 font-bold">$1</span>')
                .replace(/\b(\d*\s*Sacrifício(s)?)\b/gi, '<span class="text-red-500 font-bold">$1</span>')
                .replace(/\b(\d*\s*Ação|Ações)\b/gi, '<span class="text-sky-300 font-bold">$1</span>')
                .replace(/\b(Revelar|Revelou)\b/gi, '<span class="text-emerald-300 font-bold">$1</span>')
                .replace(/\b(Mover|Moveu)\b/gi, '<span class="text-blue-300 font-bold">$1</span>')
                .replace(/\b(Selar|Selou)\b/gi, '<span class="text-indigo-400 font-bold">$1</span>');
        }

        function logCr(msg, p = null) {
            const body = document.getElementById('log-body-content'); let color = p ? (p.char.tColor || 'text-sky-300') : 'text-slate-300';
            body.innerHTML += `<div class="log-entry action"><i class="fas fa-angle-right mr-1 opacity-50"></i> <span class="${color}">${formatLogText(msg)}</span></div>`; body.scrollTop = body.scrollHeight;
        }
        function logSistema(msg, colorClass = 'text-fuchsia-400') {
            const body = document.getElementById('log-body-content');
            body.innerHTML += `<div class="log-entry system ${colorClass}"><i class="fas fa-info-circle mr-1"></i> [SISTEMA] ${formatLogText(msg)}</div>`; body.scrollTop = body.scrollHeight;
        }
        function logMecanica(msg) {
            const body = document.getElementById('log-body-content');
            body.innerHTML += `<div class="log-entry mechanic"><i class="fas fa-cog mr-1"></i> ${formatLogText(msg)}</div>`; body.scrollTop = body.scrollHeight;
        }

        function switchTab(tabId, titleText) { switchDockTab(null, tabId, titleText || tabId); }
        function showToast(msg, icon, colorClass) { 
            const container = document.getElementById('toast-container');
            if(!container) return;
            const t = document.createElement('div'); 
            t.className = `toast-msg !relative bg-slate-900 border-2 border-slate-700 px-6 py-3 rounded-full font-black text-sm flex items-center gap-3 shadow-[0_10px_30px_rgba(0,0,0,0.9)] ${colorClass}`; 
            const isFA = icon.startsWith('fa-');
            const iconHtml = isFA ? `<i class="fas ${icon} text-xl"></i>` : `<span class="text-xl drop-shadow-md">${icon}</span>`;
            t.innerHTML = `${iconHtml} <span>${msg}</span>`; 
            container.appendChild(t); 
            setTimeout(() => t.remove(), 4000); 
        }
        function gastarRecurso(player, tipo, qtd) {
            gameState.supressFloatingLoss = true;
            let leftToPay = qtd;
            if(player.inv[tipo] >= leftToPay) {
                player.inv[tipo] -= leftToPay;
            } else {
                leftToPay -= player.inv[tipo];
                player.inv[tipo] = 0;
                if(player.hasPocket && player.pocket[tipo] >= leftToPay) {
                    player.pocket[tipo] -= leftToPay;
                }
            }
            gameState.supressFloatingLoss = false;
            const icons = {
                semente: { icon: 'fa-leaf', color: 'text-green-400 border-green-400/50' },
                fruto: { icon: '🍇', color: 'text-orange-400 border-orange-400/50' },
                esperanca: { icon: '🌟', color: 'text-cyan-400 border-cyan-400/50' },
                luz: { icon: '🔆', color: 'text-amber-200 border-amber-200/50' },
                chave: { icon: 'fa-key', color: 'text-yellow-400 border-yellow-400/50' },
                sacrificio: { icon: '❤️🔥', color: 'text-purple-400 border-purple-400/50' }
            };
            const names = {semente:'Semente', fruto:'Fruto', esperanca:'Esperança', chave:'Chave', luz:'Luz', sacrificio:'Sacrifício'};
            showToast(`-${qtd} ${names[tipo]}`, icons[tipo].icon, icons[tipo].color);
        }
        const regrasPaginas = [
            `
            <div class="space-y-4">
                <h3 class="text-sky-400 font-bold uppercase tracking-widest text-sm mb-2 border-b border-zinc-800 pb-2"><i class="fas fa-bullseye mr-2"></i> 1. Objetivo e Fim de Jogo</h3>
                <div class="bg-zinc-950/50 p-4 rounded-lg border border-sky-900/30">
                    <h4 class="text-white font-bold text-xs uppercase tracking-widest mb-1"><i class="fas fa-trophy text-yellow-400 mr-1"></i> Vitória (Selar o Nexo)</h4>
                    <p class="text-zinc-400 text-sm leading-relaxed mb-3">O objetivo principal do grupo é encontrar e selar 4 Nexos espalhados pelos mundos. Para selar um Nexo revelado, 2 jogadores precisam estar nele e gastar seus turnos sacrificando os recursos exigidos no card.</p>
                </div>
                <div class="bg-zinc-950/50 p-4 rounded-lg border border-red-900/30">
                    <h4 class="text-white font-bold text-xs uppercase tracking-widest mb-1"><i class="fas fa-skull text-red-500 mr-1"></i> Derrota (Trilha do Esquecimento)</h4>
                    <p class="text-zinc-400 text-sm leading-relaxed">A escuridão avança lentamente. Se o marcador da Trilha do Esquecimento (causado por falhas ou dissonâncias) chegar ao nível 10, o jogo acaba em derrota para todos os heróis.</p>
                </div>
            </div>
            `,
            `
            <div class="space-y-4">
                <h3 class="text-sky-400 font-bold uppercase tracking-widest text-sm mb-2 border-b border-zinc-800 pb-2"><i class="fas fa-hourglass-half mr-2"></i> 2. Estrutura da Rodada</h3>
                <div class="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50">
                    <p class="text-zinc-400 text-sm leading-relaxed mb-3">O jogo progride através dos turnos individuais dos heróis:</p>
                    <ul class="list-disc pl-5 space-y-3 text-sm text-zinc-300">
                        <li><strong class="text-sky-400">O Turno do Herói:</strong> O jogador da vez possui <strong>2 Ações</strong> para gastar no mapa (Mover, Plantar, Trocar ou Revelar). Habilidades Ativas da sua mão também podem ser usadas pagando o custo descrito.</li>
                        <li><strong class="text-amber-400">Eventos de Exploração:</strong> Ameaças <strong>não</strong> acontecem passivamente! O perigo surge da exploração. Sempre que um herói <strong>Revelar um novo bloco</strong>, o grupo deve sortear imediatamente uma carta do Deck de Ciclo (Harmonia ou Dissonância).</li>
                        <li><strong class="text-green-400">Fim do Turno:</strong> Quando o jogador esgota suas ações, passa a vez. Ao fim de uma rodada completa de todos os jogadores, os heróis se restauram ligeiramente.</li>
                    </ul>
                </div>
            </div>
            `,
            `
            <div class="space-y-4">
                <h3 class="text-sky-400 font-bold uppercase tracking-widest text-sm mb-2 border-b border-zinc-800 pb-2"><i class="fas fa-bolt mr-2"></i> 3. Ações Básicas</h3>
                <div class="grid grid-cols-2 gap-3">
                    <div class="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                        <h4 class="text-white font-bold text-[10px] uppercase tracking-widest mb-1"><i class="fas fa-shoe-prints text-sky-400 mr-1"></i> Mover (Custo: 1A)</h4>
                        <p class="text-zinc-400 text-[11px] leading-relaxed">Move o personagem para um bloco adjacente. Pular de uma Trilha para a Trilha de outro mundo (saltar o vazio) exige descartar 1 Chave extra.</p>
                    </div>
                    <div class="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                        <h4 class="text-white font-bold text-[10px] uppercase tracking-widest mb-1"><i class="fas fa-seedling text-green-400 mr-1"></i> Plantar (Custo: 1A + 1Sem)</h4>
                        <p class="text-zinc-400 text-[11px] leading-relaxed">Gera 1 Fruto e 1 Esperança no chão do bloco para aliados coletarem.</p>
                    </div>
                    <div class="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                        <h4 class="text-white font-bold text-[10px] uppercase tracking-widest mb-1"><i class="fas fa-handshake text-purple-400 mr-1"></i> Trocar (Custo: 1A)</h4>
                        <p class="text-zinc-400 text-[11px] leading-relaxed">Permite trocar livremente seus recursos com outro jogador na mesma região.</p>
                    </div>
                    <div class="bg-zinc-950/50 p-3 rounded-lg border border-amber-900/40">
                        <h4 class="text-amber-300 font-bold text-[10px] uppercase tracking-widest mb-1"><i class="fas fa-eye mr-1"></i> Revelar (Custo: 1A + 1Luz)</h4>
                        <p class="text-zinc-400 text-[11px] leading-relaxed">Vira um bloco oculto adjacente, e <strong>obriga a compra de uma carta do Deck de Ciclo (Evento).</strong></p>
                    </div>
                </div>
            </div>
            `,
            `
            <div class="space-y-4">
                <h3 class="text-sky-400 font-bold uppercase tracking-widest text-sm mb-2 border-b border-zinc-800 pb-2"><i class="fas fa-book-dead mr-2"></i> 4. Estados e Punições</h3>
                <div class="space-y-3">
                    <div class="bg-red-950/30 p-3 rounded-lg border border-red-900/30 flex gap-3 items-center">
                        <div class="w-10 h-10 rounded-full bg-red-900 flex items-center justify-center flex-shrink-0"><i class="fas fa-tint text-red-400"></i></div>
                        <div><h4 class="text-red-400 font-bold text-xs uppercase tracking-widest">Ferido</h4><p class="text-zinc-400 text-[11px] leading-relaxed">O personagem não pode passar de 1 Ação de limite máximo por turno enquanto não for curado por um aliado ou evento.</p></div>
                    </div>
                    <div class="bg-orange-950/30 p-3 rounded-lg border border-orange-900/30 flex gap-3 items-center">
                        <div class="w-10 h-10 rounded-full bg-orange-900 flex items-center justify-center flex-shrink-0"><i class="fas fa-battery-empty text-orange-400"></i></div>
                        <div><h4 class="text-orange-400 font-bold text-xs uppercase tracking-widest">Exausto</h4><p class="text-zinc-400 text-[11px] leading-relaxed">Bloqueia completamente o uso de Cartas de Habilidades Ativas. Além disso, o tamanho da mochila cai para apenas 2 recursos.</p></div>
                    </div>
                    <div class="bg-purple-950/30 p-3 rounded-lg border border-purple-900/30 flex gap-3 items-center">
                        <div class="w-10 h-10 rounded-full bg-purple-900 flex items-center justify-center flex-shrink-0"><i class="fas fa-cloud text-purple-400"></i></div>
                        <div><h4 class="text-purple-400 font-bold text-xs uppercase tracking-widest">Névoa</h4><p class="text-zinc-400 text-[11px] leading-relaxed">Tokens no mapa. Blocos com Névoa não permitem que você realize ações normais, exceto mover-se para fora ou atacar a Névoa.</p></div>
                    </div>
                </div>
            </div>
            `,
            `
            <div class="space-y-4">
                <h3 class="text-sky-400 font-bold uppercase tracking-widest text-sm mb-2 border-b border-zinc-800 pb-2"><i class="fas fa-exclamation-triangle mr-2"></i> 5. O Deck de Ciclo (Eventos)</h3>
                <div class="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50">
                    <p class="text-zinc-400 text-sm leading-relaxed mb-3">Sempre que um herói <strong>Revelar um bloco</strong>, o mistério do novo local gera um encontro. Sorteie uma carta que pode ser:</p>
                    <ul class="list-disc pl-5 space-y-2 text-sm text-zinc-300">
                        <li><strong class="text-green-400">Harmonia:</strong> Um evento positivo. Aliados podem encontrar resquícios de esperança, luz ou oportunidades táticas na região recém-descoberta.</li>
                        <li><strong class="text-orange-400">Dissonância:</strong> O local esconde perigos. O jogador enfrentará um dilema e deverá escolher entre sofrer uma punição mecânica ou gastar recursos valiosos para contorná-la.</li>
                        <li><strong class="text-red-500">Interferência:</strong> Um pico de corrupção global muito poderoso. Se o grupo não se prevenir, consequências desastrosas afetarão todos os mundos.</li>
                    </ul>
                </div>
            </div>
            `
        ];

        let regraAtual = 0;

        window.abrirAjuda = function() { 
            regraAtual = 0; 
            renderizarPaginaRegra(); 
            document.getElementById('modal-help').classList.remove('hidden'); 
        };

        window.fecharAjuda = function() { 
            document.getElementById('modal-help').classList.add('hidden'); 
        };

        window.mudarPaginaRegra = function(delta) {
            regraAtual += delta;
            if (regraAtual < 0) regraAtual = 0;
            if (regraAtual >= regrasPaginas.length) regraAtual = regrasPaginas.length - 1;
            renderizarPaginaRegra();
        };

        function renderizarPaginaRegra() {
            const content = document.getElementById('rule-page-content');
            const indicator = document.getElementById('rule-page-indicator');
            const btnPrev = document.getElementById('btn-rule-prev');
            const btnNext = document.getElementById('btn-rule-next');
            
            content.style.opacity = 0;
            setTimeout(() => {
                content.innerHTML = regrasPaginas[regraAtual];
                indicator.innerText = `Página ${regraAtual + 1} / ${regrasPaginas.length}`;
                
                btnPrev.disabled = (regraAtual === 0);
                btnNext.disabled = (regraAtual === regrasPaginas.length - 1);
                
                content.style.opacity = 1;
            }, 150);
        }
        
        function showHUDFloatingText(text, color) {
            if(gameState.suppressFloats) return;
            const ft = document.createElement('div');
            ft.className = `fixed z-[9999] pointer-events-none font-black text-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,1)] ${color}`;
            ft.innerText = text;
            const jX = (Math.random() - 0.5) * 60;
            ft.style.left = `calc(50% + ${jX}px)`; 
            ft.style.top = `90px`; 
            ft.style.transform = `translateX(-50%)`;
            ft.style.animation = `floatUpAndFade 2s ease-out forwards`;
            document.body.appendChild(ft);
            setTimeout(() => ft.remove(), 2000);
        }

        const HEX_SIZE = 70; const HEX_DIRS = [{q:0,r:-1},{q:1,r:-1},{q:1,r:0},{q:0,r:1},{q:-1,r:1},{q:-1,r:0}];
        const TERRAIN = { ENCRUZILHADA: { class: 'hex-encruzilhada', name: 'Encruzilhada' }, NEXO: { class: 'hex-nexo', name: 'Nexo' }, TRILHA: { class: 'hex-trilha', name: 'Trilha' }, REGIAO: { class: 'hex-regiao', name: 'Região' } };
        const mapData = new Map();

        // CONSTRUÇÃO RIGOROSA DO MAPA CONFORME O MANUAL (7 Mundos)
        function buildMap() {
            const regHex = (q, r, t, tok = null, world = null, regionName = null, isCenter = false) => { 
                const isHidden = t === 'NEXO' || !!tok; 
                mapData.set(`${q},${r}`, { 
                    q, r, type: TERRAIN[t], isHidden: isHidden, 
                    tokenState: tok ? 'FACE_DOWN' : 'NONE', tokenValue: tok, 
                    nevoa: 0, biome: world ? world.biome : 'encruzilhada', 
                    resourceTokens: [],
                    worldName: world ? world.name : 'O Centro de Tudo',
                    regionName: regionName || TERRAIN[t].name,
                    isCenter: isCenter
                }); 
            };
            
            regHex(0, 0, 'ENCRUZILHADA');
            
            const pool = ['HARMONIA', 'DISSONANCIA', 'HARMONIA'];
            const bMundo = (cq, cr, wData) => {
                regHex(cq, cr, 'NEXO', null, wData, wData.c, true);
                regHex(cq+HEX_DIRS[0].q, cr+HEX_DIRS[0].r, 'REGIAO', pool[0], wData, wData.p[0]); // Norte
                regHex(cq+HEX_DIRS[1].q, cr+HEX_DIRS[1].r, 'TRILHA', null, wData, 'Trilha Periférica'); // Nordeste
                regHex(cq+HEX_DIRS[2].q, cr+HEX_DIRS[2].r, 'REGIAO', pool[1], wData, wData.p[1]); // Sudeste
                regHex(cq+HEX_DIRS[3].q, cr+HEX_DIRS[3].r, 'TRILHA', null, wData, 'Trilha Periférica'); // Sul
                regHex(cq+HEX_DIRS[4].q, cr+HEX_DIRS[4].r, 'REGIAO', pool[2], wData, wData.p[2]); // Sudoeste
                regHex(cq+HEX_DIRS[5].q, cr+HEX_DIRS[5].r, 'TRILHA', null, wData, 'Trilha Periférica'); // Noroeste
            };
            
            const mundos = [
                { name: 'Pomar do Esquecimento', biome: 'floresta', c: 'A Macieira Matriarca', p: ['O Viveiro de Mudas', 'A Cabana do Pomicultor', 'O Riacho Contaminado'] },
                { name: 'Torres do Isolamento', biome: 'biblioteca', c: 'O Grande Observatório', p: ['A Ponte Quebrada', 'O Scriptorium Vazio', 'O Pátio dos Ventos'] },
                { name: 'Lagos do Reflexo', biome: 'submersa', c: 'A Ilha do Oráculo', p: ['A Margem dos Ecos', 'O Bosque Petrificado', 'O Cais Afundado'] },
                { name: 'A Forja Silenciosa', biome: 'floresta', c: 'O Coração da Montanha', p: ['A Caverna dos Moldes', 'O Depósito de Carvão', 'A Correnteza do Resfriamento'] },
                { name: 'A Biblioteca Desvanecida', biome: 'biblioteca', c: 'O Átrio da Sabedoria', p: ['A Ala da Cartografia', 'O Salão das Vidas', 'O Arquivo Proibido'] },
                { name: 'O Mercado das Memórias Perdidas', biome: 'submersa', c: 'A Fonte da Praça', p: ['A Tenda do Artesão de Brinquedos', 'A Barraca do Especiarista', 'O Palanque do Arauto'] },
                { name: 'O Palco Silenciado', biome: 'floresta', c: 'O Proscênio da Última Canção', p: ['O Camarim dos Espelhos Quebrados', 'O Fosso da Orquestra Vazia', 'A Galeria dos Retratos'] }
            ];
            
            bMundo(0, -4, mundos[0]); 
            bMundo(4, 0, mundos[1]); 
            bMundo(-4, 4, mundos[2]);
            bMundo(-4, 0, mundos[3]);
            bMundo(0, 4, mundos[4]);
            bMundo(4, -4, mundos[5]);
            bMundo(8, -4, mundos[6]);

            renderMap(true); 
        }

        const boardCont = document.getElementById('board-container'); const gridEl = document.getElementById('hex-grid'); const pawnLayer = document.getElementById('pawn-layer');
        let isDraggingMap = false, mapStartX, mapStartY, hasMovedMap = false;
        
        boardCont.addEventListener('wheel', (e) => { 
            if(e.target.closest('#log-widget') || e.target.closest('.top-panel') || e.target.closest('.hud-panel') || e.target.closest('.hud-tabs')) return; 
            e.preventDefault(); 
            gameState.cam.scale = Math.min(Math.max(0.4, gameState.cam.scale + (e.deltaY * -0.001)), 2.5); 
            applyCam(); 
        }, { passive: false });
        boardCont.addEventListener('mousedown', (e) => { 
            if(e.target.closest('#log-widget') || e.target.closest('.top-panel') || e.target.closest('.hud-panel') || e.target.closest('.hud-tabs') || e.target.closest('.modal-bg')) return; 
            isDraggingMap = true; 
            hasMovedMap = false; 
            mapStartX = e.clientX - gameState.cam.x; 
            mapStartY = e.clientY - gameState.cam.y; 
        });
        boardCont.addEventListener('mousemove', (e) => { 
            if(isDraggingMap) {
                hasMovedMap = true; 
                gameState.cam.x = e.clientX - mapStartX; 
                gameState.cam.y = e.clientY - mapStartY; 
                applyCam(); 
            }
        });
        boardCont.addEventListener('mouseup', () => { isDraggingMap = false; }); 
        boardCont.addEventListener('mouseleave', () => { isDraggingMap = false; });
        boardCont.addEventListener('contextmenu', e => { if(e.target.closest('#board-container')) e.preventDefault(); });

        boardCont.addEventListener('touchstart', (e) => {
            if(e.touches.length === 1) {
                if(e.target.closest('#log-widget') || e.target.closest('.top-panel') || e.target.closest('.hud-panel') || e.target.closest('.hud-tabs') || e.target.closest('.modal-bg') || e.target.closest('#player-dock') || e.target.closest('#fan-container')) return; 
                isDraggingMap = true; 
                hasMovedMap = false; 
                mapStartX = e.touches[0].clientX - gameState.cam.x; 
                mapStartY = e.touches[0].clientY - gameState.cam.y; 
            }
        }, { passive: true });
        boardCont.addEventListener('touchmove', (e) => {
            if(isDraggingMap && e.touches.length === 1) {
                hasMovedMap = true; 
                gameState.cam.x = e.touches[0].clientX - mapStartX; 
                gameState.cam.y = e.touches[0].clientY - mapStartY; 
                applyCam(); 
            }
        }, { passive: true });
        boardCont.addEventListener('touchend', () => { isDraggingMap = false; });
        boardCont.addEventListener('touchcancel', () => { isDraggingMap = false; });
        
        function applyCam() { 
            const mw = document.getElementById('map-wrapper');
            if(mw) mw.style.transform = `translate(${gameState.cam.x}px, ${gameState.cam.y}px) scale(${gameState.cam.scale})`;
        }
        window.resetCam = function() { gameState.cam.x = 0; gameState.cam.y = 0; gameState.cam.scale = 1; applyCam(); };

        function calcPx(q, r) { return { px: HEX_SIZE * 3/2 * q, py: HEX_SIZE * Math.sqrt(3) * (r + q/2) }; }


        window.onHexClickIntermediary = function(key) {
            if(!hasMovedMap) {
                const hex = mapData.get(key);
                if(hex) onHexClick(hex);
            }
        };

        function renderMap(fullBuild = false) {
            if (fullBuild) {
                gridEl.innerHTML = '';
                mapData.forEach((hex, key) => {
                    const { px, py } = calcPx(hex.q, hex.r);
                    const div = document.createElement('div');
                    div.id = `hex-${key}`; div.className = `hex`;
                    div.setAttribute('data-biome', hex.biome);
                    if(hex.isHidden) div.setAttribute('data-hidden', 'true');
                    div.style.left = `calc(50% + ${px}px)`; div.style.top = `calc(50% + ${py}px)`;
                    gridEl.appendChild(div);
                });
            }

            mapData.forEach((hex, key) => {
                const div = document.getElementById(`hex-${key}`);
                if(!div) return;
                
                let worldName = hex.worldName || '';

                const baseClass = hex.type.class;
                const hasBothTokens = (!hex.isHidden && hex.tokenState !== 'NONE' && hex.resourceTokens.length > 0);
                let html = `<div class="hex-3d-base ${hasBothTokens ? 'has-both-tokens' : ''}">`;
                
                // --- LÓGICA SEAMLESS MAP ---
                let bgStyle = '';
                if (worldName === 'Pomar do Esquecimento' || worldName === 'Torres do Isolamento' || worldName === 'Lagos do Reflexo' || worldName === 'A Forja Silenciosa' || worldName === 'A Biblioteca Desvanecida' || worldName === 'O Mercado das Memórias Perdidas' || worldName === 'O Palco Silenciado') {
                    // Encontra o Nexo para usar como centro (0,0) referencial da arte
                    const nexo = Array.from(mapData.values()).find(h => h.worldName === worldName && h.type.name.includes('Nexo'));
                    if (nexo) {
                        const nexoPx = calcPx(nexo.q, nexo.r);
                        const hexPx = calcPx(hex.q, hex.r);
                        const deltaX = hexPx.px - nexoPx.px;
                        const deltaY = hexPx.py - nexoPx.py;
                        
                        // left e top calculados na matriz 400x416 onde o Nexo (160x138) está no centro (200, 208)
                        const left = 200 + deltaX - 80;
                        const top = 208 + deltaY - 69.28;
                        
                        // Determina se o Nexo foi selado para escolher a imagem correta (estado puro ou corrompido)
                        const isSealed = nexo.estado === 'selado'; // No futuro podemos usar essa propriedade no jogo
                        let imgUrl = '';
                        if (worldName === 'Pomar do Esquecimento') {
                            imgUrl = isSealed ? 'assets/seamless/mundo1_sealed.png?v=7' : 'assets/seamless/mundo1_corrupted.png?v=7';
                        } else if (worldName === 'Torres do Isolamento') {
                            imgUrl = isSealed ? 'assets/seamless/mundo2_sealed.png?v=7' : 'assets/seamless/mundo2_corrupted.png?v=7';
                        } else if (worldName === 'Lagos do Reflexo') {
                            imgUrl = isSealed ? 'assets/seamless/mundo3_sealed.png?v=7' : 'assets/seamless/mundo3_corrupted.png?v=7';
                        } else if (worldName === 'A Forja Silenciosa') {
                            imgUrl = isSealed ? 'assets/seamless/mundo4_sealed.png?v=7' : 'assets/seamless/mundo4_corrupted.png?v=7';
                        } else if (worldName === 'A Biblioteca Desvanecida') {
                            imgUrl = isSealed ? 'assets/seamless/mundo5_sealed.png?v=7' : 'assets/seamless/mundo5_corrupted.png?v=7';
                        } else if (worldName === 'O Mercado das Memórias Perdidas') {
                            imgUrl = isSealed ? 'assets/seamless/mundo6_sealed.png?v=7' : 'assets/seamless/mundo6_corrupted.png?v=7';
                        } else if (worldName === 'O Palco Silenciado') {
                            imgUrl = isSealed ? 'assets/seamless/mundo7_sealed.png?v=7' : 'assets/seamless/mundo7_corrupted.png?v=7';
                        }
                        
                        bgStyle = `background-image: url('${imgUrl}'); background-size: 400px 416px; background-position: -${left}px -${top}px;`;
                    }
                }
                
                html += `<div class="hex-layer"></div>`;
                html += `<div id="hex-shape-${key}" class="hex-shape ${baseClass}" style="${bgStyle}" data-biome="${hex.biome}" data-world="${worldName}" data-region="${hex.regionName || ''}" onclick="onHexClickIntermediary('${key}')">`;
                
                let titleHtml = '';
                if (hex.regionName === 'Encruzilhada') {
                    titleHtml = `<span class="hex-title text-[8px] uppercase tracking-wide leading-tight text-center">${hex.regionName}</span>`;
                } else if (hex.type.name === 'Trilha') {
                    titleHtml = `<span class="hex-world-name text-[6px] text-sky-200 uppercase tracking-widest leading-none mb-0.5 text-center">${worldName}</span><span class="hex-title text-[8px] uppercase tracking-wide leading-tight text-center">Trilha</span>`;
                } else if (hex.type.name === 'Região') {
                    titleHtml = `<span class="hex-world-name text-[6px] text-sky-200 uppercase tracking-widest leading-none mb-0.5 text-center">${worldName}</span><span class="hex-region-name text-[7px] text-amber-200 font-bold leading-none mb-0.5 text-center px-1">${hex.regionName}</span><span class="hex-title text-[6px] uppercase tracking-wide leading-tight text-center text-slate-300">Região</span>`;
                } else if (hex.type.name === 'Nexo') {
                    titleHtml = `<span class="hex-world-name text-[6px] text-sky-200 uppercase tracking-widest leading-none mb-0.5 text-center">${worldName}</span><span class="hex-region-name text-[7px] text-fuchsia-300 font-bold leading-none mb-0.5 text-center px-1">${hex.regionName}</span><span class="hex-title text-[6px] uppercase tracking-wide leading-tight text-center text-slate-300">Nexo</span>`;
                } else {
                    titleHtml = `<span class="hex-world-name text-[6px] text-sky-200 uppercase tracking-widest leading-none mb-0.5 text-center">${worldName}</span><span class="hex-title text-[7px] leading-tight text-center">${hex.regionName}</span>`;
                }
                
                // Fecha a div hex-shape ANTES de adicionar o texto, para que o texto não sofra o clip-path (corte de máscara)
                html += `</div>`;
                html += `<div class="hex-info-bottom pb-1 flex flex-col items-center justify-end w-full">${titleHtml}</div>`;
                
                if (hex.isHidden) {
                    html += `
                    <div class="hex-fog-overlay absolute inset-0 pointer-events-none z-[25]" style="transition: opacity 1s ease-in-out; transform-style: flat;">
                        <div class="hex-layer hex-layer-hidden"></div>
                        <div class="hex-shape hex-hidden" style="pointer-events: none;">
                            <div class="hex-info-bottom pb-1"><span class="hex-title text-[9px]">Oculto</span></div>
                        </div>
                    </div>`;
                }
                html += `</div>`;
                

                if(hex.nevoa > 0) {
                    html += `<img src="assets/mark_fog.png" class="absolute w-20 h-20 object-contain drop-shadow-2xl pointer-events-none" style="transform: translateZ(15px) rotateZ(var(--cam-z)) rotateX(-55deg); z-index: 10;" alt="Névoa">`;
                    if(hex.nevoa >= 2) {
                        html += `<div class="absolute bg-red-600 text-white font-bold text-xs px-1.5 py-0.5 rounded-full" style="transform: translateZ(25px) translate(20px, -20px) rotateZ(var(--cam-z)) rotateX(-55deg); z-index: 11; box-shadow: 0 0 8px rgba(220,38,38,0.8);">x${hex.nevoa}</div>`;
                    }
                }
                
                if(!hex.isHidden && hex.resourceHidden) {
                    hex.resourceHidden = false;
                    const names = {semente:'Semente', fruto:'Fruto', esperanca:'Esperança', chave:'Chave', luz:'Luz', sacrificio:'Sacrifício'};
                    hex.resourceTokens.forEach(t => {
                        showToast(`Recurso Secreto Encontrado: ${names[t.tipo]}!`, "fa-gift", "text-purple-400");
                    });
                }

                if(!hex.isHidden && hex.tokenState !== 'NONE') {
                    let imgSrc = hex.tokenState === 'FACE_DOWN' ? 'assets/token-verso.png' : (hex.tokenValue === 'HARMONIA' ? 'assets/token-harmonia.png' : 'assets/token-dissonancia.png');
                    let flipClass = hex.justFlipped ? 'token-flip-animate' : '';
                    if(hex.tokenState === 'FACE_UP') { flipClass += ' token-revealed ' + (hex.tokenValue !== 'HARMONIA' ? 'dissonancia' : ''); }
                    if(hex.justFlipped) hex.justFlipped = false;
                    html += `<img src="${imgSrc}" class="board-token-img ${flipClass}" id="event-token-${hex.q}-${hex.r}">`;
                }
                if(!hex.isHidden && hex.resourceTokens.length > 0) {
                    const imgMap = {
                        semente: 'assets/token_seed_transparent.png', 
                        fruto: 'assets/token-fruit.png', 
                        esperanca: 'assets/token-hope.png', 
                        luz: 'assets/token-light.png', 
                        chave: 'assets/token-key.png', 
                        sacrificio: 'assets/token-sacrif.png'
                    };
                    let dropClass = hex.justPlanted ? 'token-drop-animate' : '';
                    if(hex.justPlanted) hex.justPlanted = false;
                    
                    const counts = {};
                    hex.resourceTokens.forEach(t => {
                        let tType = t.hidden ? 'hidden_resource' : t.tipo;
                        counts[tType] = (counts[tType]||0)+1;
                    });
                    
                    let tokenHtml = '';
                    for(let type in counts) {
                        if(type === 'hidden_resource') {
                            tokenHtml += `<div class="relative"><img src="assets/token_resource_verso.png" class="w-8 h-8 object-contain drop-shadow-lg token-resource-glow ${dropClass}" id="res-token-${hex.q}-${hex.r}">${counts[type]>1 ? `<div class="absolute -bottom-2 -right-2 bg-black/80 text-[8px] font-bold text-white rounded-full w-4 h-4 flex items-center justify-center border border-white/20">${counts[type]}</div>`:''}</div>`;
                        } else {
                            tokenHtml += `<div class="relative"><img src="${imgMap[type]}" class="w-8 h-8 object-contain drop-shadow-lg token-resource-glow ${dropClass}" id="res-token-${hex.q}-${hex.r}">${counts[type]>1 ? `<div class="absolute -bottom-2 -right-2 bg-black/80 text-[8px] font-bold text-white rounded-full w-4 h-4 flex items-center justify-center border border-white/20">${counts[type]}</div>`:''}</div>`;
                        }
                    }
                    html += `<div class="planted-token flex gap-1">${tokenHtml}</div>`;
                }
                div.innerHTML = html;
            });
            updatePawns(); applyHighlights();
        }

        function updatePawns() {
            gameState.players.forEach((p, idx) => {
                const hexAtual = mapData.get(`${p.q},${p.r}`);
                let pawnZ = 0;

                const { px, py } = calcPx(p.q, p.r);
                const isActive = idx === gameState.currentPlayerIndex;
                const sameHexPlayers = gameState.players.filter(op => op.q === p.q && op.r === p.r);
                let oX = 0, oY = 0;
                if(sameHexPlayers.length > 1) { 
                    const posInHex = sameHexPlayers.indexOf(p);
                    const ang = (2*Math.PI / sameHexPlayers.length) * posInHex; 
                    oX = Math.cos(ang) * 16; oY = Math.sin(ang) * 16;
                }

                let pdiv = document.getElementById(`pawn-${p.char.id}`);
                if (!pdiv) {
                    pdiv = document.createElement('div'); pdiv.id = `pawn-${p.char.id}`;
                    pdiv.innerHTML = `<div class="pawn-base"></div>${p.char.customSvg}`;
                    pawnLayer.appendChild(pdiv);
                }
                pdiv.className = `player-pawn ${isActive ? 'pawn-active' : ''}`;
                pdiv.style.left = `calc(50% + ${px + oX}px)`; pdiv.style.top = `calc(50% + ${py + oY}px)`; pdiv.style.setProperty('--pz', `${pawnZ}px`); 
            });
            applyCam();
        }

        // ==========================================
        // SISTEMA DE HIGHLIGHT E REGRAS ESTRITAS
        // ==========================================
        function isValidMove(p, hexAtual, hexAlvo) {
            const tAtual = hexAtual.type.name;
            const tAlvo = hexAlvo.type.name;

            if (tAlvo === 'Encruzilhada') return false;

            if (tAtual === 'Encruzilhada') {
                return tAlvo === 'Trilha';
            }

            const isAdj = HEX_DIRS.some(d => p.q+d.q === hexAlvo.q && p.r+d.r === hexAlvo.r);
            if (!isAdj) return false;

            if (tAtual.includes('Nexo')) return tAlvo === 'Região';

            if (tAtual === 'Região') return tAlvo === 'Trilha' || tAlvo.includes('Nexo');

            if (tAtual === 'Trilha') {
                if (tAlvo === 'Região') return true;
                if (tAlvo === 'Trilha' && hexAtual.biome !== hexAlvo.biome) return true; 
                return false;
            }
            return false;
        }

        function iniciarTurno() {
            if(gameState.gameEnded) return;
            gameState.transitandoTurno = false;
            gameState.modoAcao = null;
            gameState.skillPendente = null;
            const p = getActivePlayer();
            // Resto da lógica...
        }

        function isValidReveal(p, hexAtual, hexAlvo) {
            if (!hexAlvo.isHidden) return false;
            if (hexAtual.type.name === 'Encruzilhada') return true; 
            return HEX_DIRS.some(d => p.q+d.q === hexAlvo.q && p.r+d.r === hexAlvo.r); 
        }

        function applyHighlights() {
            document.querySelectorAll('.highlight-move, .highlight-reveal').forEach(el => el.remove());
            if (!gameState.modoAcao) return;
            const p = getActivePlayer(); const hexAtual = mapData.get(`${p.q},${p.r}`);
            
            mapData.forEach((hex, key) => {
                const hexDiv = document.getElementById(`hex-shape-${key}`);
                if(!hexDiv) return;

                if (gameState.modoAcao === 'MOVER') {
                    if (isValidMove(p, hexAtual, hex) && !hex.isHidden && hex.nevoa === 0) {
                        const h = document.createElement('div'); h.className = 'highlight-move'; hexDiv.appendChild(h);
                    }
                } else if (gameState.modoAcao === 'REVELAR') {
                    if (isValidReveal(p, hexAtual, hex)) {
                        const h = document.createElement('div'); h.className = 'highlight-reveal'; hexDiv.appendChild(h);
                    }
                }
            });
        }

        /* ======================================================================
           [4] INICIAR PARTIDA
        ====================================================================== */
        const selChars = new Set();
        function initCharSelect() {
            const grid = document.getElementById('char-grid');
            PERSONAGENS.forEach(p => {
                const div = document.createElement('div');
                div.className = `glass-panel p-5 rounded-xl cursor-pointer transition-all duration-300 border border-zinc-800/50 text-left relative overflow-hidden group hover:-translate-y-2 hover:shadow-[0_10px_20px_rgba(0,0,0,0.5)]`;
                div.innerHTML = `<div class="absolute right-4 top-4 w-12 h-16 opacity-20 transition-all duration-500 group-hover:opacity-60 relative group-hover:scale-110" style="filter: drop-shadow(0 0 10px ${p.themeColor}80)">${p.customSvg}</div><h3 class="font-cinzel font-light text-zinc-100 text-xl w-3/4 leading-tight mb-4 group-hover:text-white transition-colors" style="text-shadow: 0 0 10px ${p.themeColor}40">${p.name}</h3><p class="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] mb-1">Passiva: <span style="color: ${p.themeColor}">${p.passivaNome}</span></p><p class="text-[11px] text-zinc-400 italic leading-relaxed pr-6">${p.passivaDesc}</p>`;
                div.onclick = () => {
                    if(selChars.has(p.id)) { 
                        selChars.delete(p.id); 
                        div.style.borderColor = 'rgba(39, 39, 42, 0.5)'; // border-zinc-800/50
                        div.style.boxShadow = '';
                        div.style.background = '';
                    } 
                    else { 
                        if(selChars.size>=6) return; 
                        selChars.add(p.id); 
                        div.style.borderColor = p.themeColor;
                        div.style.boxShadow = `0 0 20px ${p.themeColor}40, inset 0 0 15px ${p.themeColor}20`;
                        div.style.background = `linear-gradient(135deg, rgba(15, 23, 42, 0.9), ${p.themeColor}30)`;
                    }
                    
                    const btnStart = document.getElementById('btn-start-game');
                    const btnCustom = document.getElementById('btn-custom-mode');
                    const count = document.getElementById('players-count');
                    count.innerText = selChars.size;
                    
                    if (typeof updateMatchModeUI === 'function') updateMatchModeUI();
                    
                    if(selChars.size > 0) {
                        btnStart.disabled = false;
                        btnStart.classList.remove('opacity-50', 'cursor-not-allowed', 'bg-zinc-100', 'text-zinc-950');
                        btnStart.classList.add('epic-glow', 'bg-sky-600');
                        if(btnCustom) {
                            btnCustom.disabled = false;
                            btnCustom.classList.remove('opacity-50', 'cursor-not-allowed');
                        }
                    } else {
                        btnStart.disabled = true;
                        btnStart.classList.add('opacity-50', 'cursor-not-allowed', 'bg-zinc-100', 'text-zinc-950');
                        btnStart.classList.remove('epic-glow', 'bg-sky-600');
                        if(btnCustom) {
                            btnCustom.disabled = true;
                            btnCustom.classList.add('opacity-50', 'cursor-not-allowed');
                        }
                    }
                };
                grid.appendChild(div);
            });
        }

        function mostrarPaineisJogo() {
            const dashboard = document.getElementById('global-dashboard');
            if(dashboard) dashboard.classList.remove('hidden');
            
            const floatingMenu = document.getElementById('floating-menu-btn');
            if(floatingMenu) floatingMenu.classList.remove('hidden');
            
            const dock = document.getElementById('player-dock');
            if(dock) dock.classList.remove('hidden');

            const logWidget = document.getElementById('log-widget');
            if(logWidget) {
                // Remove inline display none so the toggleLogPanel works
                logWidget.style.display = '';
                logWidget.classList.remove('hidden');
            }
        }

        function iniciarPartida() {
            if(selChars.size === 0) return;
            gameState.players = [];
            gameState.maxOblivion = gameState.matchMode === 'solo_balanceado' ? 14 : 10;
            gameState.oblivionTrack = 0;

            document.getElementById('modal-char-select').classList.add('hidden');
            PERSONAGENS.forEach(pData => {
                if(selChars.has(pData.id)) {
                    let d = gerarDeckPersonagem(pData.id);
                    if (gameState.matchMode === 'solo_balanceado') {
                        const imports = {
                            'nerion': ['Marcha Incansável', 'Mente Focada'],
                            'torven': ['Mapeamento Rápido', 'Crescimento Acelerado'],
                            'elion': ['Jardim Suspenso', 'Enraizamento'],
                            'tessara': ['Vanguarda Inabalável', 'Dissonância Contida'],
                            'orien': ['Tear da Realidade', 'Jardim Suspenso'],
                            'aurenya': ['Mártir', 'Melodia do Vigor']
                        };
                        const reqs = imports[pData.id] || [];
                        reqs.forEach(nome => {
                            for(let opData of PERSONAGENS) {
                                let opDeck = gerarDeckPersonagem(opData.id);
                                let found = opDeck.find(c => c.nome === nome);
                                if(found) { found.owner = opData.id; d.push(found); break; }
                            }
                        });
                        d = d.sort(()=>Math.random()-0.5);
                    } else if (gameState.matchMode === 'dupla') {
                        const pick = Math.random() > 0.5 ? 'Vínculo Compartilhado' : 'Análise de Frequência';
                        for(let opData of PERSONAGENS) {
                            let opDeck = gerarDeckPersonagem(opData.id);
                            let found = opDeck.find(c => c.nome === pick);
                            if(found) { found.owner = opData.id; d.push(found); break; }
                        }
                        d = d.sort(()=>Math.random()-0.5);
                    }

                    let startingHandSize = selChars.size <= 3 ? 3 : 2;
                    let hand = [];
                    for(let i=0; i<startingHandSize; i++) {
                        if(d.length > 0) hand.push(d.shift());
                    }

                    const pObj = { id: pData.id, char: pData, q: 0, r: 0, acoesMax: 2, _acoes: 2, passivaUsada: false, habilidadeUsada: false, lastSoloFogTurn: -2, status: { ferido: false, exausto: false }, inv: {}, pocket: { semente: 0, fruto: 0, esperanca: 0, luz: 0, chave: 0, sacrificio: 0 }, hasPocket: false, deck: d, hand: hand };
                    Object.defineProperty(pObj, 'acoes', {
                        get() { return this._acoes; },
                        set(val) {
                            const diff = val - this._acoes;
                            if(diff !== 0 && gameState.turn > 0 && !gameState.isUndoing) {
                                if(!(diff < 0 && gameState.supressFloatingLoss)) {
                                    showHUDFloatingText(`${diff > 0 ? '+' : ''}${diff} ${Math.abs(diff)>1?'Ações':'Ação'}`, diff > 0 ? 'text-sky-300' : 'text-red-400');
                                }
                            }
                            this._acoes = val;
                        }
                    });
                    let baseInv = { semente:2, fruto:2, esperanca:2, chave:2, luz:2, sacrificio:2 };
                    if (gameState.matchMode !== 'padrao') {
                        if (gameState.matchMode === 'solo_balanceado') baseInv = { semente:4, fruto:0, esperanca:3, chave:2, luz:3, sacrificio:1 };
                        else if (gameState.matchMode === 'dupla') baseInv = { semente:3, fruto:1, esperanca:2, chave:1, luz:2, sacrificio:0 };
                        else if (gameState.matchMode === 'trio') baseInv = { semente:2, fruto:1, esperanca:1, chave:1, luz:1, sacrificio:0 };
                        else if (gameState.matchMode === 'expedicao') baseInv = { semente:1, fruto:0, esperanca:0, chave:0, luz:1, sacrificio:0 };
                        else if (gameState.matchMode === 'legiao') baseInv = { semente:0, fruto:0, esperanca:0, chave:0, luz:0, sacrificio:0 };
                    }
                    pObj.inv = new Proxy(baseInv, {
                        set: (obj, prop, val) => {
                            const diff = val - obj[prop];
                            if(diff !== 0 && gameState.turn > 0 && !gameState.isUndoing) {
                                if(!(diff < 0 && gameState.supressFloatingLoss)) {
                                    const names = {semente:'Semente', fruto:'Fruto', esperanca:'Esperança', chave:'Chave', luz:'Luz', sacrificio:'Sacrifício'};
                                    const name = (Math.abs(diff) > 1 && prop !== 'luz' && prop !== 'esperanca') ? names[prop]+'s' : (prop === 'esperanca' && Math.abs(diff) > 1 ? 'Esperanças' : names[prop]); 
                                    showHUDFloatingText(`${diff > 0 ? '+' : ''}${diff} ${name}`, diff > 0 ? 'text-green-300' : 'text-red-400');
                                }
                            }
                            obj[prop] = val; return true;
                        }
                    });
                    gameState.players.push(pObj);
                }
            });
            logSistema("Partida Inicializada. O Nexo vibra. Kit de Sobrevivência (2 un. cada) distribuído.");
            gameState.cam.scale = 0.7;
            buildMap(); 
            mostrarPaineisJogo();
            iniciarTurno();
        }

        // --- SISTEMA DE MODO CUSTOMIZADO ---
        let customConfigs = {};
        let GLOBAL_DECK_POOL = [];
        
        function updateMatchModeUI() {
            const radioPadrao = document.querySelector('input[name="matchMode"][value="padrao"]');
            const radioSugerido = document.querySelector('input[name="matchMode"][value="sugerido"]');
            const labelSugerido = document.getElementById('label-modo-sugerido');
            
            if (!radioPadrao || !radioSugerido || !labelSugerido) return;
            
            const descEl = document.getElementById('modo-desc');
            
            if (radioPadrao.checked) {
                gameState.matchMode = 'padrao';
                descEl.classList.add('hidden');
            } else {
                descEl.classList.remove('hidden');
                if (selChars.size === 1) {
                    gameState.matchMode = 'solo_balanceado';
                    labelSugerido.innerText = "Modo Sugerido: Lobo Solitário";
                    descEl.innerHTML = "<b>Lobo Solitário:</b> Custos do Nexo dobrados (1 jogador). O jogo montará automaticamente seu Deck Híbrido Curado de 8 cartas focado em sobrevivência. Começa com 3 cartas na mão.";
                } else if (selChars.size === 2) {
                    gameState.matchMode = 'dupla';
                    labelSugerido.innerText = "Modo Sugerido: Vínculo Forte";
                    descEl.innerHTML = "<b>Vínculo Forte:</b> Cada jogador recebe seu deck base + 1 carta de suporte sinérgica extra (7 cartas totais). Começam com 3 cartas na mão.";
                } else if (selChars.size === 3) {
                    gameState.matchMode = 'trio';
                    labelSugerido.innerText = "Modo Sugerido: Equilíbrio";
                    descEl.innerHTML = "<b>Equilíbrio:</b> Decks originais (6 cartas). Todos os 3 jogadores começam com 3 cartas na mão inicial.";
                } else if (selChars.size === 4) {
                    gameState.matchMode = 'expedicao';
                    labelSugerido.innerText = "Modo Sugerido: Expedição";
                    descEl.innerHTML = "<b>Expedição:</b> Decks originais (6 cartas). Mão inicial de 2 cartas.";
                } else if (selChars.size === 5 || selChars.size === 6) {
                    gameState.matchMode = 'legiao';
                    labelSugerido.innerText = "Modo Sugerido: Legião";
                    descEl.innerHTML = "<b>Legião:</b> Necessário 3 jogadores simultâneos para selar um Nexo. Mão inicial de 2 cartas.";
                } else {
                    gameState.matchMode = 'padrao';
                    labelSugerido.innerText = "Modo Sugerido";
                    descEl.classList.add('hidden');
                }
            }
        }

        function carregarDeckRecomendado(arquetipo, charId) {
            const recomendacoes = {
                'errante': [
                    { owner: 'orien', nome: 'Marcha Incansável' },
                    { owner: 'orien', nome: 'Mapeamento Rápido' },
                    { owner: 'tessara', nome: 'Tear da Realidade' },
                    { owner: 'aurenya', nome: 'Enraizamento' },
                    { owner: 'elion', nome: 'Melodia do Vigor' },
                    { owner: 'aurenya', nome: 'Crescimento Acelerado' },
                    { owner: 'elion', nome: 'Dissonância Contida' },
                    { owner: 'nerion', nome: 'Mente Focada' }
                ],
                'colosso': [
                    { owner: 'aurenya', nome: 'Jardim Suspenso' },
                    { owner: 'aurenya', nome: 'Crescimento Acelerado' },
                    { owner: 'torven', nome: 'Mártir' },
                    { owner: 'elion', nome: 'Melodia do Vigor' },
                    { owner: 'torven', nome: 'Vanguarda Inabalável' },
                    { owner: 'tessara', nome: 'Fio Transmutador' },
                    { owner: 'nerion', nome: 'Presciência' },
                    { owner: 'tessara', nome: 'Sintonia Arquitetônica' }
                ],
                'linha_frente': [
                    { owner: 'torven', nome: 'Mártir' },
                    { owner: 'torven', nome: 'Vanguarda Inabalável' },
                    { owner: 'torven', nome: 'Bastião de Sangue' },
                    { owner: 'torven', nome: 'Investida Heroica' },
                    { owner: 'torven', nome: 'Vínculo Compartilhado' },
                    { owner: 'torven', nome: 'Força na Adversidade' },
                    { owner: 'elion', nome: 'Melodia do Vigor' },
                    { owner: 'orien', nome: 'Marcha Incansável' },
                    { owner: 'tessara', nome: 'Dádiva da Abundância' },
                    { owner: 'tessara', nome: 'Colheita Perfeita' },
                    { owner: 'tessara', nome: 'Fio Transmutador' },
                    { owner: 'tessara', nome: 'Tear da Realidade' },
                    { owner: 'tessara', nome: 'Sintonia Arquitetônica' },
                    { owner: 'tessara', nome: 'Empréstimo do Nexo' },
                    { owner: 'aurenya', nome: 'Crescimento Acelerado' },
                    { owner: 'elion', nome: 'Dissonância Contida' }
                ],
                'trilha_luz': [
                    { owner: 'orien', nome: 'Atalho da Fé' },
                    { owner: 'orien', nome: 'Mapeamento Rápido' },
                    { owner: 'orien', nome: 'Marcha Incansável' },
                    { owner: 'orien', nome: 'Reconhecimento de Terreno' },
                    { owner: 'orien', nome: 'Bússola Compartilhada' },
                    { owner: 'orien', nome: 'Portal Vinculado' },
                    { owner: 'aurenya', nome: 'Enraizamento' },
                    { owner: 'nerion', nome: 'Presciência' },
                    { owner: 'elion', nome: 'Hino da Purificação' },
                    { owner: 'elion', nome: 'Acorde de Convergência' },
                    { owner: 'elion', nome: 'Melodia do Vigor' },
                    { owner: 'elion', nome: 'Dissonância Contida' },
                    { owner: 'elion', nome: 'Eco Inspirador' },
                    { owner: 'elion', nome: 'Frequência Protetora' },
                    { owner: 'aurenya', nome: 'Jardim Suspenso' },
                    { owner: 'orien', nome: 'Bússola Compartilhada' }
                ]
            };

            const targetList = recomendacoes[arquetipo];
            if (!targetList) return;

            let finalNames = targetList.map(t => t.nome);
            if (arquetipo === 'linha_frente') {
                if (charId === 'torven') finalNames = targetList.slice(0, 8).map(t => t.nome);
                else if (charId === 'tessara') finalNames = targetList.slice(8, 16).map(t => t.nome);
                else { showToast("Este deck é para Torven ou Tessara.", "fa-ban", "text-red-400"); return; }
            } else if (arquetipo === 'trilha_luz') {
                if (charId === 'orien') finalNames = targetList.slice(0, 8).map(t => t.nome);
                else if (charId === 'elion') finalNames = targetList.slice(8, 16).map(t => t.nome);
                else { showToast("Este deck é para Orien ou Elion.", "fa-ban", "text-red-400"); return; }
            }

            const checkboxes = document.querySelectorAll(`input.custom-deck-check[data-char="${charId}"]`);
            checkboxes.forEach(cb => { cb.checked = false; window.toggleDeckStyle(cb, charId, cb.value); });

            let cardsFound = 0;
            checkboxes.forEach(cb => {
                const cardIndex = cb.value;
                const cardDef = GLOBAL_DECK_POOL[cardIndex];
                if (finalNames.includes(cardDef.nome)) {
                    cb.checked = true;
                    window.toggleDeckStyle(cb, charId, cardIndex);
                    cardsFound++;
                }
            });

            showToast(`Deck ${arquetipo.replace('_', ' ')} carregado! (${cardsFound}/8 cartas)`, 'fa-check', 'text-emerald-400');
        }

        function abrirConfiguracaoCustomizada() {
            if(selChars.size === 0) return;
            document.getElementById('modal-char-select').classList.add('hidden');
            document.getElementById('modal-custom-setup').classList.remove('hidden');
            const container = document.getElementById('custom-setup-content');
            container.innerHTML = `
                <div class="mb-6 bg-zinc-950 p-4 rounded-lg border border-zinc-800">
                    <h3 class="text-sm font-bold text-fuchsia-400 uppercase tracking-widest mb-3"><i class="fas fa-skull text-fuchsia-500 mr-2"></i> Configurações Globais</h3>
                    <div class="flex items-center gap-4">
                        <label class="text-xs text-zinc-400 w-48">Tamanho da Trilha do Esquecimento:</label>
                        <input type="range" id="custom-oblivion-track" min="5" max="25" value="${selChars.size === 1 ? 14 : 10}" class="flex-1 accent-fuchsia-500" oninput="document.getElementById('custom-oblivion-val').innerText = this.value">
                        <span id="custom-oblivion-val" class="font-bold text-fuchsia-400 w-6 text-center">${selChars.size === 1 ? 14 : 10}</span>
                    </div>
                </div>
            `;
            customConfigs = {};
            GLOBAL_DECK_POOL = [];

            PERSONAGENS.forEach(p => {
                const dk = gerarDeckPersonagem(p.id);
                dk.forEach(c => {
                    c.originalOwner = p.id;
                    c.originalOwnerName = p.name.split(',')[0];
                    GLOBAL_DECK_POOL.push(c);
                });
            });
            GLOBAL_DECK_POOL.sort((a,b) => a.originalOwner.localeCompare(b.originalOwner) || a.nome.localeCompare(b.nome));

            let passivasHTML = PERSONAGENS.map(p => `<option value="${p.id}">[${p.name.split(',')[0]}] ${p.passivaNome}</option>`).join('');

            PERSONAGENS.forEach(p => {
                if(selChars.has(p.id)) {
                    customConfigs[p.id] = { inv: { semente:2, fruto:2, esperanca:2, chave:2, luz:2, sacrificio:2 } };
                    
                    let deckHTML = GLOBAL_DECK_POOL.map((c, i) => {
                        const isOwner = c.originalOwner === p.id;
                        return `
                        <label id="lbl-deck-${p.id}-${i}" class="flex items-start gap-2 p-2 rounded border transition cursor-pointer relative pr-6 ${isOwner ? 'border-sky-500 bg-sky-900/40 shadow-[0_0_15px_rgba(14,165,233,0.3)]' : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600'}">
                            <input type="checkbox" ${isOwner ? 'checked' : ''} value="${i}" data-char="${p.id}" class="custom-deck-check sr-only" onchange="toggleDeckStyle(this, '${p.id}', ${i})">
                            <div>
                                <p class="text-[11px] font-bold text-zinc-200 leading-tight">${c.nome}</p>
                                <p class="text-[9px] text-zinc-500 uppercase tracking-widest">${c.custoStr} <span class="text-zinc-600 block mt-1">De: ${c.originalOwnerName}</span></p>
                            </div>
                            <div onclick="event.preventDefault(); verDetalhesHabilidade(${i});" class="absolute right-2 top-2 text-sky-500 hover:text-sky-300 transition z-10" title="Ver Detalhes">
                                <i class="fas fa-info-circle text-sm"></i>
                            </div>
                        </label>
                        `;
                    }).join('');

                    let resourcesHTML = ['semente', 'fruto', 'esperanca', 'chave', 'luz', 'sacrificio'].map(res => `
                        <div class="flex flex-col gap-1 items-center bg-zinc-950/50 p-2 rounded border border-zinc-800/50 hover:border-zinc-700 transition w-full">
                            <label class="text-[9px] text-zinc-400 uppercase tracking-widest font-bold mb-1">${res}</label>
                            <div class="flex items-center gap-1 w-full justify-center">
                                <button onclick="alterarRecursoLivre('${p.id}', '${res}', -1)" class="w-6 h-6 rounded-full bg-red-900/30 text-red-400 hover:bg-red-700 hover:text-white border border-red-800/50 flex items-center justify-center transition shadow-md shrink-0"><i class="fas fa-minus text-[10px]"></i></button>
                                <input type="number" id="res-val-${p.id}-${res}" value="2" min="0" max="99" class="font-cinzel text-lg font-black text-sky-300 hover:text-white focus:text-white w-10 bg-transparent hover:bg-zinc-800 focus:bg-zinc-700 text-center border border-transparent hover:border-zinc-600 focus:border-sky-500 rounded outline-none hide-number-spinners transition-all cursor-text shadow-inner" oninput="setRecursoLivre('${p.id}', '${res}', this.value)" title="Clique para digitar">
                                <button onclick="alterarRecursoLivre('${p.id}', '${res}', 1)" class="w-6 h-6 rounded-full bg-emerald-900/30 text-emerald-400 hover:bg-emerald-700 hover:text-white border border-emerald-800/50 flex items-center justify-center transition shadow-md shrink-0"><i class="fas fa-plus text-[10px]"></i></button>
                            </div>
                            <button onclick="replicarRecurso('${p.id}', '${res}')" class="text-[9px] uppercase tracking-widest text-zinc-900 bg-sky-500 hover:bg-fuchsia-500 px-2 py-1 rounded transition mt-1 border border-sky-400 hover:border-fuchsia-300 w-full shadow-[0_0_10px_rgba(14,165,233,0.3)] hover:shadow-[0_0_15px_rgba(217,70,239,0.5)] font-black" title="Copiar quantidade"><i class="fas fa-copy mr-1 text-black"></i>Replicar</button>
                        </div>
                    `).join('');

                    container.innerHTML += `
                        <div class="bg-zinc-900 p-4 rounded-xl border border-zinc-800 flex flex-col md:flex-row gap-6">
                            <div class="w-full md:w-1/3 border-b md:border-b-0 md:border-r border-zinc-800 pb-4 md:pb-0 md:pr-6 flex flex-col">
                                <div class="flex items-center gap-3 mb-4">
                                    <div class="w-10 h-10 rounded-full ${p.bg} flex items-center justify-center font-bold text-white shadow">${p.short}</div>
                                    <h3 class="text-lg font-cinzel text-zinc-100">${p.name}</h3>
                                </div>
                                <h4 class="text-[10px] uppercase tracking-[0.2em] text-fuchsia-400 font-bold mb-2 border-b border-zinc-800 pb-1">Habilidade Passiva</h4>
                                <select id="custom-passive-${p.id}" class="w-full bg-zinc-950 text-white p-2 rounded border border-zinc-700 mb-6 text-sm">
                                    ${passivasHTML.replace(`value="${p.id}"`, `value="${p.id}" selected`)}
                                </select>

                                <div class="flex items-center justify-between mb-3 border-b border-zinc-800 pb-1">
                                    <h4 class="text-[10px] uppercase tracking-[0.2em] text-sky-400 font-bold m-0">Recursos Iniciais</h4>
                                    <button onclick="aplicarRecursosParaTodos('${p.id}')" class="text-[9px] bg-zinc-800 hover:bg-sky-700 text-zinc-300 hover:text-white px-2 py-1 rounded transition uppercase tracking-widest border border-zinc-600 hover:border-sky-500" title="Copiar quantidades para todos os jogadores selecionados"><i class="fas fa-copy mr-1"></i> Aplicar a Todos</button>
                                </div>
                                <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    ${resourcesHTML}
                                </div>
                            </div>
                            <div class="w-full md:w-2/3 flex flex-col h-auto md:h-[350px] min-h-[350px]">
                                <div class="flex flex-col md:flex-row items-start md:items-center justify-between mb-3 border-b border-zinc-800 pb-2 md:pb-1 gap-2">
                                    <h4 class="text-[10px] uppercase tracking-[0.2em] text-fuchsia-400 font-bold m-0">Montagem do Deck Livre</h4>
                                    <div class="flex flex-wrap gap-2">
                                        <button onclick="carregarDeckRecomendado('errante', '${p.id}')" class="text-[9px] bg-sky-900/50 hover:bg-sky-700 text-sky-200 px-2 py-1 rounded transition uppercase tracking-widest border border-sky-800 hover:border-sky-400" title="Lobo Solitário: O Errante Intocável"><i class="fas fa-bolt mr-1"></i> O Errante</button>
                                        <button onclick="carregarDeckRecomendado('colosso', '${p.id}')" class="text-[9px] bg-emerald-900/50 hover:bg-emerald-700 text-emerald-200 px-2 py-1 rounded transition uppercase tracking-widest border border-emerald-800 hover:border-emerald-400" title="Lobo Solitário: O Colosso Sustentável"><i class="fas fa-shield-alt mr-1"></i> O Colosso</button>
                                        <button onclick="carregarDeckRecomendado('linha_frente', '${p.id}')" class="text-[9px] bg-red-900/50 hover:bg-red-700 text-red-200 px-2 py-1 rounded transition uppercase tracking-widest border border-red-800 hover:border-red-400" title="Vínculo Forte: Linha de Frente (Torven/Tessara)"><i class="fas fa-fist-raised mr-1"></i> L. Frente</button>
                                        <button onclick="carregarDeckRecomendado('trilha_luz', '${p.id}')" class="text-[9px] bg-yellow-900/50 hover:bg-yellow-700 text-yellow-200 px-2 py-1 rounded transition uppercase tracking-widest border border-yellow-800 hover:border-yellow-400" title="Vínculo Forte: Trilha de Luz (Orien/Elion)"><i class="fas fa-sun mr-1"></i> Trilha Luz</button>
                                    </div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 overflow-y-auto pr-2 custom-scrollbar">
                                    ${deckHTML}
                                </div>
                            </div>
                        </div>
                    `;
                }
            });
        }
        
        window.verDetalhesHabilidade = function(poolIndex) {
            const c = GLOBAL_DECK_POOL[poolIndex];
            document.getElementById('skill-title').innerText = c.nome;
            document.getElementById('skill-cost').innerText = c.custoStr;
            document.getElementById('skill-desc').innerText = c.efeito;
            
            // Tenta resgatar o dono original para pegar a cor, caso contrário usa um padrão
            const ownerObj = PERSONAGENS.find(p => p.id === c.originalOwner) || (c.char && PERSONAGENS.find(px => px.id === c.char.id));
            const cor = ownerObj ? ownerObj.themeColor : '#38bdf8';
            
            document.getElementById('skill-viewer').style.borderColor = cor; 
            document.getElementById('skill-glow-bg').style.background = `linear-gradient(to bottom right, ${cor}, rgba(0,0,0,0))`;
            document.getElementById('skill-icon-container').style.color = cor;
            document.getElementById('skill-icon-container').style.borderColor = cor;
            document.getElementById('skill-icon-container').style.boxShadow = `0 0 15px ${cor}80`;
            document.getElementById('skill-desc-accent').style.backgroundColor = cor;
            document.getElementById('skill-desc-accent').style.boxShadow = `0 0 10px ${cor}80`;
            
            const btn = document.getElementById('btn-use-skill');
            btn.className = "action-btn-premium text-white px-6 py-4 rounded-lg font-black w-full uppercase tracking-[0.2em] text-xs shadow-lg transition hover:scale-[1.02] border border-zinc-600 bg-zinc-800 hover:bg-zinc-700";
            btn.innerText = "Fechar Detalhes";
            btn.onclick = fecharModalSkill;
            
            document.getElementById('modal-skill').classList.remove('hidden');
        };

        window.replicarRecurso = function(playerId, resSource) {
            const val = customConfigs[playerId].inv[resSource];
            ['semente', 'fruto', 'esperanca', 'chave', 'luz', 'sacrificio'].forEach(r => {
                if(r !== resSource) {
                    customConfigs[playerId].inv[r] = val;
                    const el = document.getElementById(`res-val-${playerId}-${r}`);
                    if(el) el.value = val;
                }
            });
            showToast(`Quantidade (${val}) aplicada aos demais!`, 'fa-magic', 'text-fuchsia-400');
        };

        window.aplicarRecursosParaTodos = function(sourceCharId) {
            const sourceInv = customConfigs[sourceCharId].inv;
            Object.keys(customConfigs).forEach(charId => {
                if(charId !== sourceCharId) {
                    ['semente', 'fruto', 'esperanca', 'chave', 'luz', 'sacrificio'].forEach(res => {
                        customConfigs[charId].inv[res] = sourceInv[res];
                        const el = document.getElementById(`res-val-${charId}-${res}`);
                        if(el) el.value = sourceInv[res];
                    });
                }
            });
            showToast("Recursos replicados para todos os heróis", "fa-copy", "text-sky-400 border-sky-400/50");
        };

        window.alterarRecursoLivre = function(pid, res, delta) {
            let atual = customConfigs[pid].inv[res] || 0;
            atual += delta;
            if (atual < 0) atual = 0;
            if (atual > 20) atual = 20;
            customConfigs[pid].inv[res] = atual;
            const el = document.getElementById(`res-val-${pid}-${res}`);
            if(el) el.value = atual;
        };

        window.setRecursoLivre = function(pid, res, val) {
            let num = parseInt(val);
            if (isNaN(num)) num = 0;
            if (num < 0) num = 0;
            if (num > 20) num = 20;
            customConfigs[pid].inv[res] = num;
            const el = document.getElementById(`res-val-${pid}-${res}`);
            if(el) el.value = num;
        };

        window.toggleDeckStyle = function(input, pid, idx) {
            const lbl = document.getElementById(`lbl-deck-${pid}-${idx}`);
            if (input.checked) {
                lbl.className = "flex items-start gap-2 p-2 rounded border transition cursor-pointer relative pr-6 border-sky-500 bg-sky-900/40 shadow-[0_0_15px_rgba(14,165,233,0.3)]";
            } else {
                lbl.className = "flex items-start gap-2 p-2 rounded border transition cursor-pointer relative pr-6 border-zinc-800 bg-zinc-900/50 hover:border-zinc-600";
            }
        };

        function iniciarPartidaCustomizada() {
            gameState.players = [];
            gameState.matchMode = 'expedicao';
            
            const customOblivionInput = document.getElementById('custom-oblivion-track');
            gameState.maxOblivion = customOblivionInput ? parseInt(customOblivionInput.value) : 10;
            gameState.oblivionTrack = 0;
            gameState.turn = 1;

            document.getElementById('modal-custom-setup').classList.add('hidden');
            PERSONAGENS.forEach(pData => {
                if(selChars.has(pData.id)) {
                    let deckFinal = [];
                    const checkboxes = document.querySelectorAll(`.custom-deck-check[data-char="${pData.id}"]:checked`);
                    checkboxes.forEach(cb => { deckFinal.push({...GLOBAL_DECK_POOL[parseInt(cb.value)]}); });
                    
                    if(deckFinal.length === 0) alert(`Atenção: ${pData.name} está começando sem cartas! O jogo prosseguirá.`);
                    deckFinal.sort(()=>Math.random()-0.5); 
                    
                    let hand = [];
                    if(deckFinal.length > 0) hand.push(deckFinal.shift());
                    if(deckFinal.length > 0) hand.push(deckFinal.shift());

                    const passiveSelectedId = document.getElementById(`custom-passive-${pData.id}`).value;
                    const passiveSource = PERSONAGENS.find(px => px.id === passiveSelectedId);
                    
                    const charClonado = {...pData};
                    charClonado.passivaNome = passiveSource.passivaNome;
                    charClonado.passivaDesc = passiveSource.passivaDesc;
                    charClonado.passivaImage = passiveSource.passivaImage;
                    charClonado.passivaFn = passiveSource.passivaFn;
                    charClonado.passivaAsync = passiveSource.passivaAsync;

                    const pObj = { char: charClonado, q: 0, r: 0, acoesMax: 2, _acoes: 2, passivaUsada: false, habilidadeUsada: false, lastSoloFogTurn: -2, status: { ferido: false, exausto: false }, inv: {}, pocket: { semente: 0, fruto: 0, esperanca: 0, luz: 0, chave: 0, sacrificio: 0 }, hasPocket: false, deck: deckFinal, hand: hand };
                    Object.defineProperty(pObj, 'acoes', {
                        get() { return this._acoes; },
                        set(val) {
                            const diff = val - this._acoes;
                            if(diff !== 0 && gameState.turn > 0) {
                                if(!(diff < 0 && gameState.supressFloatingLoss)) {
                                    showHUDFloatingText(`${diff > 0 ? '+' : ''}${diff} ${Math.abs(diff)>1?'Ações':'Ação'}`, diff > 0 ? 'text-sky-300' : 'text-red-400');
                                }
                            }
                            this._acoes = val;
                        }
                    });
                    
                    const baseInv = customConfigs[pData.id].inv;
                    pObj.inv = new Proxy(baseInv, {
                        set: (obj, prop, val) => {
                            const diff = val - obj[prop];
                            if(diff !== 0 && gameState.turn > 0) {
                                if(!(diff < 0 && gameState.supressFloatingLoss)) {
                                    const names = {semente:'Semente', fruto:'Fruto', esperanca:'Esperança', chave:'Chave', luz:'Luz', sacrificio:'Sacrifício'};
                                    const name = (Math.abs(diff) > 1 && prop !== 'luz' && prop !== 'esperanca') ? names[prop]+'s' : (prop === 'esperanca' && Math.abs(diff) > 1 ? 'Esperanças' : names[prop]); 
                                    showHUDFloatingText(`${diff > 0 ? '+' : ''}${diff} ${name}`, diff > 0 ? 'text-green-300' : 'text-red-400');
                                }
                            }
                            obj[prop] = val; return true;
                        }
                    });
                    gameState.players.push(pObj);
                }
            });
            logSistema("Partida Customizada Inicializada. Decks mistos e Passivas dinâmicas aplicados.");
            gameState.cam.scale = 0.7;
            buildMap(); iniciarTurno();
        }

        /* ======================================================================
           [5] AÇÕES E REGRAS DE EXPLORAÇÃO
        ====================================================================== */
        function resetBtnAcoes() { 
            document.querySelectorAll('.btn-action').forEach(b => b.classList.remove('active')); 
            document.querySelectorAll('.highlight-move, .highlight-reveal').forEach(el => el.remove());
        }
        function setModoAcao(modo, btnEl) {
            if(gameState.gameEnded || gameState.esperandoFim) return;
            const p = getActivePlayer();
            if(p.acoes <= 0) return showToast('Sem ações.', 'fa-times-circle', 'text-red-400');
            
            if(modo === 'REVELAR') {
                const hexAtual = mapData.get(`${p.q},${p.r}`);
                if(hexAtual.regionName === 'Encruzilhada') return showToast('Ação bloqueada na Encruzilhada.', 'fa-ban', 'text-slate-400');
                if(p.inv.luz < 1 && p.char.id !== 'orien') {
                    showToast('Requer 1 Luz.', 'fa-sun', 'text-yellow-400');
                    logMecanica(`Tentativa de Revelar falhou: ${p.char.name} não possui o recurso LUZ necessário para dissipar as trevas do bloco.`);
                    return;
                }
            }

            resetBtnAcoes(); btnEl.classList.add('active'); gameState.modoAcao = modo; gameState.btnAtivo = btnEl;
            applyHighlights();
            
            if(modo === 'PLANTAR') { 
                const hexAtual = mapData.get(`${p.q},${p.r}`);
                if(hexAtual.regionName === 'Encruzilhada') return showToast('Ação bloqueada na Encruzilhada.', 'fa-ban', 'text-slate-400');
                if(hexAtual.type.name !== 'Região') return showToast('Plante apenas em Regiões.', 'fa-ban', 'text-orange-400');
                if(p.inv.semente < 1) return showToast('Requer 1 Semente.', 'fa-times', 'text-red-400');
                if(hexAtual.nevoa > 0) return showToast('Névoa impede o plantio.', 'fa-cloud', 'text-slate-400');
                if(hexAtual.geiser) return showToast('Gêiser bloqueia cultivo.', 'fa-water', 'text-slate-400');
                if(hexAtual.tokenState === 'DISSONANCE' && !hexAtual.isHidden) return showToast('Ameaça impede cultivo.', 'fa-skull', 'text-red-400');
                
                let isFreePlant = false;
                const aurenya = gameState.players.find(x => x.char.id === 'aurenya');
                if(aurenya && aurenya.q === p.q && aurenya.r === p.r && p.id !== aurenya.id) {
                    isFreePlant = true;
                    showToast("Solo Fértil (Aurenya)", "fa-leaf", "text-orange-400");
                }
                
                if(!isFreePlant && p.inv.semente < 1) return showToast('Requer 1 Semente.', 'fa-times', 'text-red-400');
                
                salvarEstado();
                if(!isFreePlant) gastarRecurso(p, 'semente', 1); 
                hexAtual.justPlanted = true;
                hexAtual.resourceTokens.push({ tipo: 'semente', plantedBy: p.id, growth: 0, hidden: true });
                hexAtual.justPlanted = true;
                logCr(`${p.char.name} plantou uma semente. Crescerá no próximo turno.`, p);
                showToast("Plantado!", "fa-seedling", "text-green-400");
                
                renderMap();
                if(isFreePlant) { gameState.modoAcao = null; resetBtnAcoes(); updateUI(); verificarTimerTurno(); }
                else consumirAcao();
                return; 
            }
            if(modo === 'PURIFICAR') {
                const hexAtual = mapData.get(`${p.q},${p.r}`);
                if(hexAtual.nevoa <= 0) return showToast('Não há névoa aqui.', 'fa-wind', 'text-slate-400');
                salvarEstado();
                hexAtual.nevoa--;
                logCr(`${p.char.name} expurgou a névoa da região.`, p);
                showToast("Purificado!", "fa-wind", "text-green-400");
                renderMap();
                consumirAcao();
                return;
            }
            if(modo === 'TROCAR') { prepararTroca(); return; }
            if(modo === 'SELAR') {
                const hexAtual = mapData.get(`${p.q},${p.r}`);
                if(!hexAtual.type.name.includes('Nexo')) return showToast('Precisa estar no Nexo!', 'fa-ban', 'text-red-400');
                if(hexAtual.isHidden) return showToast('O Nexo precisa ser revelado!', 'fa-ban', 'text-red-400');
                if(hexAtual.type.name === 'Nexo Selado') return showToast('Já está selado!', 'fa-check', 'text-slate-400');
                
                const playersOnHex = gameState.players.filter(pl => pl.q === p.q && pl.r === p.r);
                let requiredPlayers = 2;
                if (gameState.matchMode === 'solo_balanceado' || gameState.players.length === 1) requiredPlayers = 1;
                else if (gameState.matchMode === 'legiao') requiredPlayers = 3;

                if(playersOnHex.length < requiredPlayers) return showToast(`Precisa de ${requiredPlayers} jogadores!`, 'fa-users', 'text-red-400');
                
                let costEsp = 1; let costSacr = 0; let totalRes = 3;
                if(gameState.nexosSelados === 1) totalRes = 4;
                if(gameState.nexosSelados === 2) { totalRes = 5; costSacr = 1; }
                if(gameState.nexosSelados === 3) { totalRes = 6; costEsp = 2; costSacr = 1; }
                
                if (gameState.matchMode === 'solo_balanceado') {
                    totalRes *= 2; costEsp *= 2; costSacr *= 2;
                }

                const getInvTotal = (pl) => pl.inv.semente + pl.inv.fruto + pl.inv.luz + pl.inv.chave + pl.inv.esperanca + pl.inv.sacrificio;
                
                let sumTotal = 0; let sumEsp = 0; let sumSacr = 0;
                let forcaPenalties = 0;
                for(let i=0; i<requiredPlayers; i++) {
                    const pl = playersOnHex[i];
                    sumTotal += getInvTotal(pl);
                    sumEsp += pl.inv.esperanca;
                    sumSacr += pl.inv.sacrificio;
                    if(gameState.forcaAdversidadeAtiva && pl.char.id === 'torven') {
                        if(pl.status.ferido) forcaPenalties++;
                        if(pl.status.exausto) forcaPenalties++;
                    }
                }
                
                if(gameState.forcaAdversidadeAtiva) {
                    totalRes = Math.max(0, totalRes - forcaPenalties);
                    costSacr = Math.max(0, costSacr - forcaPenalties);
                }
                
                if(gameState.sintoniaAtiva) {
                    totalRes = Math.max(0, totalRes - 1);
                    if(costEsp > 0) costEsp--;
                    else if(costSacr > 0) costSacr--;
                }

                if(sumTotal < totalRes || sumEsp < costEsp || sumSacr < costSacr) {
                    return showToast(`Recursos insuficientes.`, 'fa-ban', 'text-red-400');
                }
                
                gameState.selarState = { 
                    players: playersOnHex.slice(0, requiredPlayers), 
                    req: { total: totalRes, esp: costEsp, sacr: costSacr }, 
                    selected: playersOnHex.slice(0, requiredPlayers).map(() => ({ semente:0, fruto:0, chave:0, luz:0, esperanca:0, sacrificio:0 }))
                };
                updateSelarModal();
                document.getElementById('modal-selar').classList.remove('hidden');
            } else if (modo === 'MOVER') {
                applyHighlights();
            }
        }

        function updateSelarModal() {
            const st = gameState.selarState;
            if(!st) return;
            let sumTotal = 0, sumEsp = 0, sumSacr = 0;
            st.selected.forEach(s => {
                sumTotal += s.semente + s.fruto + s.chave + s.luz + s.esperanca + s.sacrificio;
                sumEsp += s.esperanca;
                sumSacr += s.sacrificio;
            });
            document.getElementById('selar-req-text').innerText = `Requisito: ${st.req.total} Recursos (Mín. ${st.req.esp} Esp, ${st.req.sacr} Sacr) | Atual: ${sumTotal} Rec (Esp: ${sumEsp}, Sacr: ${sumSacr})`;
            
            const btn = document.getElementById('btn-confirm-selar');
            if(sumTotal === st.req.total && sumEsp >= st.req.esp && sumSacr >= st.req.sacr) btn.disabled = false;
            else btn.disabled = true;

            const container = document.getElementById('selar-players-container');
            container.innerHTML = '';
            
            st.players.forEach((p, pIdx) => {
                const resNames = ['semente', 'fruto', 'chave', 'luz', 'esperanca', 'sacrificio'];
                let html = `<div class="bg-slate-800 p-4 rounded text-left"><h3 class="text-white font-bold mb-2">${p.char.name}</h3>`;
                resNames.forEach(r => {
                    const maxVal = p.inv[r];
                    const curVal = st.selected[pIdx][r];
                    html += `<div class="flex justify-between items-center mb-1"><span class="text-xs text-slate-400 capitalize">${r} (${maxVal})</span>
                    <div class="flex items-center gap-2">
                        <button onclick="mudarSelarRes(${pIdx}, '${r}', -1)" class="w-6 h-6 bg-slate-700 text-white rounded font-bold hover:bg-slate-600">-</button>
                        <span class="text-white text-sm w-4 text-center">${curVal}</span>
                        <button onclick="mudarSelarRes(${pIdx}, '${r}', 1)" class="w-6 h-6 bg-slate-700 text-white rounded font-bold hover:bg-slate-600">+</button>
                    </div></div>`;
                });
                html += `</div>`;
                container.innerHTML += html;
            });
        }

        function playNexoAnim() {
            const overlay = document.getElementById('anim-nexo-sealed');
            const icon = document.getElementById('anim-nexo-icon');
            const title = document.getElementById('anim-nexo-title');
            const subtitle = document.getElementById('anim-nexo-subtitle');
            if(!overlay) return;
            overlay.classList.remove('hidden');
            setTimeout(() => {
                overlay.classList.remove('opacity-0');
                icon.classList.remove('scale-0'); icon.classList.add('scale-100');
                title.classList.remove('scale-0'); title.classList.add('scale-100');
                subtitle.classList.remove('opacity-0'); subtitle.classList.add('opacity-100');
            }, 50);
            setTimeout(() => {
                overlay.classList.add('opacity-0');
                icon.classList.remove('scale-100'); icon.classList.add('scale-0');
                title.classList.remove('scale-100'); title.classList.add('scale-0');
                subtitle.classList.remove('opacity-100'); subtitle.classList.add('opacity-0');
                setTimeout(() => { overlay.classList.add('hidden'); }, 1000);
            }, 4000);
        }

        function confirmarSelarNexo() {
            salvarEstado();
            const st = gameState.selarState;
            gameState.sintoniaAtiva = false;
            gameState.forcaAdversidadeAtiva = false;
            st.players.forEach((p, i) => {
                const s = st.selected[i];
                p.inv.semente -= s.semente;
                p.inv.fruto -= s.fruto;
                p.inv.chave -= s.chave;
                p.inv.luz -= s.luz;
                p.inv.esperanca -= s.esperanca;
                p.inv.sacrificio -= s.sacrificio;
                p.acoes = 0;
            });
            document.getElementById('modal-selar').classList.add('hidden');
            
            const p = getActivePlayer();
            const hex = mapData.get(`${p.q},${p.r}`);
            hex.estado = 'selado';
            hex.isSealed = true;
            hex.tokenValue = null; hex.hasToken = false;
            gameState.nexosSelados++;
            
            const hexDiv = document.getElementById(`hex-${p.q},${p.r}`);
            if (hexDiv) {
                hexDiv.classList.add('nexo-sealed-glow');
            }
            
            logCr(`Nexo selado com sucesso! Total selados: ${gameState.nexosSelados}/4`, p);
            playNexoAnim();
            renderMap();
            updateUI();
            verificarTimerTurno();
            
            if(gameState.nexosSelados >= 4) {
                setTimeout(() => {
                    gameState.gameEnded = true;
                    document.getElementById('vic-stats-rounds').innerText = gameState.turnoGlobal || 0;
                    document.getElementById('vic-stats-oblivion').innerText = `${gameState.oblivionTrack}/${gameState.maxOblivion}`;
                    document.getElementById('screen-victory').classList.remove('hidden');
                    document.getElementById('screen-victory').classList.add('flex');
                }, 4500);
            }
        }

        function onHexClick(hex) {
            if(gameState.gameEnded) return;

            if(!gameState.modoAcao) return;
            const p = getActivePlayer();
            const hexAtual = mapData.get(`${p.q},${p.r}`);
            
            if(gameState.modoAcao === 'POLINIZACAO') {
                const isAdj = HEX_DIRS.some(d => p.q+d.q === hex.q && p.r+d.r === hex.r);
                if(!isAdj || !hex.isHidden) return showToast('Selecione um bloco oculto adjacente.', 'fa-ban', 'text-red-400');
                salvarEstado();
                hex.resourceTokens.push({ tipo: 'semente', hidden: true }); hex.resourceHidden = true;
                logCr(`Aurenya plantou semente oculta em [${hex.q},${hex.r}].`, p);
                consumirAcao();
            } else if(gameState.modoAcao === 'RECONHECIMENTO') {
                if(!hex.isHidden) return showToast('Selecione um bloco oculto.', 'fa-ban', 'text-red-400');
                if(gameState.reconhecimentoBlocks.length === 1) salvarEstado();
                gameState.reconhecimentoBlocks.push(hex);
                if(gameState.reconhecimentoBlocks.length >= 2) {
                    const h1 = gameState.reconhecimentoBlocks[0]; const h2 = gameState.reconhecimentoBlocks[1];
                    const tmp = h1.tokenValue; h1.tokenValue = h2.tokenValue; h2.tokenValue = tmp;
                    logCr(`Reconhecimento trocou tokens de ${h1.q},${h1.r} e ${h2.q},${h2.r}.`, p);
                    consumirAcao();
                } else { showToast('Selecione mais um bloco.', 'fa-check', 'text-sky-400'); }
            } else if(gameState.modoAcao === 'TESSARA_ABUNDANCIA') {
                const isAdj = HEX_DIRS.some(d => p.q+d.q === hex.q && p.r+d.r === hex.r);
                if(!isAdj) return showToast('Selecione uma região adjacente.', 'fa-ban', 'text-red-400');
                if(!hex.resourceTokens || hex.resourceTokens.length === 0) return showToast("Nenhum recurso na região", "fa-ban", "text-slate-400");
                
                salvarEstado();
                const token = hex.resourceTokens.pop();
                p.inv[token.tipo] += (token.qtd || 1);
                logCr(`Tessara puxou ${token.tipo} do bloco [${hex.q},${hex.r}].`, p);
                
                renderMap();
                gameState.modoAcao = null; updateUI(); verificarTimerTurno();
            } else if(gameState.modoAcao === 'TESSARA_TEAR') {
                const isAdj = HEX_DIRS.some(d => p.q+d.q === hex.q && p.r+d.r === hex.r);
                if(!isAdj || !hex.isHidden) return showToast('Selecione um bloco oculto adjacente.', 'fa-ban', 'text-red-400');
                
                salvarEstado();
                if(hex.tokenValue === 'DISSONANCIA') {
                    document.getElementById('modal-event-title').innerText = 'Tear da Realidade';
                    document.getElementById('modal-event-desc').innerText = `O bloco adjacente [${hex.q},${hex.r}] esconde uma Dissonância. Deseja descartá-la?`;
                    const html = `
                        <button class="w-full bg-red-800 hover:bg-red-700 text-white font-bold py-3 px-4 rounded transition border border-red-700 mb-2" onclick="descartarTear(true)">Descartar Dissonância</button>
                        <button class="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 px-4 rounded transition border border-zinc-700 mb-2" onclick="descartarTear(false)">Manter Oculta</button>
                    `;
                    document.getElementById('event-choices').innerHTML = html;
                    document.getElementById('modal-event').classList.remove('hidden');
                    
                    window.descartarTear = function(descartar) {
                        if(descartar) {
                            hex.tokenState = 'REVEALED';
                            hex.tokenValue = 'DISCARDED';
                            logCr(`Tear da Realidade: Tessara descartou a ameaça do bloco.`, p);
                        } else {
                            logCr(`Tear da Realidade: Dissonância avistada, mas mantida intocada.`, p);
                        }
                        document.getElementById('modal-event').classList.add('hidden');
                        renderMap(); gameState.modoAcao = null; updateUI(); verificarTimerTurno();
                    };
                } else {
                    showToast("Token de Harmonia (mantido).", "fa-leaf", "text-green-400");
                    logCr(`Tear da Realidade revelou tratar-se de uma Harmonia. O tecido continua intacto.`, p);
                    gameState.modoAcao = null; updateUI(); verificarTimerTurno();
                }
            } else if(gameState.modoAcao === 'MOVER') {
                if(!isValidMove(p, hexAtual, hex)) return showToast('Movimento Inválido.', 'fa-exclamation', 'text-red-400');
                if(hexAtual.nevoa > 0 && !gameState.vanguardaAtiva) return showToast('Névoa impede sua saída.', 'fa-cloud', 'text-slate-400');
                if(hex.isHidden) return showToast('Revele a névoa primeiro.', 'fa-eye', 'text-orange-400');
                if(hex.nevoa > 0 && !gameState.vanguardaAtiva) return showToast('Névoa bloqueia entrada.', 'fa-cloud', 'text-slate-400');
                
                const isTrilhaToTrilha = hex.type.name === 'Trilha' && hexAtual.type.name === 'Trilha';
                if(isTrilhaToTrilha) {
                    return showToast('Use ABRIR FENDA para saltar entre Mundos.', 'fa-door-open', 'text-yellow-400');
                }
                
                let isFreeMove = false;
                if(hexAtual.regionName === 'Encruzilhada') isFreeMove = true;
                
                const elion = gameState.players.find(x => x.char.id === 'elion');
                if(elion && p.id !== elion.id && elion.q === hexAtual.q && elion.r === hexAtual.r && p.acoes === p.acoesMax) {
                    isFreeMove = true;
                    showToast("Canção do Zelo (Elion)", "fa-music", "text-emerald-400");
                }
                
                const isAdj = HEX_DIRS.some(d => p.q+d.q === hex.q && p.r+d.r === hex.r);
                if(!isAdj && !isFreeMove) return showToast('Apenas blocos adjacentes!', 'fa-ban', 'text-red-400');
                
                let fendaTax = 0;
                if(hexAtual.fenda && !gameState.vanguardaAtiva) {
                    if(p.inv.semente > 0) {
                        gastarRecurso(p, 'semente', 1);
                        showToast("-1 Semente (Fenda)", "fa-link", "text-red-400");
                    } else {
                        const cost = isFreeMove ? 1 : 2;
                        if(p.acoes < cost) return showToast("Preso na Fenda (Falta Sem/Ação)", "fa-ban", "text-red-500");
                        fendaTax = 1;
                        showToast("-1 Ação Extra (Fenda)", "fa-link", "text-red-400");
                    }
                }
                
                salvarEstado();
                p.q = hex.q; p.r = hex.r; 
                logCr(`${p.char.name} moveu-se para [${hex.regionName}].`, p);
                
                if (hex.tokenState === 'FACE_DOWN') {
                    hex.tokenState = 'FACE_UP'; 
                    gameState.lastHexClicked = hex;
                    gameState.modoAcao = null; resetBtnAcoes();
                    
                    const hexDiv = document.getElementById(`hex-${hex.q},${hex.r}`);
                    if (hexDiv) {
                        let tokenImg = hexDiv.querySelector('.board-token-img');
                        if (!tokenImg) {
                            tokenImg = document.createElement('img');
                            tokenImg.className = 'board-token-img';
                            hexDiv.appendChild(tokenImg);
                        }
                        tokenImg.classList.add('token-flip-animate');
                        setTimeout(() => {
                            tokenImg.src = hex.tokenValue === 'HARMONIA' ? 'assets/token-harmonia.png' : 'assets/token-dissonancia.png';
                        }, 400);
                        
                        setTimeout(() => {
                            tokenImg.classList.remove('token-flip-animate');
                            tokenImg.classList.add('token-revealed');
                            if(hex.tokenValue !== 'HARMONIA') tokenImg.classList.add('dissonancia');
                            
                            setTimeout(() => {
                                const carta = hex.tokenValue === 'HARMONIA' ? getCartaHarmonia() : getCartaDissonancia();
                                exibirCartaDeEvento(carta, p, hex);
                                renderMap();
                                gameState.vanguardaAtiva = false;
                                tentarColheita(p, hex, false, () => {
                                    consumirAcao((isFreeMove ? 0 : 1) + fendaTax);
                                });
                            }, 1000);
                        }, 800);
                    } else {
                        const carta = hex.tokenValue === 'HARMONIA' ? getCartaHarmonia() : getCartaDissonancia();
                        exibirCartaDeEvento(carta, p, hex);
                        renderMap();
                        gameState.vanguardaAtiva = false;
                        tentarColheita(p, hex, false, () => {
                            consumirAcao((isFreeMove ? 0 : 1) + fendaTax);
                        });
                    }
                } else {
                    renderMap();
                    gameState.vanguardaAtiva = false;
                    tentarColheita(p, hex, false, () => {
                        consumirAcao((isFreeMove ? 0 : 1) + fendaTax);
                    });
                }

            } else if (gameState.modoAcao === 'ABRIR_FENDA') {
                const isOrigemValida = hexAtual.type.name.includes('Trilha') || hexAtual.type.name.includes('Encruzilhada');
                const isDestinoValido = hex.type.name.includes('Trilha') || hex.type.name.includes('Encruzilhada');
                if(!isOrigemValida || !isDestinoValido) return showToast('Abrir Fenda só funciona de Trilha para Trilha.', 'fa-ban', 'text-red-400');
                
                salvarEstado();
                if(p.char.id !== 'orien') {
                    if(p.inv.chave < 1) { showToast('Requer 1 Chave p/ Abrir Fenda.', 'fa-key', 'text-yellow-400'); return; }
                    gastarRecurso(p, 'chave', 1); logMecanica(`${p.char.name} gastou 1 Chave dimensional para abrir uma Fenda e viajar.`);
                } else {
                    logMecanica(`A Bússola Interna de Orien guiou a viagem livremente.`);
                }
                
                p.q = hex.q; p.r = hex.r;
                logCr(`${p.char.name} saltou para o mundo [${hex.worldName}].`, p);
                consumirAcao();

            } else if (gameState.modoAcao === 'REVELAR') {
                if(!isValidReveal(p, hexAtual, hex)) return showToast('Bloco inválido para revelar.', 'fa-ban', 'text-red-400');
                
                salvarEstado();
                if(p.char.id !== 'orien') { gastarRecurso(p, 'luz', 1); }
                
                hex.isHidden = false; 
                logCr(`${p.char.name} revelou um bloco adjacente.`, p);
                
                const hexDiv = document.getElementById(`hex-${hex.q},${hex.r}`);
                if (hexDiv) {
                    const fogOverlay = hexDiv.querySelector('.hex-fog-overlay');
                    if (fogOverlay) fogOverlay.classList.add('fade-out-fast');
                    
                    const base3d = hexDiv.querySelector('.hex-3d-base');
                    
                    if (hex.tokenState === 'FACE_DOWN') {
                        const tokenImg = document.createElement('img');
                        tokenImg.src = 'assets/token-verso.png';
                        tokenImg.className = 'board-token-img token-drop-animate';
                        tokenImg.style.zIndex = '30';
                        if (base3d) base3d.appendChild(tokenImg);
                        else hexDiv.appendChild(tokenImg);
                        
                        setTimeout(() => {
                            renderMap(); 
                            consumirAcao(1);
                        }, 400);
                    } else {
                        setTimeout(() => {
                            renderMap();
                            consumirAcao(1);
                        }, 400);
                    }
                } else {
                    renderMap();
                    consumirAcao(0);
                }
            }
        }

        function consumirAcao(qtd = 1) { 
            const p = getActivePlayer();
            gameState.supressFloatingLoss = true;
            p.acoes -= qtd; 
            gameState.supressFloatingLoss = false;
            if(qtd > 0) showToast(`-${qtd} Ação${qtd > 1 ? 'ões' : ''}`, "fa-bolt", "text-sky-400 border-sky-400/50");
            gameState.modoAcao = null; 
            resetBtnAcoes(); 
            renderMap(); 
            updateUI(); 
            verificarTimerTurno(); 
        }

        function prepararTroca() {
            pararTimer();
            const p = getActivePlayer();
            
            const isTessara = p.char.id === 'tessara';
            const ignorarDist = isTessara || gameState.ignorarDistanciaTroca;
            if(!isTessara && p.acoes <= 0) return showToast("Sem Ações.", "fa-ban", "text-red-500");
            
            const aliados = gameState.players.filter(a => a.char.id !== p.char.id && (ignorarDist || (a.q === p.q && a.r === p.r)));
            if(aliados.length === 0) return showToast("Nenhum aliado disponível.", "fa-user-slash", "text-orange-400");
            
            document.getElementById('trade-target').innerHTML = aliados.map(a => `<option value="${a.char.id}">${a.char.name}</option>`).join('');
            const giveOpts = Object.entries(p.inv).filter(([k,v]) => v>0).map(([k,v]) => `<option value="${k}">${k.toUpperCase()} (Você tem ${v})</option>`).join('');
            document.getElementById('trade-give').innerHTML = giveOpts || `<option value="none">-- Vazio --</option>`;
            document.getElementById('trade-receive').innerHTML = `<option value="none">-- Apenas Doar --</option>` + Object.keys(p.inv).map(k => `<option value="${k}">${k.toUpperCase()}</option>`).join('');
            
            document.getElementById('modal-trade').classList.remove('hidden');
        }

        function confirmarTroca() {
            salvarEstado();
            const p = getActivePlayer();
            const alvoId = document.getElementById('trade-target').value;
            const darKey = document.getElementById('trade-give').value;
            const receberKey = document.getElementById('trade-receive').value;
            
            gameState.ignorarDistanciaTroca = false;
            const alvo = gameState.players.find(a => a.char.id === alvoId);
            
            if(darKey !== 'none') {
                if(p.inv[darKey] < 1) return showToast("Falta item para dar.", "fa-times", "text-red-500");
                p.inv[darKey]--; alvo.inv[darKey]++;
            }
            if(receberKey !== 'none') {
                if(alvo.inv[receberKey] < 1) return showToast(`${alvo.char.short} não tem ${receberKey}.`, "fa-times", "text-orange-500");
                alvo.inv[receberKey]--; p.inv[receberKey]++;
            }
            
            logCr(`Troca de recursos oficializada entre ${p.char.short} e ${alvo.char.short}.`, p);
            showToast("Troca Concluída!", "fa-handshake", "text-sky-400");
            document.getElementById('modal-trade').classList.add('hidden'); 
            
            if(p.char.id !== 'tessara') consumirAcao(); 
            else { p.passivaUsada = true; updateUI(); verificarTimerTurno(); }
        }

        function fecharModalTroca() { document.getElementById('modal-trade').classList.add('hidden'); verificarTimerTurno(); }

        function prepararPassiva() {
            pararTimer();
            const p = getActivePlayer();
            const hexAtual = mapData.get(`${p.q},${p.r}`);
            if(hexAtual.regionName === 'Encruzilhada') {
                showToast('Passiva inativa na Encruzilhada.', 'fa-ban', 'text-slate-400');
                verificarTimerTurno();
                return;
            }
            if(p.passivaUsada) return showToast('Passiva já utilizada.', 'fa-times', 'text-orange-400');
            
            if(p.char.passivaAsync) { p.char.passivaFn(p); } 
            else {
                document.getElementById('modal-passiva-title').innerText = p.char.passivaNome;
                document.getElementById('modal-passiva-desc').innerText = p.char.passivaDesc;
                document.getElementById('modal-passiva').classList.remove('hidden');
            }
        }
        function confirmarPassivaDireta() {
            salvarEstado();
            document.getElementById('modal-passiva').classList.add('hidden');
            const p = getActivePlayer();
            if(p.char.passivaFn(p)) { p.passivaUsada = true; logCr(`Passiva [${p.char.passivaNome}] ativada com sucesso.`, p); updateUI(); }
            verificarTimerTurno();
        }

        function usarPassivaNevoaSolo() {
            const p = getActivePlayer();
            const hexAtual = mapData.get(`${p.q},${p.r}`);
            if(hexAtual.nevoa === 0) return showToast('Nenhuma névoa neste bloco.', 'fa-ban', 'text-red-400');
            if(gameState.turn < p.lastSoloFogTurn + 2) return showToast('Em recarga.', 'fa-hourglass-half', 'text-orange-400');
            if(p.inv.luz < 1 || p.inv.fruto < 1) return showToast('Requer 1 Luz e 1 Fruto.', 'fa-times', 'text-red-500');

            salvarEstado();
            p.inv.luz--;
            p.inv.fruto--;
            p.lastSoloFogTurn = gameState.turn;
            hexAtual.nevoa = 0;
            
            showToast('Névoa Dissipada!', 'fa-wind', 'text-sky-300');
            logMecanica(`[Sobrevivência] ${p.char.name} sacrificou Luz e Fruto para desintegrar a névoa ao seu redor.`);
            renderMap();
            updateUI();
        }
        function cancelarPassiva() { document.getElementById('modal-passiva').classList.add('hidden'); verificarTimerTurno(); }

        let timerInterval = null;
        let timerLeft = 10;

        function verificarTimerTurno() {
            const p = getActivePlayer();
            const isEventOpen = !document.getElementById('modal-event').classList.contains('hidden');
            if(p.acoes <= 0 && !gameState.esperandoFim && gameState.timer === null && !isEventOpen) {
                const timerContainer = document.getElementById('global-timer');
                if(timerContainer) timerContainer.classList.remove('hidden');
                
                timerLeft = 10;
                const textEl = document.getElementById('timer-text');
                const circleEl = document.getElementById('timer-circle');
                
                if(textEl) textEl.innerText = timerLeft + 's';
                if(circleEl) circleEl.style.strokeDasharray = '100, 100';
                
                gameState.timer = true;
                timerInterval = setInterval(() => {
                    timerLeft--;
                    if(textEl) textEl.innerText = timerLeft + 's';
                    if(circleEl) circleEl.style.strokeDasharray = `${(timerLeft/10)*100}, 100`;
                    
                    if(timerLeft <= 0) {
                        pararTimer();
                        forcarFimTurno();
                    }
                }, 1000);
            }
        }
        function pararTimer() {
            if(timerInterval) { clearInterval(timerInterval); timerInterval = null; }
            gameState.timer = null;
            const timerContainer = document.getElementById('global-timer');
            if(timerContainer) timerContainer.classList.add('hidden');
        }

        function exibirCartaDeEvento(carta, playerAtivo, hex = null) {
            pararTimer(); 
            if(!carta) return;
            
            const eventDeckName = document.getElementById('event-deck-name');
            if(eventDeckName) {
                eventDeckName.innerText = `Deck de ${carta.tipo}`;
                eventDeckName.className = `text-xs uppercase tracking-widest mb-2 font-bold ${carta.tipo === 'Harmonia' ? 'text-green-400' : carta.tipo === 'Dissonância' ? 'text-orange-400' : 'text-red-500'}`;
            }
            const eventTitle = document.getElementById('event-title');
            if(eventTitle) eventTitle.innerText = carta.nome; 
            const eventDesc = document.getElementById('event-desc');
            if(eventDesc) eventDesc.innerText = carta.efeito;
            
            const defActs = document.getElementById('event-default-actions');
            const choices = document.getElementById('event-choices');
            logSistema(`Uma ${carta.tipo} foi revelada no mapa: ${carta.nome}.`);

            if(carta.dinamico === 'parasita') {
                carta.escolha = [];
                Object.keys(playerAtivo.inv).forEach(k => {
                    if(playerAtivo.inv[k] > 0) carta.escolha.push({ cost: { [k]: 1 }, text: `Prender 1 ${k.toUpperCase()}` });
                });
            } else if(carta.dinamico === 'erosao') {
                let maisRico = playerAtivo; let maxCount = -1;
                gameState.players.forEach(p => { let t = Object.values(p.inv).reduce((a,b)=>a+b,0); if(t > maxCount) { maxCount = t; maisRico = p; } });
                carta.escolha = [];
                if(maisRico.inv.semente > 0) carta.escolha.push({ customP: maisRico, cost: { semente: 1 }, text: `(${maisRico.char.short}) Descartar Semente` });
                if(maisRico.inv.luz > 0) carta.escolha.push({ customP: maisRico, cost: { luz: 1 }, text: `(${maisRico.char.short}) Descartar Luz` });
            } else if(carta.dinamico === 'sobrecarga') {
                const exaustoExist = gameState.players.some(p => p.status.exausto);
                if(exaustoExist) {
                    carta.acao = () => { avancarEsquecimento(1); showToast("Trilha Avançou!", "fa-skull", "text-red-500"); };
                } else {
                    carta.escolha = gameState.players.map(p => ({ customP: p, ferido: false, exausto: true, text: `Exaurir ${p.char.name}` }));
                }
            } else if(carta.dinamico === 'bruma') {
                carta.escolha = gameState.players.map(p => ({ brumaTarget: p, text: `Afetar ${p.char.name}` }));
            }

            if(carta.escolha && carta.escolha.length > 0) {
                if(defActs) defActs.classList.add('hidden');
                if(choices) { choices.classList.remove('hidden'); choices.innerHTML = ''; }
                const closeBtn = document.getElementById('event-close-btn');
                if(closeBtn) closeBtn.classList.add('hidden');
                
                let podePagarAlgum = false;
                carta.escolha.forEach(opt => {
                    let pAlvo = opt.customP || playerAtivo;
                    let canAfford = true;
                    if(opt.cost) { for(let k in opt.cost) if(pAlvo.inv[k] < opt.cost[k]) canAfford = false; }
                    if(canAfford) podePagarAlgum = true;
                    
                    const b = document.createElement('button');
                    b.className = `w-full px-4 py-3 rounded font-bold text-xs shadow border text-left ${canAfford ? 'bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-600' : 'bg-zinc-900 text-zinc-600 border-zinc-800 opacity-50 cursor-not-allowed'}`;
                    b.innerHTML = `<i class="${canAfford ? 'fas fa-arrow-right text-sky-400 mr-2' : 'fas fa-lock text-red-500 mr-2'}"></i> ${opt.text}`;
                    b.onclick = () => {
                        if(!canAfford) return showToast("Falta Recurso", "fa-times", "text-red-500");
                        if(opt.cost) { for(let k in opt.cost) pAlvo.inv[k] -= opt.cost[k]; }
                        if(opt.ferido) { pAlvo.status.ferido = true; showToast("Ferido!", "fa-tint", "text-red-500"); }
                        if(opt.exausto) { pAlvo.status.exausto = true; showToast("Exausto!", "fa-battery-empty", "text-orange-500"); }
                        if(opt.brumaTarget) {
                            const h = mapData.get(`${opt.brumaTarget.q},${opt.brumaTarget.r}`);
                            if(h) {
                                if(h.protegidoNevoa) {
                                    showToast("Região Protegida!", "fa-shield-alt", "text-sky-300");
                                    logMecanica(`Bruma dissipada pelo escudo em ${opt.brumaTarget.char.short}.`);
                                } else {
                                    if(h.nevoa > 0) { opt.brumaTarget.status.ferido = true; showToast(`${opt.brumaTarget.char.short} Ferido!`, "fa-tint", "text-red-500"); }
                                    else { h.nevoa++; showToast(`Névoa em ${opt.brumaTarget.char.short}`, "fa-cloud", "text-slate-400"); }
                                }
                            }
                        }
                        logMecanica(`Efeito mitigado. Paga a taxa: ${opt.text}.`);
                        if(carta.keepOpen) {
                            if(carta.onResolve) carta.onResolve();
                        } else {
                            if(carta.onResolve) { carta.onResolve(); } 
                            fecharModalEvento();
                        }
                        updateUI();
                    };
                    if(choices) choices.appendChild(b);
                });
                
                if(!podePagarAlgum) {
                    const bf = document.createElement('button');
                    bf.className = "w-full px-4 py-3 bg-red-900 text-red-200 font-bold rounded mt-2 hover:bg-red-800 transition";
                    bf.innerText = carta.fallback ? "Aceitar Consequência por Falta de Recursos" : "Nenhuma ação possível (Ignorar)";
                    bf.onclick = () => {
                        if(carta.fallback) carta.fallback(playerAtivo, hex);
                        if(!carta.keepOpen) fecharModalEvento();
                        updateUI();
                    };
                    if(choices) choices.appendChild(bf);
                }
            } else if(carta.acao) {
                if(defActs) defActs.classList.remove('hidden');
                if(choices) choices.classList.add('hidden');
                const closeBtn = document.getElementById('event-close-btn');
                if(closeBtn) closeBtn.classList.remove('hidden'); 
                if(carta.acao) { try {carta.acao(playerAtivo, hex);} catch(e){} }
            }
            const modalEvent = document.getElementById('modal-event');
            if(modalEvent) modalEvent.classList.remove('hidden');
            renderMap(); updateUI();
        }

        function fecharModalEvento() { const modalEvent = document.getElementById('modal-event'); if(modalEvent) modalEvent.classList.add('hidden'); if(gameState.esperandoFim) { gameState.esperandoFim = false; iniciarTurno(); } else { verificarTimerTurno(); } }

        function comprarCartaAleatoria(player) {
            if(player.deck.length === 0) return;
            const rndIdx = Math.floor(Math.random() * player.deck.length);
            const card = player.deck.splice(rndIdx, 1)[0];
            player.hand.push(card);
        }

        function iniciarTurno() {
            pararTimer();
            const p = getActivePlayer();
            p.acoes = p.status.ferido ? 1 : p.acoesMax; p.passivaUsada = false; p.habilidadeUsada = false;
            
            p.startedTurnFerido = p.status.ferido;
            p.startedTurnExausto = p.status.exausto;
            
            const elion = gameState.players.find(pl => pl.char.id === 'elion');
            if (elion && elion !== p && elion.q === p.q && elion.r === p.r) {
                p.acoes++; showToast("Aura de Elion: +1 Ação Livre", "fa-wind", "text-emerald-400"); logMecanica(`Bônus Passivo [Canção do Zelo]: ${p.char.name} recebeu +1 Ação por estar ao lado de Elion.`);
            }

            document.getElementById('ui-turn').innerText = `${gameState.turn}`;
            
            mapData.forEach(hex => {
                if(hex.resourceTokens && hex.resourceTokens.length > 0) {
                    hex.resourceTokens.forEach(token => {
                        if(token.tipo === 'semente' && token.plantedBy === p.id) {
                            const recursosAleatorios = ['fruto', 'luz', 'chave', 'esperanca', 'sacrificio'];
                            token.tipo = recursosAleatorios[Math.floor(Math.random() * recursosAleatorios.length)];
                            token.hidden = false;
                            delete token.plantedBy;
                            logSistema(`A semente plantada por ${p.char.name} germinou em um(a) ${token.tipo.toUpperCase()}!`, 'text-emerald-400');
                            showToast("Semente Germinou!", "fa-leaf", "text-emerald-400");
                        }
                    });
                }
            });

            const hexAtual = mapData.get(`${p.q},${p.r}`);
            tentarColheita(p, hexAtual, true, () => {
                logSistema(`Turno de ${p.char.name} iniciado.`);
                resetBtnAcoes(); renderMap(); updateUI(); switchDockTab(null, 'acoes', 'Ações de Turno'); verificarTimerTurno();
            });
        }

        function tentarColheita(p, hexAtual, isInicioTurno, callback) {
            if (!hexAtual || !hexAtual.resourceTokens || hexAtual.resourceTokens.length === 0) return callback();
            
            const harvestable = hexAtual.resourceTokens.filter(t => !t.plantedBy);
            if (harvestable.length === 0) return callback();

            if (isInicioTurno) {
                const hexDiv = document.getElementById(`hex-${p.q},${p.r}`);
                if(hexDiv) {
                    const tokenImgs = hexDiv.querySelectorAll('.planted-token img');
                    tokenImgs.forEach(img => {
                        if(img.src.includes('token_resource_verso')) return;
                        img.classList.remove('token-drop-animate');
                        img.classList.add('token-spin-harvest');
                        setTimeout(() => {
                            img.classList.remove('token-spin-harvest');
                            img.classList.add('token-harvest-pop');
                        }, 1000);
                    });
                }
                
                setTimeout(() => {
                    coletarItensReais(p, hexAtual, harvestable);
                    callback();
                }, 1600);
            } else {
                coletarItensReais(p, hexAtual, harvestable);
                callback();
            }
        }

        function coletarItensReais(p, hexAtual, harvestable) {
            const playersOnHex = gameState.players.filter(pl => pl.q === p.q && pl.r === p.r);
            harvestable.forEach(token => {
                if (playersOnHex.length === 1) {
                    p.inv[token.tipo]++;
                    showToast(`Colheita Automática: +1 ${token.tipo.toUpperCase()}`, "fa-leaf", "text-green-400");
                    logMecanica(`${p.char.name} estava sozinho na região e colheu o token de ${token.tipo}.`);
                } else if (playersOnHex.length >= 2) {
                    const outro = playersOnHex.find(pl => pl.id !== p.id);
                    outro.inv[token.tipo]++;
                    showToast(`Colheita de ${p.char.short} doada para ${outro.char.short}`, "fa-gift", "text-emerald-400");
                    logMecanica(`${p.char.name} dividiu a região, então a colheita foi parar no inventário de ${outro.char.name}.`);
                }
            });
            hexAtual.resourceTokens = hexAtual.resourceTokens.filter(t => t.plantedBy); 
            renderMap();
            updateUI();
        }

        function forcarFimTurno() { pararTimer(); encerrarTurno(); }

        function verificarRegrasFimTurno(player, onComplete) {
            const hexAtual = mapData.get(`${player.q},${player.r}`);
            if(hexAtual && hexAtual.nevoa >= 2 && !player.status.exausto) {
                player.status.exausto = true;
                showToast("Exausto (Névoa Densa)", "fa-battery-empty", "text-orange-500");
                logMecanica(`${player.char.name} encerrou o turno em névoa densa (2+) e ficou Exausto.`);
            }
            
            let totalRes = Object.values(player.inv).reduce((a,b)=>a+b,0);
            const hasPocket = player.hand.some(c => c.nome === 'Pocket');
            
            if (player.status.exausto && !hasPocket) {
                if (player._exaustaoDescartesPendentes === undefined) {
                    if (totalRes > 1) player._exaustaoDescartesPendentes = Math.floor(totalRes / 2);
                    else player._exaustaoDescartesPendentes = 0;
                }
                
                if (player._exaustaoDescartesPendentes > 0) {
                    let cartaDescarte = { 
                        tipo: 'Dissonância', 
                        nome: 'Sobrecarga: ' + player.char.name, 
                        efeito: `Devido à Exaustão, ${player.char.name} deve descartar METADE de seus recursos. \n(Restam descartar: ${player._exaustaoDescartesPendentes})`, 
                        dinamico: 'sobrecarga_inventario',
                        keepOpen: true
                    };
                    cartaDescarte.escolha = [];
                    Object.keys(player.inv).forEach(k => {
                        if(player.inv[k] > 0) cartaDescarte.escolha.push({ cost: { [k]: 1 }, text: `Descartar 1 ${k.toUpperCase()} (Possui: ${player.inv[k]})` });
                    });
                    
                    cartaDescarte.onResolve = () => {
                        player._exaustaoDescartesPendentes--;
                        if (player._exaustaoDescartesPendentes <= 0) {
                            const modalEvent = document.getElementById('modal-event');
                            if (modalEvent) modalEvent.classList.add('hidden');
                        }
                        verificarRegrasFimTurno(player, onComplete);
                    };
                    cartaDescarte.fallback = cartaDescarte.onResolve;
                    
                    exibirCartaDeEvento(cartaDescarte, player);
                    return;
                } else {
                    delete player._exaustaoDescartesPendentes;
                }
            } else if (player.status.exausto && hasPocket) {
                if (totalRes > 2 && !player._pocketAlertado) {
                    player._pocketAlertado = true;
                    logMecanica(`Anomalia de Pocket suprimiu a Sobrecarga de Inventário!`);
                    showToast("Exaustão Mitigada", "fa-shield-alt", "text-sky-300");
                }
            }
            
            let numAtivas = player.hand.filter(c => !c.isItem).length;
            while(numAtivas < 2 && player.deck.length > 0) {
                comprarCartaAleatoria(player);
                numAtivas++;
            }
            player.habilidadeUsada = false;
            
            if (player.startedTurnFerido) {
                player.status.ferido = false;
                player.startedTurnFerido = false;
                logSistema(`${player.char.name} se recuperou do estado Ferido.`, 'text-sky-300');
            }
            if (player.startedTurnExausto) {
                player.status.exausto = false;
                player.startedTurnExausto = false;
                logSistema(`${player.char.name} descansou e não está mais Exausto.`, 'text-sky-300');
            }
            
            onComplete();
        }

        function encerrarTurno() {
            pararTimer();
            verificarRegrasFimTurno(getActivePlayer(), () => {
                logCr(`Turno de ${getActivePlayer().char.short} encerrado.`);
                
                let isFimDeCiclo = false;
                gameState.currentPlayerIndex++;
                if(gameState.currentPlayerIndex >= gameState.players.length) {
                    gameState.currentPlayerIndex = 0; 
                    gameState.turn++; 
                    isFimDeCiclo = true;
                    logSistema(`=== FIM DO CICLO ===`, 'text-fuchsia-500 font-bold');
                }
                
                gameState.esperandoFim = true;
                const modalInterf = document.getElementById('modal-interference');
                
                if(gameState.interferenciaProtegida) {
                    gameState.interferenciaProtegida = false;
                    logSistema('A Ameaça deste turno foi bloqueada e ignorada!', 'text-sky-400 font-bold');
                    gameState.esperandoFim = false; 
                    iniciarTurno();
                } else {
                    if (isFimDeCiclo) {
                        avancarEsquecimento(1);
                    }
                    gameState.cartaInterfAtiva = getCartaInterferencia();
                    if(gameState.cartaInterfAtiva) {
                        if(gameState.cartaInterfAtiva.dinamico) {
                            exibirCartaDeEvento(gameState.cartaInterfAtiva, getActivePlayer());
                        } else {
                            document.getElementById('interf-title').innerText = gameState.cartaInterfAtiva.nome;
                            document.getElementById('interf-desc').innerText = gameState.cartaInterfAtiva.efeito;
                            modalInterf.classList.remove('hidden');
                        }
                    } else { gameState.esperandoFim = false; iniciarTurno(); }
                }
            });
        }

        function aceitarDestinoInterferencia() {
            document.getElementById('modal-interference').classList.add('hidden');
            if(gameState.cartaInterfAtiva) { logMecanica(`Fase da Ameaça Resolvida: [${gameState.cartaInterfAtiva.nome}].`); gameState.cartaInterfAtiva.acao(); }
            gameState.esperandoFim = false; setTimeout(iniciarTurno, 800);
        }

        function avancarEsquecimento(qtd) {
            gameState.oblivionTrack = Math.max(0, Math.min(gameState.maxOblivion, gameState.oblivionTrack + qtd));
            if(gameState.oblivionTrack >= gameState.maxOblivion) { 
                logSistema('DERROTA ABSOLUTA! O Vazio consumiu Nexion.', 'text-red-600 font-black text-xl'); 
                gameState.players.forEach(p=>p.acoes=0); 
                pararTimer(); 
                gameState.gameEnded = true;
                setTimeout(() => {
                    document.getElementById('screen-defeat').classList.remove('hidden');
                    document.getElementById('screen-defeat').classList.add('flex');
                }, 1500);
            }
            updateUI();
        }

        function abrirModalSkill(idx) {
            pararTimer();
            const p = getActivePlayer(); const c = p.hand[idx];
            const hexAtual = mapData.get(`${p.q},${p.r}`);
            if(hexAtual.regionName === 'Encruzilhada') {
                showToast('Habilidades inativas na Encruzilhada.', 'fa-ban', 'text-slate-400');
                verificarTimerTurno();
                return;
            }
            document.getElementById('skill-title').innerText = c.nome;
            document.getElementById('skill-cost').innerText = c.custoStr;
            document.getElementById('skill-desc').innerText = c.efeito;
            
            const cor = p.char.themeColor;
            document.getElementById('skill-viewer').style.borderColor = cor;
            document.getElementById('skill-glow-bg').style.background = `linear-gradient(to bottom right, ${cor}, rgba(0,0,0,0))`;
            document.getElementById('skill-icon-container').style.color = cor;
            document.getElementById('skill-icon-container').style.borderColor = cor;
            document.getElementById('skill-icon-container').style.boxShadow = `0 0 15px ${cor}80`;
            document.getElementById('skill-desc-accent').style.backgroundColor = cor;
            document.getElementById('skill-desc-accent').style.boxShadow = `0 0 10px ${cor}80`;
            
            const btn = document.getElementById('btn-use-skill');
            const canPlay = Object.keys(c.req).every(k => (p.inv[k] + (p.hasPocket ? p.pocket[k] : 0)) >= c.req[k]) && p.acoes >= c.acao && (!p.status.exausto || c.isItem) && !(p.habilidadeUsada && !c.isItem);
            
            if(hexAtual.vortice && !c.isItem) {
                btn.className = "action-btn-premium bg-purple-900 text-purple-300 px-6 py-4 rounded-lg font-black w-full uppercase tracking-[0.2em] text-xs cursor-not-allowed border border-purple-700 shadow-lg";
                btn.innerText = "Supressão: Vórtice de Estática";
                btn.onclick = null;
            } else if(!canPlay) {
                btn.className = "action-btn-premium bg-zinc-800 text-zinc-500 px-6 py-4 rounded-lg font-black w-full uppercase tracking-[0.2em] text-xs cursor-not-allowed border border-zinc-700 shadow-lg";
                if(p.habilidadeUsada && !c.isItem) btn.innerText = "Limite de 1 Habilidade Ativa por Turno";
                else btn.innerText = "Recursos ou Ações Insuficientes"; 
                btn.onclick = null;
            } else {
                btn.className = "action-btn-premium bg-sky-600 hover:bg-sky-500 text-white px-6 py-4 rounded-lg font-black w-full uppercase tracking-[0.2em] text-xs shadow-[0_0_20px_rgba(14,165,233,0.4)] transition hover:scale-[1.02] cursor-pointer";
                btn.innerText = "Utilizar Habilidade";
                btn.onclick = () => {
                    if (c.needsTarget) {
                        document.getElementById('modal-skill').classList.add('hidden');
                        abrirSelecaoAlvo(c.nome, "Selecione o alvo da habilidade.", c.targetFilter, (alvo) => {
                            salvarEstado();
                            if(!c.isItem) p.habilidadeUsada = true;
                            if(c.acao > 0) { p.acoes -= c.acao; showToast(`-${c.acao} Ação`, "fa-bolt", "text-sky-400 border-sky-400/50"); } 
                            for(let k in c.req) gastarRecurso(p, k, c.req[k]);
                            c.onUse(p, alvo); 
                            const usedCard = p.hand.splice(idx, 1)[0];
                            if(!usedCard.isItem) p.deck.push(usedCard);
                            if(p.hand.filter(card => !card.isItem).length === 0) {
                                comprarCartaAleatoria(p);
                                comprarCartaAleatoria(p);
                                showToast("Novas Habilidades", "fa-layer-group", "text-cyan-400");
                                logCr(`${p.char.name} comprou 2 novas habilidades.`, p);
                            }
                            resetBtnAcoes(); gameState.modoAcao = null; updateUI(); verificarTimerTurno();
                        });
                    } else {
                        salvarEstado();
                        if(!c.isItem) p.habilidadeUsada = true;
                        if(c.acao > 0) { p.acoes -= c.acao; showToast(`-${c.acao} Ação`, "fa-bolt", "text-sky-400 border-sky-400/50"); } 
                        for(let k in c.req) gastarRecurso(p, k, c.req[k]);
                        document.getElementById('modal-skill').classList.remove('hidden');
                        let previousModo = gameState.modoAcao;
                        if (c.onUse) { c.onUse(p); } else { showToast(`${c.nome} ativada!`, 'fa-bolt', 'text-sky-400'); logCr(`Ativou a Habilidade: ${c.nome}.`, p); }
                        const usedCard = p.hand.splice(idx, 1)[0];
                        if(!usedCard.isItem) p.deck.push(usedCard);
                        if(p.hand.filter(card => !card.isItem).length === 0) {
                            comprarCartaAleatoria(p);
                            comprarCartaAleatoria(p);
                            showToast("Novas Habilidades", "fa-layer-group", "text-cyan-400");
                            logCr(`${p.char.name} comprou 2 novas habilidades.`, p);
                        }
                        resetBtnAcoes(); 
                        if(gameState.modoAcao === previousModo) gameState.modoAcao = null; 
                        updateUI(); verificarTimerTurno();
                    }
                };
            }
            document.getElementById('modal-skill').classList.remove('hidden');
        }
        function fecharModalSkill() { document.getElementById('modal-skill').classList.add('hidden'); verificarTimerTurno(); }

        function updateUI() {
            if(gameState.players.length === 0) return; const p = getActivePlayer();
            
            document.getElementById('top-char-name').innerText = p.char.name;
            document.getElementById('top-oblivion-count').innerText = `${gameState.oblivionTrack}/${gameState.maxOblivion}`;
            document.getElementById('ui-turn').innerText = `${gameState.turn}`;
            
            const uiTurnGlobal = document.getElementById('ui-turn-global');
            if(uiTurnGlobal) uiTurnGlobal.innerText = `${gameState.turn}`;

            const uiNexosCount = document.getElementById('ui-nexos-count');
            if(uiNexosCount) uiNexosCount.innerText = `${gameState.nexosSelados}/4`;

            const nexosIcons = document.getElementById('ui-nexos-icons');
            if(nexosIcons) {
                const iconDivs = nexosIcons.children;
                for(let i = 0; i < 4; i++) {
                    if (i < gameState.nexosSelados) {
                        iconDivs[i].className = "w-full h-8 rounded border border-sky-400/50 bg-sky-900/30 flex items-center justify-center text-sky-400 transition-all shadow-[0_0_10px_rgba(56,189,248,0.5)]";
                    } else {
                        iconDivs[i].className = "w-full h-8 rounded border border-slate-700 bg-slate-900 flex items-center justify-center text-slate-600 transition-all";
                    }
                }
            }

            const topActions = document.getElementById('top-action-points');
            const totalToRender = Math.max(p.acoes, p.acoesMax);
            if(topActions.children.length !== totalToRender) {
                topActions.innerHTML = '';
                for(let i=0; i<totalToRender; i++) {
                    topActions.innerHTML += `<i class="fas fa-bolt action-bolt"></i>`;
                }
            }
            Array.from(topActions.children).forEach((child, i) => {
                child.className = `fas fa-bolt action-bolt ${i<p.acoes ? 'active' : 'spent'}`;
            });
            document.getElementById('st-ferido').classList.toggle('hidden', !p.status.ferido);
            document.getElementById('st-exausto').classList.toggle('hidden', !p.status.exausto);
            document.getElementById('top-oblivion-count').innerText = `${gameState.oblivionTrack}/${gameState.maxOblivion}`;
            
            let topOblivion = document.getElementById('top-oblivion-track');
            topOblivion.innerHTML = '';
            for(let i=1; i<=gameState.maxOblivion; i++) {
                let statusClass = '';
                if(i <= gameState.oblivionTrack) {
                    let percent = i / gameState.maxOblivion;
                    if(percent < 0.4) statusClass = 'filled-low';
                    else if(percent < 0.75) statusClass = 'filled-med';
                    else if(percent < 0.9) statusClass = 'filled-high';
                    else statusClass = 'filled-critical';
                }
                topOblivion.innerHTML += `<div class="oblivion-slot-global ${statusClass}"></div>`;
            }

            const oUi = document.getElementById('turn-order-ui'); oUi.innerHTML = '';
            gameState.players.forEach((op, i) => oUi.innerHTML += `<div class="${op.char.bg} w-7 h-7 rounded-full flex items-center justify-center text-[10px] text-white font-bold border border-white/20 shadow-sm transition-all ${i === gameState.currentPlayerIndex ? 'ring-2 ring-white scale-125 shadow-[0_0_15px_currentColor] z-10' : 'opacity-40'}">${op.char.short}</div>`);

            Object.keys(p.inv).forEach(k => {
                const el = document.getElementById(`inv-${k}`);
                if(el) el.innerText = p.inv[k];
            });
            
            updateCoopHUD();
            updateDockUI(p);

            const hUi = document.getElementById('hand-ui');
            if (hUi) hUi.innerHTML = '';
            
            if(typeof window.handZoomLevel === 'undefined') {
                window.handZoomLevel = 1.0;
                window.changeHandZoom = function(delta) {
                    window.handZoomLevel = Math.max(0.5, Math.min(2.5, window.handZoomLevel + delta));
                    document.documentElement.style.setProperty('--hand-zoom', window.handZoomLevel);
                };
                window.resetHandZoom = function() {
                    window.handZoomLevel = 1.0;
                    document.documentElement.style.setProperty('--hand-zoom', window.handZoomLevel);
                };
            }

            function renderCardHTML(title, subtitleType, costStr, desc, bgGradient, imageOverride = null) {
                if (imageOverride) {
                    return `
                    <div class="relative aspect-[57/88] rounded-xl overflow-hidden shadow-[0_15px_30px_rgba(0,0,0,0.8)] transition-all duration-300 transform group-hover:-translate-y-4 flex flex-col select-none border-2 border-transparent hover:border-sky-400 z-10 hover:z-50" style="width: calc(200px * var(--hand-zoom, 1)); flex-shrink: 0;">
                        <img src="${imageOverride}" class="absolute inset-0 w-full h-full object-cover">
                    </div>
                    `;
                }

                const formattedDesc = desc
                    .replace(/Semente(s)?/gi, '<span class="text-green-400 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">🌿 Semente$1</span>')
                    .replace(/Fruto(s)?/gi, '<span class="text-purple-400 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">🍇 Fruto$1</span>')
                    .replace(/Esperança(s)?/gi, '<span class="text-yellow-400 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">🌟 Esperança$1</span>')
                    .replace(/Chave(s)?/gi, '<span class="text-zinc-300 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">🔑 Chave$1</span>')
                    .replace(/Luz/gi, '<span class="text-amber-300 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">🔆 Luz</span>')
                    .replace(/Sacrifício(s)?/gi, '<span class="text-red-500 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">❤️🔥 Sacrifício$1</span>')
                    .replace(/Ação/gi, '<span class="text-sky-300 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">⚡ Ação</span>')
                    .replace(/Ações/gi, '<span class="text-sky-300 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">⚡ Ações</span>');
                    
                const isItem = subtitleType.includes('Item');
                const borderGlow = isItem ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.5)]' : 'border-transparent hover:border-sky-400';
                const subtitleColor = isItem ? 'text-amber-300' : 'text-zinc-300';

                return `
                <div class="relative aspect-[57/88] rounded-xl overflow-hidden shadow-[0_15px_30px_rgba(0,0,0,0.8)] transition-all duration-300 transform group-hover:-translate-y-4 flex flex-col font-sans select-none border-2 z-10 hover:z-50 ${borderGlow}" style="width: calc(200px * var(--hand-zoom, 1)); container-type: inline-size; flex-shrink: 0;">
                    <!-- ARTE ORIGINAL EDITED -->
                    <img src="assets/cards/card_template_v2_edited.png" class="absolute inset-0 w-full h-full object-cover">
                    
                    <div class="absolute inset-0 z-10 flex flex-col">
                        
                        <!-- Campo 1: Título (Quadro Superior Verde) -->
                        <div class="absolute top-[6.5%] left-[16%] right-[16%] h-[10%] flex flex-col items-center justify-center text-center px-0.5">
                            <h2 class="font-cinzel font-black ${isItem ? 'text-amber-200' : 'text-zinc-50'} leading-tight uppercase tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,1)] w-full text-balance" style="font-size: min(12px, 8cqw); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${title}</h2>
                        </div>

                        <!-- Campo 2: Subtítulo (Fita Prata) -->
                        <div class="absolute top-[17%] left-[22%] right-[22%] h-[6%] flex justify-center items-center gap-1">
                            <span class="text-[6.5px] font-extrabold ${subtitleColor} uppercase tracking-[0.25em] drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">${subtitleType}</span>
                            ${costStr ? `<span class="text-[7.5px] font-black text-sky-400 drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">${costStr}</span>` : ''}
                        </div>
                        
                        <!-- Campo 3: Efeito (Pergaminho Escuro) -->
                        <div class="absolute top-[28%] bottom-[14%] left-[20%] right-[20%] flex flex-col justify-center items-center text-center">
                            <p class="text-[9px] text-zinc-100 leading-snug font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,1)] text-balance" style="font-size: min(9px, 6.5cqw);">
                                ${formattedDesc}
                            </p>
                        </div>
                        
                    </div>
                </div>
                `;
            }

            const charNameRaw = p.char.id;
            const allCardEls = [];
            
            const passCard = document.createElement('div');
            passCard.className = `group cursor-pointer ${p.passivaUsada ? 'opacity-50 cursor-not-allowed grayscale' : ''}`;
            passCard.innerHTML = renderCardHTML(p.char.passivaNome, 'Habilidade Passiva', null, p.char.passivaDesc, p.char.color, p.char.passivaImage);
            passCard.onclick = () => { if(!p.passivaUsada) prepararPassiva(); };
            hUi.appendChild(passCard);
            allCardEls.push(passCard);

            if (gameState.matchMode === 'solo_balanceado' || gameState.players.length === 1) {
                const onCooldown = gameState.turn < p.lastSoloFogTurn + 2;
                const soloPassCard = document.createElement('div');
                soloPassCard.className = `group cursor-pointer ${onCooldown ? 'opacity-50 cursor-not-allowed grayscale' : ''}`;
                soloPassCard.innerHTML = renderCardHTML('Sobrevivência na Bruma', 'Habilidade Solo', '1Luz+1Fru', 'Livre: Zera a névoa do bloco atual. Recarga: 2 Turnos.', 'from-yellow-900 to-slate-900', 'assets/deck-solo1.png');
                soloPassCard.onclick = () => { if(!onCooldown) usarPassivaNevoaSolo(); };
                hUi.appendChild(soloPassCard);
                allCardEls.push(soloPassCard);
            }

            p.hand.forEach((c, i) => {
                const canPlay = Object.keys(c.req).every(k => (p.inv[k] + (p.hasPocket ? p.pocket[k] : 0)) >= c.req[k]) && p.acoes >= c.acao && (!p.status.exausto || c.isItem) && !(p.habilidadeUsada && !c.isItem);
                
                const bgGrad = c.originalOwner ? PERSONAGENS.find(px=>px.id===c.originalOwner)?.color || p.char.color : p.char.color;
                
                const cardDiv = document.createElement('div'); 
                cardDiv.className = `group cursor-pointer ${!canPlay ? 'opacity-50 grayscale' : ''}`;
                cardDiv.innerHTML = renderCardHTML(c.nome, c.isItem ? 'Item / Suporte' : 'Habilidade Ativa', c.custoStr, c.desc, bgGrad, c.image);
                cardDiv.onclick = () => abrirModalSkill(i); 
                hUi.appendChild(cardDiv);
                allCardEls.push(cardDiv);
            });
            
            const totalCards = allCardEls.length;
            const isMobile = window.innerWidth < 1024;
            
            const btnPrev = document.getElementById('btn-fan-prev');
            const btnNext = document.getElementById('btn-fan-next');
            const btnViewAll = document.getElementById('btn-view-all-cards');
            
            if (window.currentMobileCardIndex === undefined) window.currentMobileCardIndex = 0;
            if (window.currentMobileCardIndex >= totalCards) window.currentMobileCardIndex = Math.max(0, totalCards - 1);
            
            // Botões de navegação globais
            if (totalCards > 1) {
                if(btnPrev) btnPrev.classList.remove('hidden');
                if(btnNext) btnNext.classList.remove('hidden');
            } else {
                if(btnPrev) btnPrev.classList.add('hidden');
                if(btnNext) btnNext.classList.add('hidden');
            }
            
            const fanControls = document.getElementById('fan-controls-container');
            
            if(isMobile) {
                if(fanControls) {
                    if(totalCards > 0) fanControls.classList.remove('hidden');
                    else fanControls.classList.add('hidden');
                }
                
                allCardEls.forEach((el, index) => {
                    el.classList.add('absolute', 'bottom-0', 'left-1/2');
                    el.style.transformOrigin = 'bottom center';
                    const scale = window.mobileCardScale || 1.0;
                    el.style.transform = `translateX(-50%) scale(${scale})`;
                    el.style.transition = 'none'; // Sem animação no celular
                    el.style.zIndex = 10;
                    
                    if (index === window.currentMobileCardIndex) {
                        el.style.display = 'block';
                    } else {
                        el.style.display = 'none';
                    }
                });
            } else {
                if(fanControls) fanControls.classList.add('hidden'); // Sem botão no desktop
                
                const angleStep = 6;
                
                allCardEls.forEach((el, index) => {
                    const relativeIndex = index - window.currentMobileCardIndex;
                    const angle = relativeIndex * angleStep;
                    const yOffset = Math.abs(angle) * 1.5;
                    const isSelected = index === window.currentMobileCardIndex;
                    
                    el.classList.add('absolute', 'bottom-0', 'left-1/2');
                    el.style.transformOrigin = 'bottom center';
                    el.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
                    el.style.display = 'block';
                    
                    if (isSelected) {
                        el.style.transform = `translateX(-50%) rotate(0deg) translateY(-25px) scale(1.05)`;
                        el.style.zIndex = 100;
                    } else {
                        el.style.transform = `translateX(-50%) rotate(${angle}deg) translateY(${yOffset}px) scale(1)`;
                        el.style.zIndex = 50 - Math.abs(relativeIndex);
                    }
                    
                    // Hover dinâmico
                    el.addEventListener('mouseenter', () => {
                        if (window.currentMobileCardIndex !== index) {
                            el.style.transform = `translateX(-50%) rotate(${angle}deg) translateY(${yOffset - 30}px) scale(1.1)`;
                            el.style.zIndex = 110;
                        }
                    });
                    el.addEventListener('mouseleave', () => {
                        if (window.currentMobileCardIndex !== index) {
                            el.style.transform = `translateX(-50%) rotate(${angle}deg) translateY(${yOffset}px) scale(1)`;
                            el.style.zIndex = 50 - Math.abs(relativeIndex);
                        }
                    });
                });
            }
        }
        
        window.changeMobileCard = function(dir) {
            const hUi = document.getElementById('hand-ui');
            if(!hUi) return;
            const totalCards = hUi.children.length;
            if(totalCards === 0) return;
            
            if (window.currentMobileCardIndex === undefined) window.currentMobileCardIndex = 0;
            window.currentMobileCardIndex += dir;
            if(window.currentMobileCardIndex < 0) window.currentMobileCardIndex = totalCards - 1;
            if(window.currentMobileCardIndex >= totalCards) window.currentMobileCardIndex = 0;
            
            updateUI(); // re-render to apply classes
        }

        window.toggleViewAllCards = function() {
            const modal = document.getElementById('modal-all-cards');
            if(!modal) return;
            
            if(modal.classList.contains('hidden')) {
                modal.classList.remove('hidden');
                setTimeout(() => modal.classList.remove('opacity-0'), 10);
                
                // Populate grid
                const grid = document.getElementById('all-cards-grid');
                if(grid) {
                    const hUi = document.getElementById('hand-ui');
                    if(hUi) {
                        // Clone cards from hand-ui to strip absolute positioning
                        grid.innerHTML = '';
                        Array.from(hUi.children).forEach(child => {
                            const clone = child.cloneNode(true);
                            clone.className = clone.className.replace(/absolute|bottom-0|left-1\/2/g, '').trim();
                            clone.style = ''; // remove inline transforms
                            clone.style.width = '100%';
                            // Fix scale to fit grid
                            const innerDiv = clone.querySelector('div[style*="width: calc(200px"]');
                            if (innerDiv) {
                                innerDiv.style.width = '100%';
                                innerDiv.style.height = 'auto';
                            }
                            // ensure onclick works
                            clone.onclick = child.onclick;
                            grid.appendChild(clone);
                        });
                    }
                }
            } else {
                modal.classList.add('opacity-0');
                setTimeout(() => modal.classList.add('hidden'), 300);
            }
        }
        function updateCoopHUD() {
            const container = document.getElementById('coop-hud-container');
            if(!container || gameState.players.length === 0) return;
            
            container.innerHTML = '';
            
            gameState.players.forEach(p => {
                const hudItem = document.createElement('div');
                hudItem.className = 'group relative flex items-center gap-2 pointer-events-auto';
                
                // Botão de avatar
                hudItem.innerHTML = `
                    <div class="${p.char.bg} w-10 h-10 rounded-full flex items-center justify-center text-white font-bold border-2 ${p.status.ferido ? 'border-red-500' : (p.status.exausto ? 'border-orange-500' : 'border-slate-700')} shadow-lg cursor-pointer hover:scale-110 transition-transform relative z-10">
                        ${p.char.short}
                        ${p.status.ferido ? '<div class="absolute -top-1 -right-1 bg-red-600 w-4 h-4 rounded-full flex items-center justify-center text-[8px]"><i class="fas fa-tint"></i></div>' : ''}
                        ${p.status.exausto ? '<div class="absolute -bottom-1 -right-1 bg-orange-600 w-4 h-4 rounded-full flex items-center justify-center text-[8px]"><i class="fas fa-battery-empty"></i></div>' : ''}
                    </div>
                    
                    <!-- Painel Expandível (Invisível por padrão, revelado no hover) -->
                    <div class="absolute left-12 top-1/2 -translate-y-1/2 w-64 bg-slate-900/90 backdrop-blur-sm border border-slate-700 rounded-xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 shadow-2xl z-20 pointer-events-none">
                        <div class="flex justify-between items-center mb-2 border-b border-slate-700 pb-1">
                            <span class="font-cinzel text-sky-400 font-bold text-sm">${p.char.name}</span>
                            <span class="text-[9px] text-slate-400 font-bold uppercase tracking-widest bg-black/50 px-2 py-0.5 rounded">${p.hand.length} Cartas</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                            <div class="bg-black/60 rounded p-1 text-center border border-slate-800 flex flex-col items-center"><img src="assets/token_seed_transparent.png" class="w-4 h-4 mb-1"><div class="text-green-400 text-xs font-bold">${p.inv.semente}</div></div>
                            <div class="bg-black/60 rounded p-1 text-center border border-slate-800 flex flex-col items-center"><img src="assets/token-fruit.png" class="w-4 h-4 mb-1"><div class="text-rose-400 text-xs font-bold">${p.inv.fruto}</div></div>
                            <div class="bg-black/60 rounded p-1 text-center border border-slate-800 flex flex-col items-center"><img src="assets/token-hope.png" class="w-4 h-4 mb-1"><div class="text-sky-300 text-xs font-bold">${p.inv.esperanca}</div></div>
                            <div class="bg-black/60 rounded p-1 text-center border border-slate-800 flex flex-col items-center"><img src="assets/token-key.png" class="w-4 h-4 mb-1"><div class="text-yellow-400 text-xs font-bold">${p.inv.chave}</div></div>
                            <div class="bg-black/60 rounded p-1 text-center border border-slate-800 flex flex-col items-center"><img src="assets/token-light.png" class="w-4 h-4 mb-1"><div class="text-amber-200 text-xs font-bold">${p.inv.luz}</div></div>
                            <div class="bg-black/60 rounded p-1 text-center border border-slate-800 flex flex-col items-center"><img src="assets/token-sacrif.png" class="w-4 h-4 mb-1"><div class="text-purple-400 text-xs font-bold">${p.inv.sacrificio}</div></div>
                        </div>
                    </div>
                `;
                container.appendChild(hudItem);
            });
        }
        function updateDockUI(p) {
            // 1. Recursos
            const dockRecursos = document.getElementById('topbar-recursos-content');
            if(dockRecursos) {
                dockRecursos.innerHTML = `
                    <div class="bg-black/60 rounded-xl p-2 text-center border border-slate-800 flex flex-col items-center justify-center w-[60px] h-[70px] shadow-lg"><img src="assets/token_seed_transparent.png" class="w-6 h-6 mb-1"><div class="text-green-400 font-bold text-xs">${p.inv.semente}</div></div>
                    <div class="bg-black/60 rounded-xl p-2 text-center border border-slate-800 flex flex-col items-center justify-center w-[60px] h-[70px] shadow-lg"><img src="assets/token-fruit.png" class="w-6 h-6 mb-1"><div class="text-rose-400 font-bold text-xs">${p.inv.fruto}</div></div>
                    <div class="bg-black/60 rounded-xl p-2 text-center border border-slate-800 flex flex-col items-center justify-center w-[60px] h-[70px] shadow-lg"><img src="assets/token-hope.png" class="w-6 h-6 mb-1"><div class="text-sky-300 font-bold text-xs">${p.inv.esperanca}</div></div>
                    <div class="bg-black/60 rounded-xl p-2 text-center border border-slate-800 flex flex-col items-center justify-center w-[60px] h-[70px] shadow-lg"><img src="assets/token-key.png" class="w-6 h-6 mb-1"><div class="text-yellow-400 font-bold text-xs">${p.inv.chave}</div></div>
                    <div class="bg-black/60 rounded-xl p-2 text-center border border-slate-800 flex flex-col items-center justify-center w-[60px] h-[70px] shadow-lg"><img src="assets/token-light.png" class="w-6 h-6 mb-1"><div class="text-amber-200 font-bold text-xs">${p.inv.luz}</div></div>
                    <div class="bg-black/60 rounded-xl p-2 text-center border border-slate-800 flex flex-col items-center justify-center w-[60px] h-[70px] shadow-lg"><img src="assets/token-sacrif.png" class="w-6 h-6 mb-1"><div class="text-purple-400 font-bold text-xs">${p.inv.sacrificio}</div></div>
                `;
            }

            // 2. Ações (hotbar)
            const dockAcoes = document.getElementById('hotbar-acoes-content');
            if(dockAcoes) {
                dockAcoes.innerHTML = '';
                const acoes = [
                    { icon: 'fa-shoe-prints', label: 'MOVER', onclick: "setModoAcao('MOVER', this)", reqAcao: 1 },
                    { icon: 'fa-eye', label: 'REVELAR', onclick: "setModoAcao('REVELAR', this)", reqAcao: 1 },
                    { icon: 'fa-seedling', label: 'PLANTAR', onclick: "setModoAcao('PLANTAR', this)", reqAcao: 1 },
                    { icon: 'fa-wind', label: 'PURIFICAR', onclick: "setModoAcao('PURIFICAR', this)", reqAcao: 1 },
                    { icon: 'fa-exchange-alt', label: 'TROCAR', onclick: "setModoAcao('TROCAR', this)", reqAcao: 0 },
                    { icon: 'fa-cube', label: 'NEXO', onclick: "setModoAcao('SELAR', this)", reqAcao: 2 }
                ];
                acoes.forEach(a => {
                    const disabled = p.acoes < a.reqAcao ? 'opacity-50 grayscale cursor-not-allowed' : '';
                    dockAcoes.innerHTML += `
                        <button onclick="${p.acoes >= a.reqAcao ? a.onclick : ''}" class="action-btn-premium btn-action relative ${disabled} flex flex-col items-center justify-center p-1 md:p-2 bg-zinc-900 border border-zinc-700 rounded-lg hover:bg-slate-700 transition w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 shadow-[0_5px_15px_rgba(0,0,0,0.5)]">
                            <i class="fas ${a.icon} text-sm sm:text-lg md:text-2xl text-sky-400 mb-0.5 sm:mb-1 drop-shadow-[0_0_5px_rgba(56,189,248,0.8)]"></i>
                            <span class="text-[7px] md:text-[9px] font-bold tracking-widest uppercase text-slate-300 text-center w-full truncate px-1">${a.label}</span>
                            ${a.reqAcao > 0 ? `<span class="absolute top-1 right-1 bg-sky-900 text-sky-300 text-[9px] md:text-[10px] rounded-full w-4 h-4 md:w-5 md:h-5 flex items-center justify-center font-bold border border-sky-400 shadow-[0_0_5px_rgba(56,189,248,0.8)]">${a.reqAcao}</span>` : ''}
                        </button>
                    `;
                });
            }

            // 3. Header do dock
            const dockCharIcon = document.getElementById('dock-char-icon');
            const dockCharName = document.getElementById('dock-char-name');
            const dockCharAcoes = document.getElementById('dock-char-acoes');
            if(dockCharIcon) {
                dockCharIcon.innerText = p.char.short;
                dockCharIcon.className = `w-10 h-10 rounded-full ${p.char.bg} border-2 border-sky-400 flex items-center justify-center font-bold text-sm shadow-[0_0_15px_rgba(56,189,248,0.6)] flex-shrink-0 text-white`;
            }
            if(dockCharName) dockCharName.innerText = p.char.name;
            if(dockCharAcoes) dockCharAcoes.innerText = `${p.acoes}/${p.acoesMax} AÇÕES`;

            // 4. Grupo
            const dockGrupo = document.getElementById('dock-grupo-content');
            if (dockGrupo) {
                dockGrupo.innerHTML = '';
                gameState.players.forEach((op, i) => {
                    const isCurrent = i === gameState.currentPlayerIndex;
                    dockGrupo.innerHTML += `
                        <div class="flex flex-col items-center bg-zinc-900/80 p-2 rounded-xl border ${isCurrent ? 'border-sky-400 ring-2 ring-sky-400/50 shadow-[0_0_15px_rgba(56,189,248,0.5)]' : 'border-zinc-700 opacity-70'} w-[100px] flex-shrink-0">
                            <div class="${op.char.bg} w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mb-1 shadow-lg text-sm relative border-2 border-white/20">
                                ${op.char.short}
                                ${op.status.ferido ? '<div class="absolute -top-1 -right-1 bg-red-600 w-4 h-4 rounded-full flex items-center justify-center text-[8px] border border-red-400 shadow-md"><i class="fas fa-tint"></i></div>' : ''}
                                ${op.status.exausto ? '<div class="absolute -bottom-1 -right-1 bg-orange-600 w-4 h-4 rounded-full flex items-center justify-center text-[8px] border border-orange-400 shadow-md"><i class="fas fa-battery-empty"></i></div>' : ''}
                            </div>
                            <span class="text-[9px] font-bold text-sky-400 text-center leading-tight h-6 uppercase text-balance w-full">${op.char.name}</span>
                            <div class="grid grid-cols-2 gap-1 w-full mt-1">
                                <div class="flex items-center justify-between bg-black/50 rounded px-1"><img src="assets/token_seed_transparent.png" class="w-3 h-3"><span class="text-[8px] text-green-400 font-bold">${op.inv.semente}</span></div>
                                <div class="flex items-center justify-between bg-black/50 rounded px-1"><img src="assets/token-fruit.png" class="w-3 h-3"><span class="text-[8px] text-rose-400 font-bold">${op.inv.fruto}</span></div>
                                <div class="flex items-center justify-between bg-black/50 rounded px-1"><img src="assets/token-hope.png" class="w-3 h-3"><span class="text-[8px] text-sky-300 font-bold">${op.inv.esperanca}</span></div>
                                <div class="flex items-center justify-between bg-black/50 rounded px-1"><img src="assets/token-light.png" class="w-3 h-3"><span class="text-[8px] text-amber-200 font-bold">${op.inv.luz}</span></div>
                            </div>
                        </div>
                    `;
                });
            }
        }

        // --- FUNÇÕES GLOBAIS DO DOCK ---
        window.switchDockTab = function(e, tabId, titleText) {
            if(e) e.stopPropagation();
            
            const fan = document.getElementById('fan-container');
            if(fan && !fan.classList.contains('hidden')) {
                fan.classList.add('hidden'); fan.classList.remove('opacity-100');
            }

            const container = document.getElementById('dock-content-container');
            const title = document.getElementById('dock-panel-title');
            
            document.querySelectorAll('.dock-tab-content').forEach(el => el.classList.add('hidden'));
            
            const target = document.getElementById('dock-tab-' + tabId);
            if(target) target.classList.remove('hidden');
            
            if(title) title.innerText = titleText;
            
            if(container) {
                container.style.height = '200px';
                container.style.opacity = '1';
                container.classList.add('border-t');
            }
            
            document.querySelectorAll('.dock-tab-btn').forEach(btn => {
                btn.classList.remove('text-sky-400');
                btn.classList.add('text-slate-400');
            });
            if(e && e.currentTarget) {
                e.currentTarget.classList.remove('text-slate-400');
                e.currentTarget.classList.add('text-sky-400');
            }
        };

        window.closeDockPanel = function() {
            const container = document.getElementById('dock-content-container');
            if(container) {
                container.style.height = '0';
                container.style.opacity = '0';
            }
            setTimeout(() => {
                document.querySelectorAll('.dock-tab-content').forEach(el => el.classList.add('hidden'));
            }, 400);
            
            document.querySelectorAll('.dock-tab-btn').forEach(btn => {
                btn.classList.remove('text-sky-400');
                btn.classList.add('text-slate-400');
            });
        };

        window.toggleDockCartas = function(e) {
            if(e) e.stopPropagation();
            if(window.closeDockPanel) window.closeDockPanel();
            
            const fan = document.getElementById('fan-container');
            if(!fan) return;
            
            if(fan.classList.contains('hidden')) {
                fan.classList.remove('hidden');
                setTimeout(() => { fan.classList.add('opacity-100'); }, 10);
                
                document.querySelectorAll('.dock-tab-btn').forEach(btn => {
                    btn.classList.remove('text-sky-400');
                    btn.classList.add('text-slate-400');
                });
                if(e && e.currentTarget) {
                    e.currentTarget.classList.remove('text-slate-400');
                    e.currentTarget.classList.add('text-sky-400');
                }
            } else {
                fan.classList.remove('opacity-100');
                setTimeout(() => { fan.classList.add('hidden'); }, 500);
                if(e && e.currentTarget) {
                    e.currentTarget.classList.remove('text-sky-400');
                    e.currentTarget.classList.add('text-slate-400');
                }
            }
        };
        window.toggleLandscape = function() {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => {
                    console.warn(`Erro ao tentar modo tela cheia: ${err.message}`);
                });
            } else {
                if(document.exitFullscreen) document.exitFullscreen();
            }
        };

        window.toggleGlobalDashboard = function() {
            const dash = document.getElementById('global-dashboard');
            if (dash) {
                dash.classList.toggle('dashboard-collapsed');
            }
        };

        window.ajustarZoomCartas = function(direcao) {
            window.mobileCardScale = window.mobileCardScale || 1.0;
            window.mobileCardScale += (direcao * 0.1);
            if(window.mobileCardScale < 0.6) window.mobileCardScale = 0.6;
            if(window.mobileCardScale > 1.8) window.mobileCardScale = 1.8;
            if(typeof updateUI === 'function') updateUI();
            else if(window.updateUI) window.updateUI();
        };

        window.onload = () => { buildMap(); initCharSelect(); };
