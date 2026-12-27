/* eslint-disable no-unused-vars */
/* ============================================================
   Igor Branco — Portfólio · main.js
   Consolida: navegação, terminal, GitHub API, modal,
   formulário, notificações, cursor e toggle de animações.
   ============================================================ */

'use strict';

/* ---------- configuração ---------- */
const GITHUB_USERNAME = 'igordesouzabranco';
const WHATSAPP_NUMERO = '51991299044';
const WHATSAPP_MENSAGEM = 'Olá Igor! Vim através do seu portfólio.';
/* Troque FORM_ENDPOINT para mudar o destino de envio do formulário
   (ex.: 'https://formspree.io/f/xxxx' ou outro endpoint Netlify). */
const FORM_ENDPOINT = '/';

/* ---------- utilitários ---------- */
const root = document.documentElement;

function motionAllowed() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return !reduced && !root.classList.contains('animations-off');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.setAttribute('role', 'status');
    notification.innerHTML =
        `<span class="notification-icon">${type === 'success' ? '\u2713' : type === 'error' ? '\u2717' : '\u2139'}</span>` +
        `<span class="notification-message"></span>`;
    notification.querySelector('.notification-message').textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

/* ============================================================
   TOGGLE DE ANIMAÇÕES (localStorage)
   ============================================================ */
(function initAnimationsToggle() {
    const toggle = document.getElementById('animationsToggle');
    if (!toggle) return;
    const label = toggle.querySelector('.toggle-text');

    function sync() {
        const off = root.classList.contains('animations-off');
        document.body.classList.toggle('animations-disabled', off);
        if (label) label.textContent = off ? 'Ligar animações' : 'Desligar animações';
        toggle.setAttribute('aria-pressed', String(off));
        toggle.setAttribute('aria-label', off ? 'Ligar animações' : 'Desligar animações');
    }

    sync();

    toggle.addEventListener('click', () => {
        root.classList.toggle('animations-off');
        const off = root.classList.contains('animations-off');
        try {
            localStorage.setItem('animationsDisabled', String(off));
        } catch (e) { /* sem storage */ }
        sync();
        if (!off) {
            document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => el.classList.add('is-in'));
        }
    });
})();

/* ============================================================
   WHATSAPP (só aparece se configurado)
   ============================================================ */
(function initWhatsApp() {
    const link = document.getElementById('whatsappLink');
    const text = document.getElementById('whatsappText');
    if (!link || !text) return;
    if (!WHATSAPP_NUMERO || !/^\d{10,13}$/.test(WHATSAPP_NUMERO)) return;

    const ddi = WHATSAPP_NUMERO.startsWith('55') ? WHATSAPP_NUMERO : '55' + WHATSAPP_NUMERO;
    link.href = `https://wa.me/${ddi}?text=${encodeURIComponent(WHATSAPP_MENSAGEM)}`;

    const n = WHATSAPP_NUMERO.replace(/^55/, '');
    let formatado;
    if (n.length === 11) formatado = `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
    else if (n.length === 10) formatado = `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
    else formatado = `+${WHATSAPP_NUMERO}`;
    text.textContent = formatado;
    link.style.display = 'flex';
})();

/* ============================================================
   MENU MOBILE
   ============================================================ */
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

function closeMenu() {
    if (!nav || !menuToggle) return;
    nav.classList.remove('active');
    menuToggle.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu');
    document.body.classList.remove('menu-open');
}

if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
        const open = nav.classList.toggle('active');
        menuToggle.classList.toggle('active', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
        document.body.classList.toggle('menu-open', open);
    });

    document.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('active')) closeMenu();
    });
}

/* ============================================================
   SCROLL — header, link ativo, seção visível, voltar ao topo
   ============================================================ */
const sections = document.querySelectorAll('main section');
const navLinks = document.querySelectorAll('.nav-link');
const header = document.querySelector('.header');
const backToTop = document.querySelector('.back-to-top');
let scrollTicking = false;

