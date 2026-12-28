/* Efeitos 3D: título em voxel, avatar em voxel, terminal inclinado e rolagem.
   Sem bibliotecas. Respeita o botão de animações e prefers-reduced-motion. */
(function () {
    'use strict';

    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
    const parado = () => reduzido.matches || document.body.classList.contains('animations-disabled');
    const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mouse = { x: 0, y: 0 };

    window.addEventListener('pointermove', e => {
        mouse.x = e.clientX / window.innerWidth * 2 - 1;
        mouse.y = e.clientY / window.innerHeight * 2 - 1;
    }, { passive: true });

    /* ---------- Motor de voxel ---------- */
    // cada face: normal, 4 cantos e brilho
    const FACES = [
        { n: [0, 0, 1],  c: [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],     luz: 1 },
        { n: [0, 0, -1], c: [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]], luz: .5 },
        { n: [1, 0, 0],  c: [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],     luz: .65 },
        { n: [-1, 0, 0], c: [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]], luz: .65 },
        { n: [0, -1, 0], c: [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]], luz: 1.3 },
        { n: [0, 1, 0],  c: [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],     luz: .4 }
    ];

    function desenhar(ctx, larg, alt, voxels, celula, yaw, pitch, opcoes = {}) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
        const girar = (x, y, z) => {
            const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
            return [x1, y * cx - z1 * sx, z1 * cx + y * sx];
        };
        const camera = 70; // distância em células (quanto menor, mais perspectiva)
        const projetar = p => {
            const f = camera / (camera - p[2]) * celula;
            return [larg / 2 + p[0] * f, alt / 2 + p[1] * f];
        };
        const faces = FACES.map(f => ({ ...f, r: girar(...f.n) }));

        ctx.clearRect(0, 0, larg, alt);

        // alinhamento à esquerda: todas as linhas começam no mesmo x da tela
        const desvio = [];
        if (opcoes.margem !== undefined) {
            const min = [], max = [];
            voxels.forEach(v => {
                for (const dx of [-.5, .5]) for (const dy of [-.5, .5]) for (const dz of [-.5, .5]) {
                    const x = projetar(girar(v.x + dx, v.y + dy, v.z + dz))[0];
                    min[v.linha] = Math.min(min[v.linha] ?? x, x);
                    max[v.linha] = Math.max(max[v.linha] ?? x, x);
                }
            });
            const largura = Math.max(...max.map((m, i) => m - min[i]));
            const inicio = opcoes.margem ?? (larg - largura) / 2;
            min.forEach((m, i) => { desvio[i] = inicio - m; });
        }
        voxels
            .map(v => ({ v, z: girar(v.x, v.y, v.z)[2] }))
            .sort((a, b) => a.z - b.z)
            .forEach(({ v }) => {
                const dx = desvio[v.linha] || 0;
                faces.forEach((f, i) => {
                    if (f.r[2] <= 0.02 || (v.oculta && v.oculta[i])) return;
                    ctx.beginPath();
                    f.c.forEach((c, j) => {
                        const p = projetar(girar(v.x + c[0] / 2, v.y + c[1] / 2, v.z + c[2] / 2));
                        ctx[j ? 'lineTo' : 'moveTo'](p[0] + dx, p[1]);
                    });
                    ctx.closePath();
                    const cor = `rgb(${v.cor.map(n => Math.min(255, n * f.luz + 10) | 0).join(',')})`;
                    ctx.fillStyle = ctx.strokeStyle = cor;
                    ctx.lineWidth = 0.6;
                    ctx.fill();
                    if (opcoes.aresta) { // contorno escuro separa os blocos
                        ctx.strokeStyle = 'rgba(0, 0, 0, .45)';
                        ctx.lineWidth = 1.2;
                    }
                    ctx.stroke();
                    if (opcoes.aresta && i === 0) { // filete de luz em cima e à esquerda
                        const q = [[-1, 1], [-1, -1], [1, -1]].map(([a, b]) =>
                            projetar(girar(v.x + a * .34, v.y + b * .34, v.z + .5)));
                        ctx.beginPath();
                        q.forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](p[0] + dx, p[1]));
                        ctx.strokeStyle = 'rgba(255, 255, 255, .55)';
                        ctx.lineWidth = 1.2;
                        ctx.stroke();
                    }
                });
            });
    }

    // não desenha faces encostadas em outro cubo do mesmo grupo
    function ocultarInternas(voxels) {
        const chave = (g, x, y, z) => `${g}|${x}|${y}|${z}`;
        const mapa = new Set(voxels.map(v => chave(v.g, v.x, v.y, v.z)));
        voxels.forEach(v => {
            v.oculta = FACES.map(f => mapa.has(chave(v.g, v.x + f.n[0], v.y + f.n[1], v.z + f.n[2])));
        });
        return voxels;
    }

    // canvas nítido, redimensionável, que só anima quando está na tela
    function cena(canvas, render) {
        const ctx = canvas.getContext('2d');
        let larg = 0, alt = 0, visivel = false, quadro = 0;

        const pintar = t => render(ctx, larg, alt, t / 1000);
        const loop = t => {
            pintar(t);
            quadro = visivel && !parado() ? requestAnimationFrame(loop) : 0;
        };
        const atualizar = () => {
            if (!quadro) quadro = requestAnimationFrame(loop);
        };

        new ResizeObserver(() => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            larg = canvas.clientWidth;
            alt = canvas.clientHeight;
            canvas.width = larg * dpr;
            canvas.height = alt * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            atualizar();
        }).observe(canvas);

        new IntersectionObserver(([e]) => {
            visivel = e.isIntersecting;
            if (visivel) atualizar();
        }).observe(canvas);

        new MutationObserver(atualizar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    /* ---------- Título IGOR / BRANCO ---------- */
    // traços com 2 cubos de espessura, para ficar bem blocado
    // letras 7x9 com traço de 2 cubos: blocadas, mas com o vão aberto para dar leitura
    const LETRAS = {
        I: ['1111111', '1111111', '0011100', '0011100', '0011100', '0011100', '0011100', '1111111', '1111111'],
        G: ['1111111', '1111111', '1100000', '1100000', '1101111', '1101111', '1100011', '1111111', '1111111'],
        O: ['1111111', '1111111', '1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '1111111'],
        R: ['1111110', '1111111', '1100011', '1111111', '1111110', '1101100', '1100110', '1100011', '1100011'],
        B: ['1111110', '1111111', '1100011', '1111110', '1111110', '1100011', '1100011', '1111111', '1111110'],
        A: ['0111110', '1111111', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011'],
        N: ['1100011', '1110011', '1110011', '1111011', '1101011', '1101111', '1100111', '1100111', '1100011'],
        C: ['0111111', '1111111', '1100000', '1100000', '1100000', '1100000', '1100000', '1111111', '0111111']
    };
    const PALETA = ['#00ff7f', '#00c8ff', '#a64dff', '#ff2d75', '#ffc400'].map(hex);

    function palavra(texto) {
        const largura = texto.length * 7.5 - .5;
        const v = [];
        [...texto].forEach((letra, i) => LETRAS[letra].forEach((linha, y) => [...linha].forEach((b, x) => {
            if (b !== '1') return;
            for (let z = 0; z <= 2; z++) v.push({ g: i, x: i * 8.2 + x, y: y - 4, z });
        })));
        return ocultarInternas(v);
    }

    const titulo = document.getElementById('titulo3d');
    if (titulo && titulo.getContext) {
        const palavras = [palavra('IGOR'), palavra('BRANCO')];

        cena(titulo, (ctx, larg, alt, t) => {
            const vivo = !parado();
            // 0 no topo da página, 1 quando o hero já saiu da tela
            const p = vivo ? limitar(window.scrollY / (window.innerHeight * .8), 0, 1) : 0;
            const fase = vivo ? (t / 2.5) % 1 : 0;
            const voxels = [];

            palavras.forEach((palavraAtual, linha) => {
                const sentido = linha ? 1 : -1;
                palavraAtual.forEach(v => {
                    // degradê que corre pelas letras (mesmo ciclo de 2,5s do título antigo)
                    const pos = ((v.x / 32 - fase) % 1 + 1) % 1 * PALETA.length;
                    const a = PALETA[pos | 0], b = PALETA[((pos | 0) + 1) % PALETA.length], m = pos % 1;
                    voxels.push({
                        linha,
                        x: v.x - 24, // centro da linha mais larga (BRANCO)
                        y: v.y + sentido * (4.9 + p * 2),
                        z: v.z + (vivo ? Math.sin(t * 2 + v.g * .8 + linha * 2) * .6 : 0) + sentido * p * 6,
                        cor: a.map((n, i) => n + (b[i] - n) * m),
                        oculta: v.oculta
                    });
                });
            });

            const yaw = vivo ? .16 + Math.sin(t * .7) * .07 + mouse.x * .12 - p * .8 : .16;
            const pitch = vivo ? -.18 - mouse.y * .12 - p * .5 : -.18;
            // no computador encosta no texto; no celular o bloco fica no meio
            const margem = window.innerWidth > 992 ? 3 : null;
            // célula menor que a caixa: sobra ~27% da largura para a rotação 3D não cortar
            desenhar(ctx, larg, alt, voxels, larg / 66, yaw, pitch, { margem, aresta: true });
        });
        document.body.classList.add('titulo3d-ok');
    }

    /* ---------- Avatar (mesmo desenho do igorpixel.png, 16x21) ---------- */
    const SPRITE = [
        '....aaaaaaaa....', '..aababbbbabaa..', '.abbbbbbbbbbbba.', 'abaabbbbbbbbaaba',
        'aaaabbbbbbbbaaaa', '.aaaaabbbbaaaaa.', 'cdadddaaaadddadc', 'cdaddddddddddadc',
        '.cddeddddddeddc.', '..edfddddddfde..', '..edddddddddde..', '.ggbddddddddbgg.',
        'ghgeiddddddieghg', 'idhjjeeeeeejjhdi', 'iddjgjjkkjjgjddi', '.iiegggkkgggeii.',
        '...eejgkkgjee...', '...egeehheege...', '...ejggjjggje...', '...elle..elle...',
        '....ee....ee....'
    ];
    const CORES = {
        a: '#0d0700', b: '#1a0e00', c: '#100900', d: '#ffb242', e: '#12151f', f: '#251600',
        g: '#25206b', h: '#3527a8', i: '#a2732f', j: '#1b1850', k: '#009c85', l: '#6b1033'
    };

    function montarAvatar() {
        const v = [];
        SPRITE.forEach((linha, y) => [...linha].forEach((letra, x) => {
            if (letra === '.') return;
            const cabeca = y < 11;
            const braco = y >= 11 && y <= 15 && (x < 3 || x > 12);
            const g = cabeca ? 'cabeca' : braco ? (x < 8 ? 'bracoE' : 'bracoD') : y > 18 ? 'pernas' : 'tronco';
            const fundo = cabeca ? -2 : -1;
            for (let z = 1; z >= fundo; z--) {
                // só a camada da frente tem rosto; atrás é cabelo / camisa
                let tom = letra;
                if (z < 1 && cabeca && y > 2) tom = z === fundo || y < 7 ? 'a' : letra === 'd' ? 'd' : 'a';
                if (z < 1 && !cabeca && letra === 'k') tom = 'g';
                v.push({ g, x: x - 7.5, y: y - 10, z, base: letra, cor: hex(CORES[tom]),
                    olho: z === 1 && y === 8 && (x === 4 || x === 11) });
            }
        }));
        return ocultarInternas(v);
    }

    const container = document.querySelector('.pixel-art-container');
    const img = container && container.querySelector('.pixel-art');
    if (img) {
        const canvas = document.createElement('canvas');
        canvas.className = 'avatar3d';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', 'Igor Branco em pixel art 3D. Clique para pular, arraste para girar.');
        img.after(canvas);
        container.classList.add('tem-avatar3d');

        const voxels = montarAvatar();
        const pele = hex(CORES.d);
        let giro = 0, arrasto = null, moveu = false, pulo = -9, agora = 0, inicio = null;

        canvas.addEventListener('pointerdown', e => {
            arrasto = e.clientX;
            moveu = false;
            canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener('pointermove', e => {
            if (arrasto === null) return;
            if (Math.abs(e.clientX - arrasto) > 2) moveu = true;
            giro += (e.clientX - arrasto) * .02;
            arrasto = e.clientX;
        });
        canvas.addEventListener('pointerup', () => {
            if (!moveu) pulo = agora;
            arrasto = null;
        });
        canvas.addEventListener('pointercancel', () => { arrasto = null; });

        cena(canvas, (ctx, larg, alt, t) => {
            agora = t;
            const vivo = !parado();
            if (inicio === null) inicio = t;
            // montagem: os cubos chegam voando na primeira vez que aparecem
            const montagem = vivo ? Math.pow(1 - limitar((t - inicio) / 1.4, 0, 1), 3) : 0;
            const salto = vivo && t - pulo < .6 ? Math.sin((t - pulo) / .6 * Math.PI) : 0;
            const respira = vivo ? Math.sin(t * 2.5) * .25 : 0;
            const piscando = vivo && t % 3.2 < .14;
            const aceno = vivo && (t % 6 < 1.8 || salto > 0);

            const quadro = voxels.map((v, i) => {
                let { x, y, z } = v;
                if (v.g === 'cabeca') y += respira;
                if (v.g === 'tronco') y += respira * .5;
                if (v.g === 'bracoE') y += respira * .5 - salto * 2;
                if (v.g === 'bracoD') {
                    y += respira * .5 - salto * 2;
                    if (aceno) { y = 2 - y; x += 1 + Math.round(Math.sin(t * 12)); z += 1; }
                }
                y -= salto * 3;
                x += Math.sin(i * 12.9) * 25 * montagem;
                y += Math.sin(i * 78.2) * 25 * montagem;
                z += Math.sin(i * 37.7) * 25 * montagem;
                return { x, y, z, cor: v.olho && piscando ? pele : v.cor,
                    oculta: montagem || (aceno && v.g === 'bracoD') ? null : v.oculta };
            });

            // gira conforme a seção passa pela tela
            const r = canvas.getBoundingClientRect();
            const p = limitar((r.top + r.height / 2) / window.innerHeight, 0, 1) - .5;
            const yaw = giro + (vivo ? Math.sin(t * .8) * .35 + p * 2.4 + mouse.x * .2 : .45);
            desenhar(ctx, larg, alt, quadro, alt / 29, yaw, -.2);
        });
    }

    /* ---------- Eu no título: anda, pensa e faz poses ---------- */
    if (titulo && titulo.getContext) {
        const palco = document.createElement('div');
        palco.className = 'palco-titulo';
        titulo.replaceWith(palco);
        palco.innerHTML = '<div class="eu-titulo"><span class="balao-titulo" aria-hidden="true"></span><canvas aria-hidden="true"></canvas></div>';
        palco.prepend(titulo);

        const eu = palco.querySelector('.eu-titulo');
        const balao = eu.querySelector('.balao-titulo');
        const canvas = eu.querySelector('canvas');
        const voxels = montarAvatar();

        // roteiro em loop: ação, duração (s), posição inicial e final (0 = esquerda, 1 = direita), falas
        const ROTEIRO = [
            { acao: 'andar', dur: 2.5, de: 0, ate: 1 },
            { acao: 'pensar', dur: 4, de: 1, falas: ['hmm...', 'cadê o bug?', 'já sei!'] },
            { acao: 'andar', dur: 2.5, de: 1, ate: .4 },
            { acao: 'acenar', dur: 2.5, de: .4, falas: ['oi!'] },
            { acao: 'comemorar', dur: 2.5, de: .4, falas: ['deploy!'] },
            { acao: 'andar', dur: 1.5, de: .4, ate: 0 },
            { acao: 'braços abertos', dur: 2.5, de: 0, falas: ['bora codar?'] }
        ];
        let passo = 0, comecou = null;

        // arrastar como o bonequinho do Google Maps: enquanto está na mão,
        // ele fica de mãos pra cima e suando de preocupação
        let segurando = false, arrastou = false, xRoteiro = 0;
        const off = { x: 0, y: 0 }, ini = { x: 0, y: 0 }, desvio = { x: 0, y: 0 };
        const rel = e => {
            const r = palco.getBoundingClientRect();
            return { x: e.clientX - r.left, y: e.clientY - r.top };
        };
        const aplicar = () => { eu.style.translate = `${xRoteiro + desvio.x}px ${desvio.y}px`; };

        eu.addEventListener('pointerdown', e => {
            segurando = true; arrastou = false;
            const p = rel(e);
            ini.x = p.x; ini.y = p.y;
            off.x = p.x - (xRoteiro + desvio.x);
            off.y = p.y - desvio.y;
            eu.classList.add('arrastando');
            try { eu.setPointerCapture(e.pointerId); } catch (err) { /* sem capture */ }
        });
        eu.addEventListener('pointermove', e => {
            if (!segurando) return;
            const p = rel(e);
            if (Math.abs(p.x - ini.x) + Math.abs(p.y - ini.y) > 4) arrastou = true;
            if (!arrastou) return;
            // limita dentro do palco para ele não fugir da área do título
            desvio.x = limitar(p.x - off.x - xRoteiro, -xRoteiro, Math.max(0, palco.clientWidth - eu.offsetWidth) - xRoteiro);
            desvio.y = limitar(p.y - off.y, -150, 150);
            aplicar();
        });
        const soltar = () => { segurando = false; eu.classList.remove('arrastando'); };
        eu.addEventListener('pointerup', soltar);
        eu.addEventListener('pointercancel', soltar);

        // clicar pula para a próxima ação (sem contar um arrasto)
        eu.addEventListener('click', () => {
            if (arrastou) { arrastou = false; return; }
            passo = (passo + 1) % ROTEIRO.length; comecou = null;
        });

        cena(canvas, (ctx, larg, alt, t) => {
            const vivo = !parado();
            if (comecou === null) comecou = t;
            if (vivo && !segurando && t - comecou > ROTEIRO[passo].dur) { passo = (passo + 1) % ROTEIRO.length; comecou = t; }

            const cena3d = vivo ? ROTEIRO[passo] : { acao: 'parado', dur: 1, de: .4 };
            const k = vivo ? limitar((t - comecou) / cena3d.dur, 0, 1) : 0;
            const { acao, de, ate = de, falas } = cena3d;
            const andando = acao === 'andar';
            const ciclo = Math.sin(t * 9);
            const preocupado = segurando && arrastou; // na mão: mãos pra cima e suando
            const pulo = !preocupado && acao === 'comemorar' ? Math.abs(Math.sin(t * 6)) * 2.5 : 0;

            const quadro = voxels.map(v => {
                let { x, y, z, g } = v;
                const braco = g === 'bracoE' || g === 'bracoD';
                const lado = x < 0 ? -1 : 1;
                if (andando) {
                    // pernas e braços alternados
                    const perna = v.y >= 8;
                    if (perna) { z += Math.round(ciclo * lado * 1.6); y -= Math.max(0, Math.round(ciclo * lado)); }
                    if (braco) z -= Math.round(ciclo * lado * 2);
                    y -= Math.abs(Math.cos(t * 9)) * .5;
                } else if (vivo) {
                    if (g === 'cabeca' || g === 'tronco') y += Math.sin(t * 2.5) * .2;
                }
                if (preocupado) {
                    // mãos pra cima, tremendo de nervoso
                    if (braco) { x += lado * 2; y = 2 - y; z += 1; }
                    x += Math.sin(t * 26) * .4;
                } else {
                    if (acao === 'pensar') {
                        if (g === 'bracoD') { x -= 4; y -= 2; z += 2; } // mão no queixo
                        if (g === 'cabeca') x += k < .75 ? -.6 : 0;
                    }
                    if (acao === 'acenar' && g === 'bracoD') { x += 2 + Math.sin(t * 12); y = 2 - y; z += 1; }
                    if (acao === 'comemorar' && braco) { x += lado * 2; y = 2 - y; z += 1; }
                    if (acao === 'braços abertos' && braco) { x += lado * 2; y -= 1.5; }
                }
                return { x, y: y - pulo, z, cor: v.cor, oculta: null };
            });

            if (preocupado) {
                // gotinhas de suor saindo da cabeça
                const gota = hex('#89b4fa');
                for (let i = 0; i < 4; i++) {
                    const fase = (t * 1.5 + i * .25) % 1;
                    if (fase > .7) continue;
                    const ladoG = i % 2 ? 1 : -1;
                    quadro.push({ x: ladoG * (4.5 + fase * 3), y: -11 + fase * 8, z: 1, cor: gota, oculta: null });
                }
            }

            // anda dentro do espaço livre ao lado do DEV
            const x = (de + (ate - de) * k) * Math.max(0, palco.clientWidth - eu.offsetLeft - larg + (window.innerWidth > 992 ? 40 : 0));
            xRoteiro = x;
            if (!segurando && (desvio.x || desvio.y)) { // volta suave pro roteiro depois do arrasto
                desvio.x *= .88; desvio.y *= .88;
                if (Math.abs(desvio.x) < .5) desvio.x = 0;
                if (Math.abs(desvio.y) < .5) desvio.y = 0;
            }
            aplicar();

            let yaw = .3;
            if (andando) yaw = ate > de ? 1.05 : -1.05;
            else if (acao === 'pensar') yaw = -.45;
            else if (vivo) yaw = Math.sin(t * 1.5) * .35;
            if (preocupado) yaw = Math.sin(t * 18) * .1; // tremendo

            const fala = preocupado ? 'socorro!' : falas ? falas[Math.min(falas.length - 1, k * falas.length | 0)] : '';
            if (balao.textContent !== fala) balao.textContent = fala;
            balao.hidden = !fala;

            desenhar(ctx, larg, alt, quadro, alt / 27, yaw, -.16);
        });
    }

    /* ---------- Terminal vivo ---------- */
    // [comando, [[texto da saída, classe de cor]]]
    const SESSAO = [
        ['whoami', [['Igor Branco · Futuro Engenheiro de Software', 't-azul']]],
        ['cat skills.txt', [['[✓] Front-end Development', 't-verde'], ['[✓] Back-end Development', 't-verde'],
            ['[✓] Database Management', 't-verde'], ['[✓] API Development', 't-verde']]],
        ['ls projetos/', [['snakit/  origo-api/  collegium-api/', 't-azul']]],
        ['cat stack.json', [['{ "js": ["Node", "Express", "React"],', 't-amarelo'],
            ['  "outras": ["TypeScript", "Python", "Java"] }', 't-amarelo']]],
        ['git commit -m "aprendendo todo dia"', [['[main] aprendendo todo dia', 't-roxo']]],
        ['npm run dev', [['> portfolio@3d dev', ''], ['✓ servidor no ar, pode entrar', 't-verde']]]
    ];

    const corpo = document.querySelector('.hero-terminal .terminal-body');
    if (corpo) {
        // o script.js antigo continua escrevendo no elemento removido, sem efeito na tela
        corpo.textContent = '';
        corpo.classList.add('terminal-vivo');
        const prompt = '<span class="prompt-user">igor</span><span class="prompt-at">@</span><span class="prompt-host">dev</span>' +
            '<span class="prompt-colon">:</span><span class="prompt-path">~/portfolio</span><span class="prompt-symbol">$</span> ';
        const esperar = ms => new Promise(ok => setTimeout(ok, ms));

        const linha = (classe, texto = '') => {
            const p = document.createElement('p');
            p.className = classe;
            p.textContent = texto;
            corpo.appendChild(p);
            corpo.scrollTop = corpo.scrollHeight;
            return p;
        };
        const novoComando = () => {
            const p = linha('comando');
            p.innerHTML = prompt + '<span></span><span class="cursor-block">_</span>';
            corpo.scrollTop = corpo.scrollHeight;
            return p;
        };
        // versão sem animação: mostra o resultado pronto
        const estatico = () => {
            corpo.textContent = '';
            SESSAO.slice(0, 3).forEach(([cmd, saida]) => {
                novoComando().children[6].textContent = cmd;
                saida.forEach(([texto, cor]) => linha(`output ${cor}`, texto));
            });
            corpo.querySelectorAll('.cursor-block').forEach(c => c.remove());
            corpo.scrollTop = 0;
        };

        (async function rodar() {
            for (;;) {
                if (parado()) {
                    estatico();
                    while (parado()) await esperar(500);
                }
                corpo.textContent = '';
                for (const [cmd, saida] of SESSAO) {
                    const p = novoComando();
                    const alvo = p.children[6], cursor = p.lastChild;
                    await esperar(500);
                    for (const letra of cmd) {
                        if (parado()) break;
                        alvo.textContent += letra;
                        await esperar(35 + Math.random() * 70);
                    }
                    await esperar(250);
                    cursor.remove();
                    for (const [texto, cor] of saida) {
                        if (parado()) break;
                        linha(`output ${cor}`, texto);
                        await esperar(160);
                    }
                    if (parado()) break;
                    await esperar(700);
                }
                if (!parado()) { novoComando(); await esperar(3000); }
            }
        })();
    }

    /* ---------- Terminais 3D ---------- */
    const terminais = [...document.querySelectorAll('.hero-terminal, .now-terminal')];
    terminais.forEach(t => t.classList.add('terminal3d'));

    let pendente = false;
    function inclinar() {
        pendente = false;
        terminais.forEach(el => {
            const r = el.getBoundingClientRect();
            const p = limitar((r.top + r.height / 2) / window.innerHeight - .5, -1, 1);
            const forca = window.innerWidth > 992 ? 1 : .4;
            const vivo = !parado();
            el.style.setProperty('--ry', `${(-14 + (vivo ? mouse.x * 8 : 0)) * forca}deg`);
            el.style.setProperty('--rx', `${(5 + (vivo ? p * 22 - mouse.y * 5 : 0)) * forca}deg`);
        });
    }
    const pedir = () => {
        if (!pendente) { pendente = true; requestAnimationFrame(inclinar); }
    };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('pointermove', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    inclinar();

    /* ---------- Entrada 3D na rolagem ---------- */
    if (!parado()) {
        const observador = new IntersectionObserver(entradas => {
            entradas.filter(e => e.isIntersecting).forEach((e, i) => {
                const el = e.target;
                observador.unobserve(el);
                el.style.transitionDelay = `${i * 90}ms`;
                el.classList.add('entrou3d');
                // depois de entrar, devolve o card ao CSS original (hover)
                setTimeout(() => {
                    el.classList.remove('entra3d', 'entrou3d');
                    el.style.transitionDelay = '';
                }, 900 + i * 90);
            });
        }, { threshold: .15 });

        document.querySelectorAll('.skill-card, .project-card, .cert-card, .timeline-content, .contact-form')
            .forEach(el => {
                el.classList.add('entra3d');
                observador.observe(el);
            });
    }
})();