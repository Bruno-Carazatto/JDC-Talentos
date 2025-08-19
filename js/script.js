/* ==========================================================================
   JDC Talentos · script.js
   Organização por módulos, acessibilidade e boas práticas
   --------------------------------------------------------------------------
   Sumário:
   01) Helpers & Config
   02) Header / Navegação (mobile + focus trap)
   03) Reveal on Scroll (animar quando entra na viewport)
   04) WhatsApp (CTAs)
   05) Formulário (máscaras, validações, antispam)
   06) Acessibilidade & pequenos ajustes
   ========================================================================== */

(() => {
  'use strict';

  /* 01) Helpers & Config -------------------------------------------------- */

  /** Query helpers */
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /** Números e mensagem padrão via window.JDC_CONFIG (definido no HTML) */
  const getConfig = () => ({
    phones: Array.isArray(window.JDC_CONFIG?.whatsappNumbers)
      ? window.JDC_CONFIG.whatsappNumbers
      : ['5519999605467', '5519994015355'],
    defaultMessage:
      window.JDC_CONFIG?.defaultMessage ||
      'Olá! Gostaria de agendar um horário na JDC Talentos.'
  });

  /** Constrói URL do WhatsApp web/mobile */
  const buildWhatsUrl = (phone, text) =>
    `https://wa.me/${phone}?text=${encodeURIComponent(text || '')}`;

  /** Debounce simples */
  const debounce = (fn, ms = 120) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(null, args), ms);
    };
  };

  /** Testa preferência do usuário para reduzir animações */
  const prefersReducedMotion = () =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;


  document.addEventListener('DOMContentLoaded', () => {
    /* Atualiza ano no rodapé */
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();


    /* 02) Header / Navegação (mobile + focus trap) ----------------------- */

    const navToggle = $('.nav-toggle');
    const nav       = $('#menu');
    const backdrop  = $('.nav-backdrop');

    /** Focus trap básico para navegação off-canvas */
    const trap = {
      enabled: false,
      lastFocused: null,
      first: null,
      last: null,
      keyHandler(e) {
        if (!trap.enabled || e.key !== 'Tab') return;
        if (!trap.first || !trap.last) return;

        const backward = e.shiftKey;
        if (backward && document.activeElement === trap.first) {
          e.preventDefault();
          trap.last.focus();
        } else if (!backward && document.activeElement === trap.last) {
          e.preventDefault();
          trap.first.focus();
        }
      }
    };

    /** Retorna elementos focáveis dentro de um container */
    const getFocusable = (c) => $$(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      c
    ).filter(el => !el.hasAttribute('disabled') && !el.getAttribute('aria-hidden'));

    const onKeydownEsc = (e) => { if (e.key === 'Escape') closeMenu(); };

    /** Abre menu mobile */
      const openMenu = () => {
        if (!nav) return;
        nav.classList.add('open');
        document.body.classList.add('no-scroll');

        if (navToggle) {
          navToggle.setAttribute('aria-expanded', 'true');
          navToggle.setAttribute('aria-label', 'Fechar menu');
          navToggle.textContent = '✕';
          navToggle.dataset.icon = 'close';
          navToggle.style.position = 'absolute';
          navToggle.style.right = '16px';
          navToggle.style.top = '16px';
        }

        if (backdrop) {
          backdrop.hidden = false;
          requestAnimationFrame(() => backdrop.classList.add('show'));
        }

        trap.enabled = true;
        trap.lastFocused = document.activeElement;
        const focusables = getFocusable(nav);
        trap.first = focusables[0] || nav;
        trap.last  = focusables[focusables.length - 1] || nav;
        (trap.first || nav).focus();

        document.addEventListener('keydown', onKeydownEsc);
        document.addEventListener('keydown', trap.keyHandler);
      };

    /** Fecha menu mobile */
    const closeMenu = () => {
      if (!nav) return;
      nav.classList.remove('open');
      document.body.classList.remove('no-scroll');

      if (navToggle) {
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Abrir menu');
        navToggle.textContent = '☰';
        navToggle.dataset.icon = 'menu';
        navToggle.style.position = '';
        navToggle.style.right = '';
      }

      if (backdrop) {
        backdrop.classList.remove('show');
        setTimeout(() => { backdrop.hidden = true; }, 200);
      }

      document.removeEventListener('keydown', onKeydownEsc);
      document.removeEventListener('keydown', trap.keyHandler);
      trap.enabled = false;

      if (trap.lastFocused) trap.lastFocused.focus();
      trap.first = trap.last = trap.lastFocused = null;
    };

    /** Alterna menu */
    const toggleMenu = () => (nav?.classList.contains('open') ? closeMenu() : openMenu());

    /** Estado inicial: fechado */
    closeMenu();

    /** Listeners */
    if (nav && navToggle) {
      navToggle.addEventListener('click', toggleMenu);
      backdrop?.addEventListener('click', closeMenu);

      // Event delegation: fecha ao clicar em qualquer link do menu
      nav.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        if (a) closeMenu();
      });
    }

    /** Responsivo: reseta ao mudar breakpoint (>=960px é desktop) */
    const mql = window.matchMedia('(min-width: 960px)');
    const applyResponsiveState = () => {
      const isDesktop = mql.matches;

      nav?.classList.remove('open');
      document.body.classList.remove('no-scroll');
      if (backdrop) {
        backdrop.hidden = true;
        backdrop.classList.remove('show');
      }

      if (navToggle) {
        navToggle.textContent = '☰';
        navToggle.dataset.icon = 'menu';
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.style.position = '';
        navToggle.style.right = '';
        if (isDesktop) {
          document.removeEventListener('keydown', onKeydownEsc);
          document.removeEventListener('keydown', trap.keyHandler);
          trap.enabled = false;
        }
      }
    };

    applyResponsiveState();
    if ('addEventListener' in mql) {
      mql.addEventListener('change', applyResponsiveState);
    } else {
      window.addEventListener('resize', debounce(applyResponsiveState, 120));
    }


    /* 03) Reveal on Scroll ------------------------------------------------ */

    if (!prefersReducedMotion()) {
      const io = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });

      $$('.reveal').forEach(el => io.observe(el));
    } else {
      $$('.reveal').forEach(el => el.classList.add('is-visible'));
    }


    /* 04) WhatsApp (CTAs) ------------------------------------------------- */

    /** Aplica hrefs aos botões de WhatsApp (CTA hero, preços, localização, flutuante) */
    const wireWhatsButtons = () => {
      const { phones, defaultMessage } = getConfig();
      ['#cta-whats-1', '#cta-whats-2', '#cta-whats-3', '#whats-float']
        .map(id => $(id))
        .filter(Boolean)
        .forEach((btn, i) => {
          btn.setAttribute('href', buildWhatsUrl(phones[i % phones.length], defaultMessage));
          btn.setAttribute('target', '_blank');
          btn.setAttribute('rel', 'noopener noreferrer');
        });
    };

    wireWhatsButtons();


    /* 05) Formulário (máscaras, validações, antispam) -------------------- */

    const form      = $('#form-contato');
    const elNome    = $('#nome');
    const elTel     = $('#telefone');
    const elServico = $('#servico');
    const elMsg     = $('#mensagem');

    /** Normaliza apenas dígitos */
    const onlyDigits = (str) => (str || '').replace(/\D+/g, '');

    /**
     * Formata telefone BR:
     * - 10 dígitos: (DD) XXXX-XXXX
     * - 11 dígitos: (DD) 9XXXX-XXXX
     * Mantém parcial conforme digita.
     */
    const formatPhoneBR = (value) => {
      const d = onlyDigits(value).slice(0, 11);
      if (d.length <= 2) return `(${d}`;
      if (d.length <= 6) return `(${d.slice(0,2)}) ${d.slice(2)}`;
      if (d.length <= 10) return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
      return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7,11)}`;
    };

    /**
     * Valida telefone BR:
     * - DDD com 2 dígitos (não iniciando com 0)
     * - 10 ou 11 dígitos no total
     * - Se 11 dígitos, dígito 3 deve ser 9 (padrão celular) — mais tolerante se for fixo (10 dígitos)
     */
    const isValidPhoneBR = (value) => {
      const d = onlyDigits(value);
      if (d.length !== 10 && d.length !== 11) return false;
      const ddd = d.slice(0,2);
      if (ddd[0] === '0') return false;
      if (d.length === 11 && d[2] !== '9') return false;
      return true;
    };

    /** Aplica máscara ao digitar/colar */
    const applyPhoneMask = (input) => {
      const start = input.selectionStart;
      const prev  = input.value;
      input.value = formatPhoneBR(prev);

      // Ajuste simples do cursor (melhor que pular para o fim)
      const diff = input.value.length - prev.length;
      input.setSelectionRange(start + diff, start + diff);
    };

    /** Ajuda a sinalizar/limpar erro visual + aria */
    const setFieldError = (el, msg = '') => {
      if (!el) return;
      el.setCustomValidity(msg || '');
      // borda visual (mantém padrão que você já usa)
      el.style.borderColor = msg ? '#e11d2e' : 'rgba(255,255,255,.12)';
      // reverte assim que o usuário corrigir
      const reset = () => {
        el.setCustomValidity('');
        el.style.borderColor = 'rgba(255,255,255,.12)';
      };
      el.addEventListener('input', reset, { once: true });
      el.addEventListener('change', reset, { once: true });
    };

    /** Monta mensagem para o WhatsApp */
    const buildWhatsMessage = () => {
      const nome     = (elNome?.value || '').trim();
      const telefone = (elTel?.value || '').trim();
      const servico  = elServico?.value || '';
      const mensagem = (elMsg?.value || '').trim();

      return [
        'Olá! Gostaria de agendar um horário.',
        `• Nome: ${nome}`,
        `• Telefone: ${telefone}`,
        `• Serviço: ${servico}`,
        mensagem ? `• Mensagem: ${mensagem}` : null
      ].filter(Boolean).join('\n');
    };

    /** Antispam simples de envio: desabilita botão por alguns segundos */
    const disableSubmitTemporarily = (formEl) => {
      const btn = formEl?.querySelector('button[type="submit"]');
      if (!btn || btn.disabled) return;
      btn.disabled = true;
      btn.dataset.busy = 'true';
      setTimeout(() => {
        btn.disabled = false;
        btn.dataset.busy = 'false';
      }, 2500);
    };

    // Máscara e limpeza de caracteres inválidos no telefone
    if (elTel) {
      elTel.addEventListener('input', () => applyPhoneMask(elTel));
      elTel.addEventListener('paste', (e) => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData('text');
        elTel.value = formatPhoneBR(text);
      });
      // Corrige máscara ao sair do campo
      elTel.addEventListener('blur', () => {
        elTel.value = formatPhoneBR(elTel.value);
      });
    }

    // Validação ao enviar
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();

        let valid = true;

        // Nome
        if (!elNome || elNome.value.trim() === '') {
          valid = false;
          setFieldError(elNome, 'Informe seu nome.');
        }

        // Serviço
        if (!elServico || !elServico.value) {
          valid = false;
          setFieldError(elServico, 'Selecione um serviço.');
        }

        // Telefone
        if (!elTel || elTel.value.trim() === '') {
          valid = false;
          setFieldError(elTel, 'Informe seu telefone com DDD.');
        } else if (!isValidPhoneBR(elTel.value)) {
          valid = false;
          setFieldError(elTel, 'Telefone inválido. Use (DD) 9XXXX-XXXX ou (DD) XXXX-XXXX.');
        }

        // Mostra mensagens nativas se houverem erros
        if (!valid) {
          (elNome && !elNome.checkValidity()) && elNome.reportValidity();
          (elTel && !elTel.checkValidity()) && elTel.reportValidity();
          (elServico && !elServico.checkValidity()) && elServico.reportValidity();
          return;
        }

        // Antispam: evita múltiplos cliques
        disableSubmitTemporarily(form);

        // Abre WhatsApp com mensagem montada
        const texto = buildWhatsMessage();
        const phone = getConfig().phones[0];
        const url   = buildWhatsUrl(phone, texto);

        try {
          window.open(url, '_blank', 'noopener');
        } catch {
          // Fallback: navega no mesmo tab se pop-up for bloqueado
          window.location.href = url;
        }
      });
    }


    /* 06) Acessibilidade & pequenos ajustes ------------------------------- */

    // Garante ALT e evita arrasto de imagens
    $$('img').forEach(img => {
      if (!img.getAttribute('alt')) img.setAttribute('alt', '');
      img.setAttribute('draggable', 'false');
    });
  });
})();