function onScroll() {
    const scrollPosition = window.scrollY + 120;

    sections.forEach((section) => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute('id');

        if (scrollPosition >= top && scrollPosition < top + height) {
            navLinks.forEach((link) => {
                link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
            section.classList.add('visible');
        } else {
            section.classList.remove('visible');
        }
    });

    if (header) {
        header.classList.toggle('scrolled', window.scrollY > 40);
        header.classList.toggle('has-shadow', window.scrollY > 50);
    }

    if (backToTop) backToTop.classList.toggle('visible', window.scrollY > 300);

    scrollTicking = false;
}

window.addEventListener('scroll', () => {
    if (!scrollTicking) {
        requestAnimationFrame(onScroll);
        scrollTicking = true;
    }
}, { passive: true });

window.addEventListener('load', onScroll);
onScroll();

if (backToTop) {
    backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: motionAllowed() ? 'smooth' : 'auto' });
    });
}

/* ============================================================
   SCROLL SUAVE DOS ÂNCORAS
   ============================================================ */
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
        history.replaceState(null, '', href);
    });
});

/* ============================================================
   REVELAÇÃO AO SCROLL
   ============================================================ */
(function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (items.length === 0) return;

    if (!('IntersectionObserver' in window) || !motionAllowed()) {
        items.forEach((el) => el.classList.add('is-in'));
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-in');
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    items.forEach((el) => observer.observe(el));
})();

/* ============================================================
   CONTADORES (stats)
   ============================================================ */
(function initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    if (counters.length === 0) return;

    const format = (n) => n.toLocaleString('pt-BR');
    const showFinal = (el) => { el.textContent = format(parseInt(el.dataset.count, 10)); };

    function animate(el) {
        if (!motionAllowed()) {
            showFinal(el);
            return;
        }
        const target = parseInt(el.dataset.count, 10);
        const duration = 1200;
        const start = performance.now();

        function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = format(Math.round(target * eased));
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) {
        counters.forEach(showFinal);
        return;
    }

    if (motionAllowed()) counters.forEach((el) => { el.textContent = '0'; });

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                animate(entry.target);
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.6 });

    counters.forEach((el) => observer.observe(el));
})();

/* ============================================================
   TYPING NO TERMINAL DO HERO
   ============================================================ */
(function initTyping() {
    const typingElement = document.querySelector('.typing');
    if (!typingElement) return;

    const promptHtml =
        '<span class="prompt-user">igor</span><span class="prompt-at">@</span>' +
        '<span class="prompt-host">dev</span><span class="prompt-colon">:</span>' +
        '<span class="prompt-path">~/portfolio</span><span class="prompt-symbol">$</span> ';

    const terminalCommands = [
        { text: 'node --version', delay: 100 },
        { text: 'npm run dev', delay: 100 },
        { text: 'python --version', delay: 100 },
        { text: 'git status', delay: 100 },
        { text: 'docker ps', delay: 100 }
    ];

    let commandIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function typeCommand() {
        if (!motionAllowed()) return;

        const current = terminalCommands[commandIndex];

        if (isDeleting) {
            charIndex--;
            if (charIndex < 0) {
                isDeleting = false;
                commandIndex = (commandIndex + 1) % terminalCommands.length;
                setTimeout(typeCommand, 500);
                return;
            }
        } else {
            charIndex++;
            if (charIndex > current.text.length) {
                setTimeout(() => {
                    isDeleting = true;
                    typeCommand();
                }, 2000);
                return;
            }
        }

        const typedText = current.text.substring(0, charIndex);
        typingElement.innerHTML = `${promptHtml}${typedText}<span class="cursor-block">_</span>`;
        setTimeout(typeCommand, isDeleting ? 50 : current.delay);
    }

    if (motionAllowed()) setTimeout(typeCommand, 1000);
})();

/* ============================================================
   SPEECH BUBBLES + EASTER EGGS
   ============================================================ */
