(function () {
  'use strict';

  const STORAGE_KEY = 'mi-lang';
  const SUPPORTED = ['en', 'ar'];

  function getInitialLang() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED.includes(saved)) return saved;
    const nav = (navigator.language || 'en').toLowerCase();
    return nav.startsWith('ar') ? 'ar' : 'en';
  }

  function applyLang(lang) {
    const dict = window.I18N[lang];
    if (!dict) return;

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] != null) {
        el.innerHTML = dict[key];
      }
    });

    document.querySelectorAll('[data-logo]').forEach(img => {
      img.src = 'assets/logo-' + lang + '.png';
    });

    const titles = {
      en: 'Mohamed Ibrahim Initiative — Advancing Young Scientists',
      ar: 'مبادرة محمد إبراهيم — لدعم الجيل القادم من العلماء'
    };
    document.title = titles[lang];

    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      const cur = toggle.querySelector('.lang-current');
      const other = toggle.querySelector('.lang-other');
      if (lang === 'ar') {
        cur.textContent = 'ع';
        other.textContent = 'EN';
        toggle.setAttribute('aria-label', 'التبديل إلى الإنجليزية');
      } else {
        cur.textContent = 'EN';
        other.textContent = 'ع';
        toggle.setAttribute('aria-label', 'Switch to Arabic');
      }
    }

    localStorage.setItem(STORAGE_KEY, lang);
  }

  function initLangToggle() {
    const btn = document.getElementById('lang-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = document.documentElement.lang === 'ar' ? 'en' : 'ar';
      applyLang(next);
    });
  }

  function initNavToggle() {
    const btn = document.querySelector('.nav-toggle');
    const list = document.getElementById('nav-list');
    if (!btn || !list) return;
    btn.addEventListener('click', () => {
      const open = list.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    list.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        list.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    const targets = document.querySelectorAll('.section, .card, .panel, .awardee, .hero-text, .hero-portrait');
    targets.forEach(t => t.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(t => io.observe(t));
  }

  function initForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;
    const feedback = document.getElementById('cf-feedback');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const lang = document.documentElement.lang;
      const dict = window.I18N[lang] || window.I18N.en;

      const data = new FormData(form);
      const name = (data.get('name') || '').toString().trim();
      const email = (data.get('email') || '').toString().trim();
      const subject = (data.get('subject') || '').toString().trim();
      const message = (data.get('message') || '').toString().trim();

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!name || !emailOk || !subject || !message) {
        feedback.textContent = dict.formError;
        feedback.className = 'form-feedback error';
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      feedback.textContent = dict.formSending;
      feedback.className = 'form-feedback';

      // ponytail: Web3Forms relays to info@ — no backend needed on a static host.
      // The access key is public by design (it only allows sending to the inbox it was issued for).
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: '63ff8dd9-0173-42e2-8a58-24e0f6d80b53',
          from_name: 'Mohamed Ibrahim Initiative website',
          subject, name, email, message
        })
      })
        .then(r => r.json())
        .then(res => {
          if (!res.success) throw new Error(res.message);
          feedback.textContent = dict.formSuccess;
          feedback.className = 'form-feedback success';
          form.reset();
        })
        .catch(() => {
          feedback.textContent = dict.formFailed;
          feedback.className = 'form-feedback error';
        })
        .finally(() => { btn.disabled = false; });
    });
  }

  function initCounter() {
    const el = document.getElementById('visit-counter');
    const count = document.getElementById('visit-count');
    if (!el || !count) return;
    // ponytail: GoatCounter already counts unique visitors, so its `count` IS the
    // unique-visitor total (`count_unique` is a deprecated alias). Read-only — the
    // async count.js tag does the recording, this call never inflates the number.
    // 403s until "allow using the visitor counter" is on in the site settings.
    // start= is REQUIRED: with no date range the endpoint answers 0, not the total.
    // GoatCounter caches this response ~4h, keyed on start= and ignoring unknown
    // params, so one fixed date pins a stale number. Every date before launch
    // (2026-05-15) returns the same all-time total, so rotate hourly through 90 of
    // them to bound staleness at ~1h. ponytail: ceiling is 1h; drop the rotation
    // and accept a 4h lag if this ever looks like hammering their cache.
    const bucket = Math.floor(Date.now() / 3600e3) % 90;
    const start = new Date(Date.UTC(2020, 0, 1) + bucket * 864e5).toISOString().slice(0, 10);
    fetch('https://mohamedibrahiminitiative.goatcounter.com/counter/TOTAL.json?start=' + start)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => {
        // ponytail: hide at zero — "0 visitors" on a live site reads as broken.
        if (d && d.count && d.count !== '0') {
          count.textContent = d.count; // already thousands-separated
          el.hidden = false;
        }
      })
      .catch(() => {}); // stay hidden if stats are unavailable
  }

  function initYear() {
    const el = document.getElementById('year');
    if (el) el.textContent = new Date().getFullYear();
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyLang(getInitialLang());
    initLangToggle();
    initNavToggle();
    initReveal();
    initForm();
    initYear();
    initCounter();
  });
})();
