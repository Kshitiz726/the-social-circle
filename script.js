/* The Social Circle: page behaviour. No libraries needed. */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = window.matchMedia('(min-width: 901px) and (min-height: 640px)');
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ---------- Navigation: hide on scroll down, show on scroll up ---------- */
  function initNav() {
    const nav = $('#site-nav');
    const toggle = $('.nav-toggle', nav);
    const icon = $('ion-icon', toggle);
    let last = window.scrollY;

    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (icon) icon.setAttribute('name', open ? 'close-outline' : 'menu-outline');
      if (open) nav.classList.remove('is-hidden');
    };

    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    $$('#nav-menu a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
    });

    return () => {
      const y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 40);
      if (Math.abs(y - last) < 6) return;
      if (y < 160 || y < last) nav.classList.remove('is-hidden');
      else if (!nav.classList.contains('is-open')) nav.classList.add('is-hidden');
      last = y;
    };
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    const items = $$('[data-reveal], [data-reveal-statement]');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Videos: load and play only while on screen ---------- */
  function initVideos() {
    const videos = $$('video[data-lazy-video]');
    if (!('IntersectionObserver' in window)) {
      videos.forEach((v) => { v.preload = 'auto'; v.play().catch(() => {}); });
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(({ target: video, isIntersecting }) => {
        // Phones and tablets show the poster for the full-bleed card backgrounds
        // instead of decoding several videos at once.
        const posterOnly = video.closest('.cine-card') && !isDesktop.matches;
        if (isIntersecting && !posterOnly) {
          if (video.preload !== 'auto') { video.preload = 'auto'; video.load(); }
          if (!reduceMotion) video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    }, { rootMargin: '200px 0px' });
    videos.forEach((v) => io.observe(v));

    // The hero autoplays; stop it once it's off screen to save battery.
    const hero = $('.hero video');
    if (hero) {
      if (reduceMotion) hero.pause();
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !reduceMotion) hero.play().catch(() => {});
        else hero.pause();
      }).observe(hero);
    }
  }

  /* ---------- Client logo marquee: duplicate the set for a seamless loop ---------- */
  function initMarquee() {
    $$('[data-clone-of="prev"]').forEach((slot) => {
      const source = slot.previousElementSibling;
      if (!source) return;
      slot.innerHTML = source.innerHTML;
      $$('img', slot).forEach((img) => { img.alt = ''; });
    });
  }

  /* ---------- Case studies: tabs ---------- */
  function initCaseStudies() {
    const tabs = $$('.cs-tab');
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        panel.classList.toggle('is-active', on);
      });
      if (focus) tab.focus();
      // keep the chosen tab in view when the tab row scrolls sideways on phones
      const row = tab.parentElement;
      if (row.scrollWidth > row.clientWidth) {
        row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (e.key === 'Home') select(tabs[0], true);
        else if (e.key === 'End') select(tabs[tabs.length - 1], true);
        else if (step) select(tabs[(i + step + tabs.length) % tabs.length], true);
        else return;
        e.preventDefault();
      });
    });
  }

  /* ---------- Disciplines: steps through services as the section scrolls ---------- */
  function initDisciplines() {
    const section = $('#disciplines');
    const items = $$('.service-item', section);
    const detail = $('#discipline-detail');
    const glow = $('.disciplines-glow', section);
    const intro = detail.innerHTML;
    let active = -1;
    let swapTimer;

    const show = (index) => {
      if (index === active) return;
      active = index;
      items.forEach((el, i) => el.classList.toggle('is-active', i === index));
      const item = items[index];
      if (glow && item) glow.style.setProperty('--glow', item.dataset.glow);
      if (!isDesktop.matches) return;
      clearTimeout(swapTimer);
      detail.classList.add('is-swapping');
      swapTimer = setTimeout(() => {
        detail.innerHTML = item
          ? `<h2 class="display">${item.dataset.title}</h2><p>${$('p', item).innerHTML}</p>`
          : intro;
        detail.classList.remove('is-swapping');
      }, 220);
    };

    items.forEach((item, i) => item.addEventListener('mouseenter', () => isDesktop.matches && show(i)));

    const applyMode = () => {
      section.classList.toggle('is-pinned', isDesktop.matches && !reduceMotion);
      if (!isDesktop.matches) {
        clearTimeout(swapTimer);
        detail.classList.remove('is-swapping');
        detail.innerHTML = intro;
        items.forEach((el) => el.classList.remove('is-active'));
        active = -1;
      }
    };
    applyMode();
    isDesktop.addEventListener('change', applyMode);

    return () => {
      if (!section.classList.contains('is-pinned')) return;
      const rect = section.getBoundingClientRect();
      const range = rect.height - window.innerHeight;
      if (range <= 0) return;
      const progress = clamp(-rect.top / range, 0, 0.999);
      show(Math.floor(progress * items.length));
    };
  }

  /* ---------- Stacking cards: earlier card shrinks and dims as the next covers it ---------- */
  function initStacks() {
    const pairs = [];
    $$('.stack').forEach((stack) => {
      const cards = $$('.cine-card', stack);
      cards.slice(0, -1).forEach((card, i) => pairs.push([card, cards[i + 1]]));
    });

    return () => {
      const vh = window.innerHeight;
      pairs.forEach(([card, next]) => {
        if (!isDesktop.matches || reduceMotion) {
          card.style.transform = '';
          card.style.removeProperty('--dim');
          return;
        }
        const p = clamp(1 - next.getBoundingClientRect().top / vh, 0, 1);
        card.style.transform = p ? `scale(${1 - p * 0.06})` : '';
        card.style.setProperty('--dim', (p * 0.55).toFixed(3));
      });
    };
  }

  /* ---------- Stat counters ---------- */
  function initCounters() {
    const nums = $$('[data-count]');
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    nums.forEach((n) => { n.textContent = '0'; });
    const io = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        io.unobserve(target);
        const end = Number(target.dataset.count);
        const start = performance.now();
        const tick = (now) => {
          const t = clamp((now - start) / 1800, 0, 1);
          target.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    nums.forEach((n) => io.observe(n));
  }

  /* ---------- Testimonials: duplicate each column so the scroll loops ---------- */
  function initTestimonials() {
    $$('.t-col').forEach((col) => {
      [...col.children].forEach((card) => {
        const copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        col.appendChild(copy);
      });
    });
  }

  /* ---------- Contact form: opens a pre-filled Gmail draft ---------- */
  function initForm() {
    const form = $('#strategy-form');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const enc = (v) => encodeURIComponent(v || '');
      const body = [
        'Hi The Social Circle Team,', '',
        `Name: ${d.get('fullName')}`,
        `Business: ${d.get('businessName')}`,
        `Email: ${d.get('email')}`,
        `Phone: ${d.get('phone') || 'N/A'}`,
        `Industry: ${d.get('industry') || 'N/A'}`, '',
        'Message:', d.get('message') || '', '',
        'Best regards,', d.get('fullName'),
      ].join('\n');
      const url = 'https://mail.google.com/mail/?view=cm&fs=1&to=admin@thesocialcircle.io'
        + `&su=${enc(`Strategy Call Request from ${d.get('businessName')}`)}`
        + `&body=${enc(body)}`;
      window.open(url, '_blank', 'noopener');
      form.hidden = true;
      $('#form-success').hidden = false;
    });
  }

  /* ---------- AI assistant panel ---------- */
  function initAssistant() {
    const URL = 'https://chatgpt.com/b/the-social-circle';
    const panel = $('#ai-panel');
    const launcher = $('#ai-launcher');
    const note = $('#ai-copied');
    if (!panel || !launcher) return;

    const toggle = (open) => {
      panel.hidden = !open;
      launcher.setAttribute('aria-expanded', String(open));
      if (open) $('#ai-start').focus();
    };
    launcher.addEventListener('click', () => toggle(panel.hidden));
    $('#ai-close').addEventListener('click', () => { toggle(false); launcher.focus(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panel.hidden) { toggle(false); launcher.focus(); }
    });
    // Chips copy the question so it can be pasted straight into the chat.
    $$('.ai-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        window.open(URL, '_blank', 'noopener');
        navigator.clipboard?.writeText(chip.textContent.trim())
          .then(() => { note.textContent = 'Question copied. Paste it into the chat.'; })
          .catch(() => {});
      });
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    initMarquee();
    initTestimonials();
    initReveal();
    initVideos();
    initCaseStudies();
    initCounters();
    initForm();
    initAssistant();

    const onScrollFns = [initNav(), initDisciplines(), initStacks()];
    let ticking = false;
    const update = () => {
      ticking = false;
      onScrollFns.forEach((fn) => fn());
    };
    const request = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    isDesktop.addEventListener('change', request);
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