(function initBubbles() {
    const pixelArt = document.querySelector('.pixel-art-container');
    if (!pixelArt) return;

    const allBubbles = document.querySelectorAll('.bubble');
    const secretBubble = document.querySelector('.bubble-secret');
    const normalBubbles = document.querySelectorAll('.bubble:not(.bubble-secret)');

    const bubbleTexts = [
        'git push...', 'npm install...', 'python run.py...', 'docker compose up...', 'npm run dev...',
        'git pull...', 'npm start...', 'pip install...', 'docker build...', 'yarn add...',
        'git commit...', 'npm test...', 'python main.py...', 'npm run build...', 'git merge...',
        'pip freeze...', 'docker ps...', 'npm run lint...', 'python -m venv...', 'docker images...'
    ];

    const secretTexts = [
        'Pensando em Plague Tale...', 'Pensando em Hellblade...', 'Pensando em Paramore...', 'Pensando em Starbenders...'
    ];

    let bubbleInterval = null;
    let shiftCount = 0;
    let shiftTimer = null;
    let codeBuffer = '';
    let codeTimer = null;

    const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

    function hideAllBubbles() {
        allBubbles.forEach((b) => b.classList.remove('active'));
    }

    function showNormalBubble() {
        hideAllBubbles();
        const b = normalBubbles[Math.floor(Math.random() * normalBubbles.length)];
        b.textContent = getRandom(bubbleTexts);
        b.classList.add('active');
        setTimeout(() => b.classList.remove('active'), 2000);
    }

    function spawnFireworks() {
        const emojis = ['🎆', '🎇', '✨', '💫', '🌟', '🎇'];
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                const el = document.createElement('div');
                el.textContent = getRandom(emojis);
                el.style.cssText = `
                    position: fixed; left: ${Math.random() * 100}vw; top: ${Math.random() * 100}vh;
                    font-size: ${20 + Math.random() * 30}px; pointer-events: none; z-index: 9999;
                    animation: fireworkFade 1.5s ease forwards;`;
                document.body.appendChild(el);
                setTimeout(() => el.remove(), 1500);
            }, i * 100);
        }
    }

    function showSecretBubble() {
        if (!motionAllowed() || !secretBubble) return;
        hideAllBubbles();
        secretBubble.textContent = getRandom(secretTexts);
        secretBubble.classList.add('active');
        spawnFireworks();
        setTimeout(() => secretBubble.classList.remove('active'), 3000);
    }

    function showRandomBubble() {
        if (!motionAllowed() || normalBubbles.length === 0) return;
        if (Math.random() < 0.1) showSecretBubble();
        else showNormalBubble();
    }

    pixelArt.addEventListener('mouseenter', () => {
        if (!motionAllowed()) return;
        showRandomBubble();
        bubbleInterval = setInterval(showRandomBubble, 2500);
    });

    pixelArt.addEventListener('mouseleave', () => {
        clearInterval(bubbleInterval);
        hideAllBubbles();
    });

    document.addEventListener('keydown', (e) => {
        if (!motionAllowed()) return;
        if (e.key === 'Shift') {
            shiftCount++;
            clearTimeout(shiftTimer);
            shiftTimer = setTimeout(() => { shiftCount = 0; }, 800);
            if (shiftCount >= 3) {
                shiftCount = 0;
                showSecretBubble();
            }
        }
        if (e.key >= '0' && e.key <= '9') {
            codeBuffer += e.key;
            clearTimeout(codeTimer);
            codeTimer = setTimeout(() => { codeBuffer = ''; }, 1000);
            if (codeBuffer.includes('67')) {
                codeBuffer = '';
                showSecretBubble();
            }
        }
    });
})();

/* ============================================================
   CURSOR CUSTOMIZADO (só mouse/trackpad)
   ============================================================ */
(function initCursor() {
    const cursor = document.getElementById('cursor');
    if (!cursor) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (!motionAllowed()) return;

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let cx = x;
    let cy = y;
    let visible = false;

    document.addEventListener('mousemove', (e) => {
        x = e.clientX;
        y = e.clientY;
        if (!visible) {
            visible = true;
            cx = x;
            cy = y;
            cursor.classList.add('is-on');
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        visible = false;
        cursor.classList.remove('is-on');
    });

    function loop() {
        cx += (x - cx) * 0.18;
        cy += (y - cy) * 0.18;
        cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    const HOVER_SEL = 'a, button, [data-cursor], input, textarea, .project-row, .stack-card, .cert-card';
    document.addEventListener('mouseover', (e) => {
        if (e.target.closest(HOVER_SEL)) cursor.classList.add('is-hover');
    });
    document.addEventListener('mouseout', (e) => {
        if (e.target.closest(HOVER_SEL)) cursor.classList.remove('is-hover');
    });
})();

/* ============================================================
   MODAL DE PROJETOS
   ============================================================ */
const projectData = {
    'pharus': {
        title: 'Pharus API',
        icon: '<i class="fa-solid fa-server"></i>',
        description: 'API GraphQL de monitoramento de uptime escrita em Rust e rodando no\n' +
            'Cloudflare Workers (wasm). Você cadastra sites e APIs; ele visita cada um de\n' +
            'tempos em tempos, grava as checagens, abre e fecha incidentes sozinho e avisa\n' +
            'em tempo real (WebSocket) quando um site cai ou volta.',
        tags: ['Rust', 'CloudFlare Workers', 'GraphQL'],
        github: 'https://github.com/igordesouzabranco/pharus-api'
    },
    'devvrapped': {
        title: 'Devvrapped',
        icon: '<i class="fa-solid fa-server"></i>',
        description: 'O Devvrapped lê o seu ano no GitHub (commits, linguagens, horários, repositórios) e transforma tudo em um card vertical 1080×1920, pronto para postar. Você cola a URL do seu perfil, e em alguns segundos baixa o PNG ou recebe por e-mail.',
        tags: ['PHP', 'PHPMailer', 'Github API'],
        github: 'https://github.com/igordesouzabranco/devvrapped'
    },
    'snakit': {
        title: 'Snakit',
        icon: '<i class="fas fa-terminal"></i>',
        description: 'CLI scaffolder que gera estruturas de pastas e templates de projeto — MVC, Vite e FastAPI — direto no terminal, com foco em produtividade e extensibilidade.',
        tags: ['CLI', 'Node.js', 'JavaScript'],
        github: 'https://github.com/igordesouzabranco/snakit-cli'
    },
    'origo-api': {
        title: 'Origo API',
        icon: '<i class="fas fa-network-wired"></i>',
        description: 'API REST de gerenciamento de produtos construída com Spring Boot 4 e Java 21. CRUD completo com persistência em PostgreSQL, documentação interativa via Swagger e suporte a MCP (Model Context Protocol) para interação com agentes de IA. Deploy via Docker no Render com banco Neon.',
        tags: ['Java', 'Spring', 'PostgreSQL'],
        github: 'https://github.com/igordesouzabranco/origo-api'
    },
    'collegium-api': {
        title: 'Collegium API',
        icon: '<i class="fas fa-graduation-cap"></i>',
        description: 'API REST de gestão universitária com Node.js, Express e Sequelize: cursos, turmas, alunos, notas e presenças, com autenticação JWT.',
        tags: ['Node.js', 'Express', 'Sequelize'],
        github: 'https://github.com/igordesouzabranco/collegium-api'
    }
};

(function initModal() {
    const modal = document.getElementById('projectModal');
    if (!modal) return;

    const overlay = modal.querySelector('.modal-overlay');
    const closeBtn = modal.querySelector('.modal-close');
    let lastFocused = null;

    function openModal(projectId) {
        const project = projectData[projectId];
        if (!project) return;

        lastFocused = document.activeElement;
        modal.querySelector('.modal-icon').innerHTML = project.icon;
        modal.querySelector('.modal-title').textContent = project.title;
        modal.querySelector('.modal-description').textContent = project.description;
        modal.querySelector('.modal-tags').innerHTML = project.tags
            .map((tag) => `<span class="tag">${tag}</span>`).join('');
        modal.querySelector('.modal-links a').href = project.github;

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        closeBtn.focus();
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        if (lastFocused) lastFocused.focus();
    }

    document.querySelectorAll('.project-modal-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openModal(btn.dataset.project);
        });
    });

    if (overlay) overlay.addEventListener('click', closeModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });
})();

/* ============================================================
   FORMULÁRIO DE CONTATO (validação front)
   ============================================================ */
(function initForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const fields = {
        name: {
            el: document.getElementById('name'),
            error: document.getElementById('name-error'),
            validate: (v) => (v.length >= 2 ? '' : 'Informe seu nome (mínimo 2 caracteres).')
        },
        email: {
            el: document.getElementById('email'),
            error: document.getElementById('email-error'),
            validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Insira um e-mail válido.')
        },
        message: {
            el: document.getElementById('message'),
            error: document.getElementById('message-error'),
            validate: (v) => (v.trim().length >= 10 ? '' : 'Escreva uma mensagem com pelo menos 10 caracteres.')
        }
    };

    function validateField(key) {
        const field = fields[key];
        const value = field.el.value.trim();
        const msg = field.validate(value);
        field.error.textContent = msg;
        field.el.classList.toggle('is-invalid', Boolean(msg));
        field.el.setAttribute('aria-invalid', String(Boolean(msg)));
        return !msg;
    }

    Object.keys(fields).forEach((key) => {
        const field = fields[key];
        field.el.addEventListener('blur', () => validateField(key));
        field.el.addEventListener('input', () => {
            if (field.el.classList.contains('is-invalid')) validateField(key);
        });
    });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        const valid = Object.keys(fields).map(validateField).every(Boolean);
        if (!valid) {
            showNotification('Corrija os campos destacados.', 'error');
            const firstInvalid = form.querySelector('.is-invalid');
            if (firstInvalid) firstInvalid.focus();
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="prompt">&gt;</span> Enviando...';
        submitBtn.disabled = true;

        try {
            const formData = new FormData(form);
            const response = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams(formData).toString()
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            showNotification('Mensagem enviada com sucesso!', 'success');
            form.reset();
            Object.keys(fields).forEach((key) => {
                fields[key].error.textContent = '';
                fields[key].el.classList.remove('is-invalid');
            });
        } catch (_) {
            showNotification('Erro ao enviar. Tente novamente.', 'error');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
})();

/* ============================================================
   BOTÕES COPIAR (e-mail / comando npx)
   ============================================================ */
document.querySelectorAll('.copy-email-btn, .npx').forEach((btn) => {
    btn.addEventListener('click', async function () {
        const textToCopy = this.dataset.email;
        const icon = this.querySelector('i');
        if (!textToCopy || !icon) return;

        const originalIconClass = icon.className;
        let copiedOK = false;

        if (navigator.clipboard) {
            try {
                await navigator.clipboard.writeText(textToCopy);
                copiedOK = true;
            } catch (_) { /* fallback abaixo */ }
        }

        if (!copiedOK) {
            try {
                const tempInput = document.createElement('input');
                tempInput.value = textToCopy;
                tempInput.setAttribute('readonly', '');
                tempInput.style.position = 'absolute';
                tempInput.style.left = '-9999px';
                document.body.appendChild(tempInput);
                tempInput.select();
                copiedOK = document.execCommand('copy');
                document.body.removeChild(tempInput);
            } catch (_) {
                copiedOK = false;
            }
        }

        if (copiedOK) {
            const isCmd = this.classList.contains('npx');
            showNotification(
                isCmd ? 'Comando npx igor-portfolio copiado!' : 'E-mail copiado para a área de transferência!',
                'success'
            );
            this.classList.add('is-copied');
            icon.className = 'fas fa-check';
            setTimeout(() => {
                this.classList.remove('is-copied');
                icon.className = originalIconClass;
            }, 1800);
        } else {
            showNotification('Erro ao copiar.', 'error');
        }
    });
});

/* ============================================================
   GITHUB — último commit público
   ============================================================ */
(function initGithub() {
    const CACHE_KEY = 'github_recent_commit';
    const CACHE_TTL = 30 * 60 * 1000; // 30 minutos

    function getCache() {
        try {
            const raw = localStorage.getItem(CACHE_KEY);
            if (!raw) return null;
            return JSON.parse(raw); // Retorna { timestamp, commit } sem apagar ainda
        } catch (_) {
            return null;
        }
    }

    function setCache(commit) {
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), commit }));
        } catch (_) { /* storage cheio */ }
    }

    function formatShortDate(isoDate) {
        const d = new Date(isoDate);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = String(d.getFullYear()).slice(-2);
        return `${day}/${month}/${year}`;
    }

    function escapeHtml(str) {
        const el = document.createElement('span');
        el.textContent = str;
        return el.innerHTML;
    }

    async function fetchLatestCommit() {
        // Apenas 1 requisição em vez de 2
        const eventsUrl = `https://api.github.com/users/${GITHUB_USERNAME}/events/public?per_page=15`;
        const response = await fetch(eventsUrl);
        if (!response.ok) throw new Error(`GitHub API: ${response.status}`);

        const events = await response.json();
        // A API de eventos do GitHub não envia mais o array `commits` no PushEvent;
        // agora só vem `head` (SHA do último commit do push). Aceita os dois formatos.
        // Ignora o repositório de perfil (usuario/usuario), que recebe merges e commits automáticos
        const profileRepo = `${GITHUB_USERNAME}/${GITHUB_USERNAME}`.toLowerCase();

        // A lista nem sempre vem em ordem cronológica, então ordena pelo mais recente
        const pushEvent = events
            .filter(
                (e) => e.type === 'PushEvent' && e.payload &&
                    e.repo && e.repo.name.toLowerCase() !== profileRepo &&
                    (e.payload.head || (e.payload.commits && e.payload.commits.length > 0))
            )
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

        if (!pushEvent) return null;

        const repoFullName = pushEvent.repo.name; // Ex: "usuario/repositorio"
        const repoShortName = repoFullName.split('/')[1] || repoFullName;

        let sha;
        let message = '';
        const commits = pushEvent.payload.commits;

        if (commits && commits.length > 0) {
            // Formato antigo: o último commit do push fica no final do array
            const c = commits[commits.length - 1];
            sha = c.sha;
            message = c.message;
        } else {
            // Formato novo: busca a mensagem do commit pelo SHA do `head`
            sha = pushEvent.payload.head;
            try {
                const commitResponse = await fetch(`https://api.github.com/repos/${repoFullName}/commits/${sha}`);
                if (commitResponse.ok) {
                    const commitData = await commitResponse.json();
                    message = commitData.commit.message;
                }
            } catch (_) { /* segue só com o SHA */ }
        }

        return {
            repo: repoShortName,
            repoUrl: `https://github.com/${repoFullName}`,
            message: (message || '(mensagem indisponível)').split('\n')[0],
            sha: sha.substring(0, 7),
            date: pushEvent.created_at,
            commitUrl: `https://github.com/${repoFullName}/commit/${sha}`
        };
    }

    function renderCommit(commit) {
        const repoNameEl = document.getElementById('nowRepoName');
        const commitDateEl = document.getElementById('nowCommitDate');
        const commitShaEl = document.getElementById('nowCommitSha');

        if (repoNameEl) repoNameEl.innerHTML = `<span class="comment">// Repo:</span> <a href="${commit.repoUrl}" target="_blank" rel="noopener noreferrer" class="now-link">${escapeHtml(commit.repo)}</a>`;
        if (commitDateEl) commitDateEl.innerHTML = `<span class="comment">// Data:</span> ${formatShortDate(commit.date)}`;
        if (commitShaEl) commitShaEl.innerHTML = `<span class="comment">// Commit:</span> <a href="${commit.commitUrl}" target="_blank" rel="noopener noreferrer" class="now-link">${escapeHtml(commit.sha)}</a>`;

        const container = document.getElementById('commitsList');
        if (!container) return;

        container.innerHTML = '';
        const entry = document.createElement('div');
        entry.className = 'commit-entry';
        entry.innerHTML = `
            <p class="output"><span class="output-label">repo:</span> <a href="${commit.commitUrl}" target="_blank" rel="noopener noreferrer" class="commit-link" title="${escapeHtml(commit.message)}">${escapeHtml(commit.repo)}</a></p>
            <p class="output"><span class="output-label">msg:</span> ${escapeHtml(commit.message)}</p>`;
        container.appendChild(entry);
    }

    function renderError() {
        const container = document.getElementById('commitsList');
        if (container) {
            container.innerHTML = `
                <p class="output" style="color: var(--accent-red);">Erro ao carregar.</p>
                <p class="output"><a href="https://github.com/${GITHUB_USERNAME}" target="_blank" rel="noopener noreferrer" class="commit-link">Abrir GitHub</a></p>`;
        }

        ['nowRepoName', 'nowCommitDate', 'nowCommitSha'].forEach((id) => {
            const el = document.getElementById(id);
            if (!el) return;
            const label = el.querySelector('.comment');
            el.innerHTML = `${label ? label.outerHTML : ''} erro ao carregar`;
        });
    }

    async function loadRecentCommit() {
        const container = document.getElementById('commitsList');
        if (!container) return;

        const cached = getCache();

        // Se o cache existe e ainda está dentro dos 30 minutos, usa direto
        if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
            renderCommit(cached.commit);
            return;
        }

        try {
            const commit = await fetchLatestCommit();
            if (commit) {
                setCache(commit);
                renderCommit(commit);
            } else if (cached) {
                renderCommit(cached.commit); // Fallback se não houver eventos recentes
            } else {
                renderError();
            }
        } catch (_) {
            // Se der erro 403 (rate limit), exibe o cache antigo em vez de quebrar a tela
            if (cached) {
                renderCommit(cached.commit);
            } else {
                renderError();
            }
        }
    }

    loadRecentCommit();
})();


/* ============================================================
   DIVERSOS
   ============================================================ */
(function initMisc() {
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    requestAnimationFrame(() => document.body.classList.add('is-ready'));

    console.log('%c Dev Igor Branco - Portfólio ', 'background: #3fb950; color: #0d1117; font-size: 14px; padding: 8px 12px; border-radius: 4px; font-family: monospace;');
})();