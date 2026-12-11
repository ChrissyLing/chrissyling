/* ==========================================================================
   CHRISSY ZHU · FANCY PREVIEW (Original Editorial + 3 Refined Features)
   1. Pull-Cord Light/Dark Theme Switch
   2. Direct Editorial Sticker Stamper
   3. Quick-Message Mailto Composer
   ========================================================================== */

(() => {
  'use strict';

  const THEME_STORAGE_KEY = 'chrissy_editorial_theme_v1';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    lang: 'zh',
    theme: 'light', // 'light' | 'dark'
    stampMode: true,
    stampIdx: 0,
    stampCount: 0,
    curtainPct: 0,
    curtainOpening: false,
    slotSelection: [0, 0, 0],
    slotHasSpun: false,
    slotSpinning: false,
  };

  // ------------------------------------------------------------------------
  // 0. SUBTLE WEB AUDIO (Tactile Switch Click & Paper Stamp Thump)
  // ------------------------------------------------------------------------
  let audioCtx = null;

  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playMechanicalClick() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(340, now);
    osc1.frequency.exponentialRampToValueAtTime(160, now + 0.04);
    g1.gain.setValueAtTime(0.06, now);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.05);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(720, now + 0.03);
    g2.gain.setValueAtTime(0.04, now + 0.03);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now + 0.03);
    osc2.stop(now + 0.09);
  }

  function playStampThump() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.065);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playIntroRevealChord() {
    playMechanicalClick();
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Warm Fmaj9 editorial bloom
    const notes = [349.23, 440.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      g.gain.setValueAtTime(0.0001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.035, now + idx * 0.045 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.9);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.95);
    });
  }

  function playSlotTick(pitchStep = 0) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 460 + pitchStep * 75;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.025);
    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  function playSlotChime() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const startAt = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(0.036, startAt + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.38);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.42);
    });
  }

  // ------------------------------------------------------------------------
  // 1. TYPEWRITER & BILINGUAL SWITCH (Preserves Original Behavior)
  // ------------------------------------------------------------------------
  const rolesZh = ['AI 商业化与国际业务', '产品策略与运营', '内容创作与摄影'];
  const rolesEn = ['AI Commercialization', 'Global GTM & Operations', 'Product & Creative Work'];
  let roleIdx = 0;
  let charIdx = 0;
  let isDeleting = false;
  const typewriterEl = document.getElementById('typewriter');

  function runTypewriter() {
    if (!typewriterEl) return;
    const currentRoles = state.lang === 'zh' ? rolesZh : rolesEn;
    const fullTxt = currentRoles[roleIdx] || '';

    if (isDeleting) {
      typewriterEl.textContent = fullTxt.substring(0, charIdx - 1);
      charIdx -= 1;
    } else {
      typewriterEl.textContent = fullTxt.substring(0, charIdx + 1);
      charIdx += 1;
    }

    let speed = isDeleting ? 100 : 200;
    if (!isDeleting && charIdx === fullTxt.length) {
      isDeleting = true;
      speed = 2000;
    } else if (isDeleting && charIdx === 0) {
      isDeleting = false;
      roleIdx = (roleIdx + 1) % currentRoles.length;
      speed = 500;
    }

    setTimeout(runTypewriter, speed);
  }

  function updatePullCordLabel() {
    const tag = document.getElementById('pull-cord-tag');
    if (!tag) return;
    if (state.theme === 'dark') {
      tag.textContent = state.lang === 'zh' ? '拉绳回日光' : 'Daylight';
    } else {
      tag.textContent = state.lang === 'zh' ? '拉绳切暗房' : 'Pull light';
    }
  }

  function setLanguage(lang) {
    state.lang = lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

    const zhBadge = document.getElementById('lang-zh');
    const enBadge = document.getElementById('lang-en');
    if (zhBadge) zhBadge.classList.toggle('active', lang === 'zh');
    if (enBadge) enBadge.classList.toggle('active', lang === 'en');

    document.querySelectorAll('[data-zh][data-en]').forEach((el) => {
      if (el.classList.contains('bilingual') || el.id === 'pull-cord-tag' || el.id === 'stamp-toggle-label') return;
      el.textContent = el.getAttribute(lang === 'zh' ? 'data-zh' : 'data-en');
    });

    document.querySelectorAll('[data-zh-ph][data-en-ph]').forEach((el) => {
      el.setAttribute('placeholder', el.getAttribute(lang === 'zh' ? 'data-zh-ph' : 'data-en-ph'));
    });

    document.querySelectorAll('.bilingual').forEach((el) => {
      const zhSpan = el.querySelector('.lang-zh');
      const enSpan = el.querySelector('.lang-en');
      if (zhSpan && enSpan) {
        zhSpan.classList.toggle('lang-hidden', lang !== 'zh');
        enSpan.classList.toggle('lang-hidden', lang === 'zh');
      }
    });

    updatePullCordLabel();
    updateStampUI();
    updateCurtainCounterLabel();
    renderSlotDisplay();
    roleIdx = 0;
    charIdx = 0;
    isDeleting = false;
  }

  const langSwitchBtn = document.getElementById('lang-switch-btn');
  if (langSwitchBtn) {
    langSwitchBtn.addEventListener('click', () => {
      setLanguage(state.lang === 'zh' ? 'en' : 'zh');
    });
  }

  // ------------------------------------------------------------------------
  // 2. FEATURE 1: EDITORIAL PULL-CORD THEME SWITCH
  // ------------------------------------------------------------------------
  const pullCordBtn = document.getElementById('pull-cord-btn');
  const themeBurst = document.getElementById('theme-burst');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme, withBurst = false) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', state.theme === 'dark' ? '#14151f' : '#f5f1e9');
    }
    if (pullCordBtn) {
      pullCordBtn.setAttribute('aria-pressed', String(state.theme === 'dark'));
    }
    updatePullCordLabel();

    if (withBurst && themeBurst && !reduceMotion.matches) {
      themeBurst.classList.remove('is-bursting');
      void themeBurst.offsetWidth;
      themeBurst.classList.add('is-bursting');
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch (_) {
      // Ignore storage failures
    }
  }

  function triggerPullSwitch() {
    playMechanicalClick();
    if (pullCordBtn) {
      pullCordBtn.classList.add('is-pulled');
      setTimeout(() => pullCordBtn.classList.remove('is-pulled'), 300);
    }
    applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
  }

  if (pullCordBtn) {
    let cordStartY = null;

    pullCordBtn.addEventListener('pointerdown', (e) => {
      cordStartY = e.clientY;
      pullCordBtn.setPointerCapture(e.pointerId);
    });

    pullCordBtn.addEventListener('pointermove', (e) => {
      if (cordStartY === null) return;
      if (e.clientY - cordStartY > 10) {
        pullCordBtn.classList.add('is-pulled');
      }
    });

    pullCordBtn.addEventListener('pointerup', () => {
      if (cordStartY !== null) {
        cordStartY = null;
        triggerPullSwitch();
      }
    });

    pullCordBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerPullSwitch();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 3. FEATURE 2: DIRECT EDITORIAL STICKER STAMPER
  // ------------------------------------------------------------------------
  const STAMPS = [
    {
      name: 'cz® ARCHIVE',
      svg: `<svg viewBox="0 0 90 90" aria-hidden="true">
        <circle cx="45" cy="45" r="38" fill="#f5f1e9" stroke="#b7432b" stroke-width="2.5"/>
        <circle cx="45" cy="45" r="31" fill="none" stroke="#b7432b" stroke-width="1" stroke-dasharray="3 2.5"/>
        <text x="45" y="42" text-anchor="middle" fill="#29202d" font-family="Georgia,serif" font-style="italic" font-size="18" font-weight="600">cz®</text>
        <text x="45" y="57" text-anchor="middle" fill="#b7432b" font-family="Inter,sans-serif" font-size="7.5" letter-spacing="1.6" font-weight="700">ARCHIVE</text>
      </svg>`,
    },
    {
      name: 'BEIJING · 2026',
      svg: `<svg viewBox="0 0 96 90" aria-hidden="true">
        <rect x="6" y="20" width="84" height="50" rx="6" fill="#29202d" stroke="#e9a284" stroke-width="2"/>
        <line x1="12" y1="30" x2="84" y2="30" stroke="#e9a284" stroke-width="0.9" stroke-opacity="0.6"/>
        <text x="48" y="47" text-anchor="middle" fill="#f5f1e9" font-family="Inter,sans-serif" font-size="9.5" letter-spacing="1.5" font-weight="700">BEIJING</text>
        <text x="48" y="61" text-anchor="middle" fill="#e9a284" font-family="Georgia,serif" font-style="italic" font-size="10">· 2026 ·</text>
      </svg>`,
    },
    {
      name: '35MM · FILM',
      svg: `<svg viewBox="0 0 92 90" aria-hidden="true">
        <rect x="8" y="18" width="76" height="54" rx="4" fill="#ece6dc" stroke="#29202d" stroke-width="2"/>
        <rect x="14" y="23" width="8" height="5" fill="#29202d" rx="1"/>
        <rect x="28" y="23" width="8" height="5" fill="#29202d" rx="1"/>
        <rect x="56" y="23" width="8" height="5" fill="#29202d" rx="1"/>
        <rect x="70" y="23" width="8" height="5" fill="#29202d" rx="1"/>
        <text x="46" y="49" text-anchor="middle" fill="#b7432b" font-family="Inter,sans-serif" font-size="10" letter-spacing="1.2" font-weight="700">35MM</text>
        <text x="46" y="62" text-anchor="middle" fill="#29202d" font-family="Inter,sans-serif" font-size="8" letter-spacing="1.6">FILM</text>
      </svg>`,
    },
    {
      name: 'AI × GTM',
      svg: `<svg viewBox="0 0 94 90" aria-hidden="true">
        <rect x="7" y="24" width="80" height="42" rx="21" fill="#b7432b" stroke="#29202d" stroke-width="2"/>
        <text x="47" y="49" text-anchor="middle" fill="#f5f1e9" font-family="Inter,sans-serif" font-size="11.5" letter-spacing="1.1" font-weight="700">AI × GTM</text>
      </svg>`,
    },
    {
      name: 'BFSU ’27',
      svg: `<svg viewBox="0 0 90 90" aria-hidden="true">
        <path d="M45 10 L76 22 V46 C76 64 62 76 45 81 C28 76 14 64 14 46 V22 Z" fill="#c2c6a9" stroke="#29202d" stroke-width="2"/>
        <text x="45" y="45" text-anchor="middle" fill="#29202d" font-family="Inter,sans-serif" font-size="10.5" letter-spacing="1" font-weight="700">BFSU</text>
        <text x="45" y="59" text-anchor="middle" fill="#b7432b" font-family="Georgia,serif" font-style="italic" font-size="12" font-weight="600">’27</text>
      </svg>`,
    },
    {
      name: 'Making connections.',
      svg: `<svg viewBox="0 0 116 90" aria-hidden="true">
        <rect x="6" y="24" width="104" height="42" rx="4" fill="#f5f1e9" stroke="#29202d" stroke-width="1.8"/>
        <text x="58" y="43" text-anchor="middle" fill="#29202d" font-family="Georgia,serif" font-style="italic" font-size="11.5">Making</text>
        <text x="58" y="57" text-anchor="middle" fill="#b7432b" font-family="Georgia,serif" font-style="italic" font-size="11.5">connections.</text>
      </svg>`,
    },
  ];

  const stampLayer = document.getElementById('stamp-layer');
  const stampToggleBtn = document.getElementById('stamp-toggle-btn');
  const stampToggleLabel = document.getElementById('stamp-toggle-label');
  const stampToolbar = document.getElementById('stamp-toolbar');
  const stampCountBadge = document.getElementById('stamp-count-badge');
  const stampNextPreview = document.getElementById('stamp-next-preview');
  const stampNextBtn = document.getElementById('stamp-next-btn');
  const stampClearBtn = document.getElementById('stamp-clear-btn');
  const stampDoneBtn = document.getElementById('stamp-done-btn');

  // Intro Curtain refs (also referenced by stamp guard & setLanguage)
  const introCurtain = document.getElementById('intro-curtain');
  const curtainSpotlight = document.getElementById('curtain-spotlight');
  const curtainEyes = document.getElementById('curtain-eyes');
  const curtainCounter = document.getElementById('curtain-counter');
  const introCordBtn = document.getElementById('intro-cord-btn');
  const introSkipBtn = document.getElementById('intro-skip-btn');
  const introReplayBtn = document.getElementById('intro-replay-btn');
  let curtainCounterTimer = null;

  function updateCurtainCounterLabel() {
    if (!curtainCounter) return;
    const pctStr = String(state.curtainPct).padStart(2, '0');
    const readySuffix = state.curtainPct >= 100 ? ' · READY' : '';
    curtainCounter.textContent = state.lang === 'zh'
      ? `暗房显影中 ${pctStr}%${readySuffix}`
      : `developing portfolio... ${pctStr}%${readySuffix}`;
  }

  function updateStampUI() {
    if (stampToggleBtn) {
      stampToggleBtn.setAttribute('aria-pressed', String(state.stampMode));
    }
    if (stampToggleLabel) {
      if (state.stampMode) {
        stampToggleLabel.textContent = state.lang === 'zh' ? '盖章中' : 'Stamping';
      } else {
        stampToggleLabel.textContent = state.lang === 'zh' ? '盖章' : 'Stamp';
      }
    }
    if (stampToolbar) {
      stampToolbar.hidden = !(state.stampMode && state.stampCount > 0);
    }
    document.body.classList.toggle('is-stamp-mode', state.stampMode);
    if (stampCountBadge) {
      stampCountBadge.textContent = String(state.stampCount);
    }
    if (stampNextPreview) {
      stampNextPreview.innerHTML = STAMPS[state.stampIdx % STAMPS.length].svg;
    }
  }

  function setStampMode(next) {
    state.stampMode = Boolean(next);
    playMechanicalClick();
    updateStampUI();
  }

  if (stampToggleBtn) {
    stampToggleBtn.addEventListener('click', () => {
      setStampMode(!state.stampMode);
    });
  }

  if (stampNextBtn) {
    stampNextBtn.addEventListener('click', () => {
      state.stampIdx = (state.stampIdx + 1) % STAMPS.length;
      playMechanicalClick();
      updateStampUI();
    });
  }

  if (stampClearBtn) {
    stampClearBtn.addEventListener('click', () => {
      if (stampLayer) stampLayer.innerHTML = '';
      state.stampCount = 0;
      playMechanicalClick();
      updateStampUI();
    });
  }

  if (stampDoneBtn) {
    stampDoneBtn.addEventListener('click', () => {
      setStampMode(false);
    });
  }

  document.addEventListener('click', (e) => {
    if (!state.stampMode || !stampLayer) return;
    if (introCurtain && !introCurtain.hidden) return;
    if (e.target.closest('a, button, input, textarea, select, label, iframe, .stamp-toolbar, #lightbox, #main-nav, .top-controls, .wordmark-group, .pull-cord-wrap, #intro-curtain, .gallery-item, .xhs-profile-link, .mockup, .editorial-slot-machine')) {
      return;
    }

    const stampDef = STAMPS[state.stampIdx % STAMPS.length];
    const el = document.createElement('div');
    el.className = 'dropped-stamp';
    el.style.left = `${e.pageX}px`;
    el.style.top = `${e.pageY}px`;
    el.style.setProperty('--stamp-rot', `${Math.round(Math.random() * 20 - 10)}deg`);
    el.innerHTML = stampDef.svg;
    stampLayer.appendChild(el);

    state.stampCount += 1;
    state.stampIdx = (state.stampIdx + 1) % STAMPS.length;
    playStampThump();
    updateStampUI();
  });

  // ------------------------------------------------------------------------
  // 4. FEATURE 3: QUICK-MESSAGE MAILTO COMPOSER
  // ------------------------------------------------------------------------
  const quickMailForm = document.getElementById('quick-mail-form');
  const quickMsgInput = document.getElementById('quick-msg-input');
  const quickCopyBtn = document.getElementById('quick-copy-btn');
  const quickMailStatus = document.getElementById('quick-mail-status');

  if (quickMailForm && quickMsgInput) {
    quickMailForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rawMsg = quickMsgInput.value.trim();
      const bodyText = rawMsg || (state.lang === 'zh'
        ? '你好祝凌昀，看到你的个人网站，想和你聊聊合作或机会！'
        : 'Hi Chrissy, saw your portfolio and would love to connect!');
      const subject = encodeURIComponent('Hi Chrissy — From Your Portfolio');
      const body = encodeURIComponent(bodyText);

      if (quickMailStatus) {
        quickMailStatus.textContent = state.lang === 'zh'
          ? '正在唤醒邮件客户端 → 202320102018@bfsu.edu.cn'
          : 'Opening your email app → 202320102018@bfsu.edu.cn';
      }
      playMechanicalClick();
      window.location.href = `mailto:202320102018@bfsu.edu.cn?subject=${subject}&body=${body}`;
    });
  }

  if (quickCopyBtn) {
    quickCopyBtn.addEventListener('click', () => {
      const email = '202320102018@bfsu.edu.cn';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).catch(() => {});
      }
      playMechanicalClick();
      if (quickMailStatus) {
        quickMailStatus.textContent = state.lang === 'zh'
          ? '已复制邮箱 202320102018@bfsu.edu.cn ✓'
          : 'Copied 202320102018@bfsu.edu.cn ✓';
      }
    });
  }

  // ------------------------------------------------------------------------
  // 4B. FEATURE 4: EDITORIAL COLLAB IDEA SLOT MACHINE
  // ------------------------------------------------------------------------
  const SLOT_REELS = [
    [
      ['AI 商业化', 'AI GTM'],
      ['策略运营', 'Strategy Ops'],
      ['品牌增长', 'Brand Growth'],
      ['视觉叙事', 'Visual Storytelling'],
      ['海外拓展', 'Global Expansion'],
    ],
    [
      ['Dify Agent', 'Dify Agent'],
      ['SQL 归因', 'SQL Analytics'],
      ['LLM 成本测算', 'LLM Cost Modeling'],
      ['胶片摄影', '35mm Film'],
      ['小红书内容', 'Redbook Content'],
    ],
    [
      ['一起做项目', 'Build a Project'],
      ['约杯咖啡', 'Grab Coffee'],
      ['聊聊实习机会', 'Chat Roles'],
      ['互换灵感', 'Swap Ideas'],
      ['内容共创', 'Co-create'],
    ],
  ];

  const slotReelEls = [0, 1, 2].map((i) => document.getElementById(`reel-${i}`));
  const slotResultEl = document.getElementById('slot-result');
  const slotPullBtn = document.getElementById('slot-pull-btn');
  const slotFillBtn = document.getElementById('slot-fill-btn');
  const slotVisualSelection = [0, 0, 0];

  function getSlotLabels(selection, lang) {
    const langIdx = lang === 'zh' ? 0 : 1;
    return SLOT_REELS.map((pool, reelIdx) => {
      const item = pool[selection[reelIdx] % pool.length] || pool[0];
      return item[langIdx];
    });
  }

  function renderSlotDisplay() {
    const langIdx = state.lang === 'zh' ? 0 : 1;
    slotReelEls.forEach((reelEl, idx) => {
      if (!reelEl) return;
      const valEl = reelEl.querySelector('.slot-reel-value') || reelEl;
      const activeIdx = reelEl.classList.contains('is-spinning')
        ? slotVisualSelection[idx]
        : state.slotSelection[idx];
      const item = SLOT_REELS[idx][activeIdx % SLOT_REELS[idx].length] || SLOT_REELS[idx][0];
      valEl.textContent = item[langIdx];
    });

    if (slotPullBtn) {
      slotPullBtn.textContent = state.slotSpinning
        ? (state.lang === 'zh' ? '灵感抽取中…' : 'Spinning…')
        : (state.lang === 'zh' ? '拉动拉杆 ✦' : 'Pull Lever ✦');
      slotPullBtn.disabled = state.slotSpinning;
      if (state.slotSpinning) {
        slotPullBtn.setAttribute('aria-busy', 'true');
      } else {
        slotPullBtn.removeAttribute('aria-busy');
      }
    }

    if (slotFillBtn) {
      slotFillBtn.hidden = !state.slotHasSpun;
      slotFillBtn.disabled = state.slotSpinning;
    }

    if (slotResultEl) {
      if (state.slotSpinning) {
        slotResultEl.classList.remove('is-ready');
        slotResultEl.textContent = state.lang === 'zh'
          ? '正在组合方向、工具栈与互动方式…'
          : 'Mixing domains, craft, and ways to connect…';
      } else if (state.slotHasSpun) {
        const [domain, craft, action] = getSlotLabels(state.slotSelection, state.lang);
        slotResultEl.classList.add('is-ready');
        slotResultEl.textContent = state.lang === 'zh'
          ? `今日切入点：用「${domain}」结合「${craft}」→「${action}」`
          : `Starter: "${domain}" + "${craft}" → "${action}"`;
      } else {
        slotResultEl.classList.remove('is-ready');
        slotResultEl.textContent = state.lang === 'zh'
          ? '拉动拉杆，抽一个今天可以聊的切入点 →'
          : 'Pull the lever to spin a conversation starter →';
      }
    }
  }

  function pickNextSlotTargets() {
    let next = SLOT_REELS.map((pool) => Math.floor(Math.random() * pool.length));
    if (
      state.slotHasSpun
      && next[0] === state.slotSelection[0]
      && next[1] === state.slotSelection[1]
      && next[2] === state.slotSelection[2]
    ) {
      const bumpReel = Math.floor(Math.random() * 3);
      next[bumpReel] = (next[bumpReel] + 1) % SLOT_REELS[bumpReel].length;
    }
    return next;
  }

  function spinCollabSlot() {
    if (state.slotSpinning || slotReelEls.some((el) => !el)) return;

    const targets = pickNextSlotTargets();
    playMechanicalClick();

    if (reduceMotion.matches) {
      state.slotSelection = targets;
      slotVisualSelection[0] = targets[0];
      slotVisualSelection[1] = targets[1];
      slotVisualSelection[2] = targets[2];
      state.slotHasSpun = true;
      state.slotSpinning = false;
      renderSlotDisplay();
      playSlotChime();
      return;
    }

    state.slotSpinning = true;
    renderSlotDisplay();

    const settleDelays = [520, 860, 1200];

    slotReelEls.forEach((reelEl, idx) => {
      reelEl.classList.remove('is-settled');
      reelEl.classList.add('is-spinning');
      slotVisualSelection[idx] = state.slotSelection[idx];

      const startTime = performance.now();
      const duration = settleDelays[idx];
      let tickTimer = null;

      const scheduleTick = () => {
        const elapsed = performance.now() - startTime;
        if (elapsed >= duration - 40) return;

        slotVisualSelection[idx] = (slotVisualSelection[idx] + 1) % SLOT_REELS[idx].length;
        const valEl = reelEl.querySelector('.slot-reel-value') || reelEl;
        const langIdx = state.lang === 'zh' ? 0 : 1;
        valEl.textContent = SLOT_REELS[idx][slotVisualSelection[idx]][langIdx];

        if (idx === 0 || elapsed > settleDelays[idx - 1]) {
          playSlotTick(0);
        }

        const progress = elapsed / duration;
        const nextDelay = Math.round(62 + progress * 58);
        tickTimer = setTimeout(scheduleTick, nextDelay);
      };

      tickTimer = setTimeout(scheduleTick, 55 + idx * 18);

      setTimeout(() => {
        if (tickTimer) clearTimeout(tickTimer);
        state.slotSelection[idx] = targets[idx];
        slotVisualSelection[idx] = targets[idx];
        reelEl.classList.remove('is-spinning');
        reelEl.classList.add('is-settled');

        const valEl = reelEl.querySelector('.slot-reel-value') || reelEl;
        const langIdx = state.lang === 'zh' ? 0 : 1;
        valEl.textContent = SLOT_REELS[idx][targets[idx]][langIdx];
        playSlotTick(idx + 1);

        setTimeout(() => {
          reelEl.classList.remove('is-settled');
        }, 360);

        if (idx === slotReelEls.length - 1) {
          state.slotSpinning = false;
          state.slotHasSpun = true;
          renderSlotDisplay();
          playSlotChime();
        }
      }, duration);
    });
  }

  if (slotPullBtn) {
    slotPullBtn.addEventListener('click', spinCollabSlot);
  }

  if (slotFillBtn) {
    slotFillBtn.addEventListener('click', () => {
      if (!state.slotHasSpun || state.slotSpinning) return;
      const [domain, craft, action] = getSlotLabels(state.slotSelection, state.lang);
      const message = state.lang === 'zh'
        ? `你好祝凌昀！刚在你的拉杆机抽到灵感：用「${domain}」结合「${craft}」，想和你「${action}」！`
        : `Hi Chrissy! Spun your Collab Slot Machine: combining "${domain}" + "${craft}" — would love to "${action}"!`;

      playMechanicalClick();

      if (quickMsgInput) {
        quickMsgInput.value = message;
      }
      if (quickMailStatus) {
        quickMailStatus.textContent = state.lang === 'zh'
          ? '已从拉杆机填入灵感，补充或直接点击「唤醒邮件」 ↗'
          : 'Filled from Collab Slot Machine — edit or hit Send Email ↗';
      }
      if (quickMailForm) {
        quickMailForm.scrollIntoView({
          behavior: reduceMotion.matches ? 'auto' : 'smooth',
          block: 'center',
        });
      }
      if (quickMsgInput) {
        try {
          quickMsgInput.focus({ preventScroll: true });
        } catch (_) {
          quickMsgInput.focus();
        }
      }
    });
  }

  // ------------------------------------------------------------------------
  // 5. PORTFOLIO TABS, LIGHTBOX & ORIGINAL MOTION (reference-motion.js)
  // ------------------------------------------------------------------------
  document.querySelectorAll('.tab-btn[data-tab-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab-target');
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      const target = document.getElementById(tabId);
      if (target) target.classList.add('active');
      btn.classList.add('active');
    });
  });

  function initMotionAndInteractions() {
    document.documentElement.classList.add('js');
    runTypewriter();

    // Scroll Reveal
    const revealItems = document.querySelectorAll('.reveal, .exp-card, .side-project-card');
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.04, rootMargin: '0px 0px -20px 0px' });
      revealItems.forEach((el) => revealObserver.observe(el));
    } else {
      revealItems.forEach((el) => el.classList.add('visible'));
    }

    // Nav Scroll Highlight
    const navLinks = document.querySelectorAll('#main-nav a');
    const navSections = [...navLinks].map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if (navSections.length && 'IntersectionObserver' in window) {
      const navObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((l) => l.classList.remove('active'));
            const link = document.querySelector(`#main-nav a[href="#${entry.target.id}"]`);
            if (link) link.classList.add('active');
          }
        });
      }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
      navSections.forEach((s) => navObserver.observe(s));
    }

    // Viewport Count-Up
    const formatter = new Intl.NumberFormat('en-US');
    const running = new Map();
    const counters = [...document.querySelectorAll('[data-count]')];
    function countUp(el) {
      if (el.dataset.counted || reduceMotion.matches) return;
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      el.dataset.counted = 'true';
      const suffix = el.dataset.suffix || '';
      const final = el.textContent.trim();
      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      visual.className = 'counter-visual';
      const accessible = document.createElement('span');
      accessible.className = 'motion-sr-only';
      accessible.textContent = final;
      el.replaceChildren(visual, accessible);
      const finish = () => { el.textContent = final; running.delete(el); };
      const counterState = { frame: 0, finish };
      running.set(el, counterState);
      let start;
      const duration = 1500 + Math.min(900, target / 20);
      function frame(time) {
        if (reduceMotion.matches) { finish(); return; }
        if (start === undefined) start = time;
        const progress = Math.min(1, (time - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        visual.textContent = formatter.format(Math.round(target * eased)) + suffix;
        if (progress < 1) counterState.frame = requestAnimationFrame(frame);
        else finish();
      }
      visual.textContent = '0' + suffix;
      counterState.frame = requestAnimationFrame(frame);
    }

    let counterObserver;
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      counterObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            countUp(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.7 });
      counters.forEach((el) => counterObserver.observe(el));
    }

    // IELTS Master On-Demand Demo Launch
    const launch = document.querySelector('[data-demo-launch]');
    if (launch) {
      launch.addEventListener('click', () => {
        const wrap = launch.closest('.demo-on-demand');
        const frame = wrap ? wrap.querySelector('iframe') : null;
        if (!frame || !frame.dataset.src) return;
        frame.src = frame.dataset.src;
        wrap.classList.add('is-active');
        frame.focus();
      }, { once: true });
    }

    // Restrained Hero Collage Pointer Parallax
    const collage = document.querySelector('.hero-image-side');
    let pointerFrame = 0;
    let pointerX = 0;
    let pointerY = 0;
    const resetCollage = () => {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      if (collage) {
        collage.style.setProperty('--collage-x', '0px');
        collage.style.setProperty('--collage-y', '0px');
      }
    };
    if (collage && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      collage.addEventListener('pointermove', (event) => {
        if (reduceMotion.matches) return;
        const box = collage.getBoundingClientRect();
        pointerX = (event.clientX - box.left) / box.width - 0.5;
        pointerY = (event.clientY - box.top) / box.height - 0.5;
        if (pointerFrame) return;
        pointerFrame = requestAnimationFrame(() => {
          collage.style.setProperty('--collage-x', `${pointerX * 10}px`);
          collage.style.setProperty('--collage-y', `${pointerY * 8}px`);
          pointerFrame = 0;
        });
      }, { passive: true });
      collage.addEventListener('pointerleave', resetCollage);
    }

    reduceMotion.addEventListener('change', () => {
      if (!reduceMotion.matches) return;
      if (counterObserver) counterObserver.disconnect();
      for (const cs of [...running.values()]) {
        cancelAnimationFrame(cs.frame);
        cs.finish();
      }
      revealItems.forEach((el) => el.classList.add('visible'));
      resetCollage();
    });

    // XHS Horizontal Drag Rail
    const rail = document.querySelector('#xhs .xhs-grid');
    if (rail) {
      const progress = document.querySelector('.xhs-rail-progress');
      let startX = 0;
      let startScroll = 0;
      let dragging = false;
      rail.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        dragging = true;
        startX = event.clientX;
        startScroll = rail.scrollLeft;
        rail.setPointerCapture(event.pointerId);
        rail.classList.add('is-dragging');
      });
      rail.addEventListener('pointermove', (event) => {
        if (dragging) rail.scrollLeft = startScroll - (event.clientX - startX);
      });
      const endDrag = () => { dragging = false; rail.classList.remove('is-dragging'); };
      rail.addEventListener('pointerup', endDrag);
      rail.addEventListener('pointercancel', endDrag);
      rail.addEventListener('scroll', () => {
        const max = rail.scrollWidth - rail.clientWidth;
        if (progress) {
          progress.style.setProperty('--rail-progress', `${max > 0 ? (rail.scrollLeft / max) * 185 : 0}%`);
        }
      }, { passive: true });
      const page = (direction) => rail.scrollBy({
        left: direction * rail.clientWidth * 0.8,
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
      });
      const prevBtn = document.querySelector('[data-xhs-prev]');
      const nextBtn = document.querySelector('[data-xhs-next]');
      if (prevBtn) prevBtn.addEventListener('click', () => page(-1));
      if (nextBtn) nextBtn.addEventListener('click', () => page(1));
      rail.tabIndex = 0;
      rail.setAttribute('aria-label', '小红书作品，可拖动或使用左右方向键浏览');
      rail.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          page(event.key === 'ArrowRight' ? 1 : -1);
        }
      });
    }

    // Photo & Data Viz Lightbox
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    if (lightbox && lightboxImg) {
      document.querySelectorAll('#photo .gallery-item img, #viz .gallery-item img').forEach((img) => {
        const item = img.closest('.gallery-item');
        if (!item) return;
        item.addEventListener('click', () => {
          lightboxImg.src = img.src;
          lightboxImg.alt = img.alt;
          lightbox.classList.add('open');
          lightbox.setAttribute('aria-hidden', 'false');
        });
      });
      const closeLightbox = () => {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
      };
      const closeBtn = lightbox.querySelector('.lightbox-close');
      if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
      document.addEventListener('keydown', (e) => {
        if (introCurtain && !introCurtain.hidden) {
          if (!state.curtainOpening && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
            e.preventDefault();
            openIntroCurtain();
          }
          return;
        }
        if (e.key === 'Escape') {
          if (lightbox.classList.contains('open') || lightbox.classList.contains('active')) {
            closeLightbox();
            return;
          }
          if (state.stampMode) setStampMode(false);
        }
      });
    }
  }

  // ------------------------------------------------------------------------
  // 6. CINEMATIC DARKROOM ENTRANCE CURTAIN
  // ------------------------------------------------------------------------
  function startCurtainCounter() {
    if (curtainCounterTimer) {
      clearInterval(curtainCounterTimer);
      curtainCounterTimer = null;
    }
    if (reduceMotion.matches) {
      state.curtainPct = 100;
      updateCurtainCounterLabel();
      return;
    }
    state.curtainPct = 0;
    updateCurtainCounterLabel();
    curtainCounterTimer = setInterval(() => {
      state.curtainPct = Math.min(100, state.curtainPct + 4);
      updateCurtainCounterLabel();
      if (state.curtainPct >= 100) {
        clearInterval(curtainCounterTimer);
        curtainCounterTimer = null;
      }
    }, 32);
  }

  function openIntroCurtain() {
    if (!introCurtain || introCurtain.hidden || state.curtainOpening) return;
    state.curtainOpening = true;
    if (curtainRaf) {
      cancelAnimationFrame(curtainRaf);
      curtainRaf = 0;
    }
    playIntroRevealChord();

    if (introCordBtn) introCordBtn.classList.add('is-snapping');

    if (!reduceMotion.matches) {
      document.body.classList.add('hero-entering');
      document.body.classList.remove('hero-entered');
    }

    introCurtain.classList.add('is-opening');

    setTimeout(() => {
      if (!reduceMotion.matches) {
        document.body.classList.add('hero-entered');
        document.body.classList.remove('hero-entering');
      }
    }, 60);

    const finishDelay = reduceMotion.matches ? 180 : 880;
    setTimeout(() => {
      introCurtain.hidden = true;
      introCurtain.setAttribute('aria-hidden', 'true');
      introCurtain.classList.remove('is-opening');
      if (introCordBtn) {
        introCordBtn.classList.remove('is-snapping');
        introCordBtn.style.setProperty('--pull-dy', '0px');
      }
      document.body.classList.remove('curtain-locked');
      state.curtainOpening = false;
    }, finishDelay);
  }

  const curtainKeepsakes = Array.from(document.querySelectorAll('.curtain-keepsake'));
  let curtainRaf = 0;
  let curtainPointerX = 0;
  let curtainPointerY = 0;

  function resetCurtainKeepsakes() {
    curtainKeepsakes.forEach((el) => {
      el.style.setProperty('--kx', '0px');
      el.style.setProperty('--ky', '0px');
    });
  }

  function replayIntroCurtain() {
    if (!introCurtain || state.curtainOpening) return;
    playMechanicalClick();
    deactivatePageSpotlight();
    resetCurtainKeepsakes();
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.body.classList.add('curtain-locked');
    document.body.classList.remove('hero-entered', 'hero-entering');
    introCurtain.hidden = false;
    introCurtain.setAttribute('aria-hidden', 'false');
    introCurtain.classList.remove('is-opening');
    startCurtainCounter();
  }

  if (introCurtain) {
    introCurtain.addEventListener('pointermove', (e) => {
      if (reduceMotion.matches) return;
      curtainPointerX = e.clientX;
      curtainPointerY = e.clientY;
      if (curtainRaf) return;
      curtainRaf = requestAnimationFrame(() => {
        curtainRaf = 0;
        if (curtainSpotlight) {
          curtainSpotlight.style.setProperty('--spot-x', `${curtainPointerX}px`);
          curtainSpotlight.style.setProperty('--spot-y', `${curtainPointerY}px`);
        }
        const rx = curtainPointerX / window.innerWidth - 0.5;
        const ry = curtainPointerY / window.innerHeight - 0.5;
        if (curtainEyes) {
          curtainEyes.style.setProperty('--eye-x', `${(rx * 6).toFixed(1)}px`);
          curtainEyes.style.setProperty('--eye-y', `${(ry * 4).toFixed(1)}px`);
        }
        if (!state.curtainOpening) {
          curtainKeepsakes.forEach((el) => {
            const depth = parseFloat(el.getAttribute('data-depth')) || 1;
            el.style.setProperty('--kx', `${(-rx * 18 * depth).toFixed(1)}px`);
            el.style.setProperty('--ky', `${(-ry * 14 * depth).toFixed(1)}px`);
          });
        }
      });
    }, { passive: true });

    introCurtain.addEventListener('click', (e) => {
      if (e.target.closest('#intro-cord-btn')) return;
      openIntroCurtain();
    });
  }

  if (introCordBtn) {
    let cordStartY = null;

    introCordBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      cordStartY = e.clientY;
      introCordBtn.setPointerCapture(e.pointerId);
    });

    introCordBtn.addEventListener('pointermove', (e) => {
      if (cordStartY === null) return;
      const delta = Math.max(0, Math.min(44, e.clientY - cordStartY));
      introCordBtn.style.setProperty('--pull-dy', `${delta}px`);
    });

    introCordBtn.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      if (cordStartY !== null) {
        cordStartY = null;
        openIntroCurtain();
      }
    });

    introCordBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openIntroCurtain();
      }
    });
  }

  if (introSkipBtn) {
    introSkipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openIntroCurtain();
    });
  }

  if (introReplayBtn) {
    introReplayBtn.addEventListener('click', () => {
      replayIntroCurtain();
    });
  }

  // ------------------------------------------------------------------------
  // 7. CURSOR-TRACKING SPOTLIGHT ILLUMINATION SYSTEM (#page-spotlight + .spot-card)
  // ------------------------------------------------------------------------
  let deactivatePageSpotlight = () => {};

  function initPageSpotlight() {
    const pageSpotlight = document.getElementById('page-spotlight');
    if (!pageSpotlight) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const cardSelector = '.edu-card, .exp-card, .capability-card, .ai-project.product-case, .side-project-card, .editorial-slot-machine, .quick-mail-bar, .contact-link, .xhs-profile-link, .mockup, .gallery-item';
    document.querySelectorAll(cardSelector).forEach((card) => {
      card.classList.add('spot-card');
      if (!card.querySelector(':scope > .spot-sheen')) {
        const sheen = document.createElement('span');
        sheen.className = 'spot-sheen';
        sheen.setAttribute('aria-hidden', 'true');
        card.appendChild(sheen);
      }
    });

    let rafId = 0;
    let latestX = 0;
    let latestY = 0;
    let latestTarget = null;
    let activeCard = null;

    deactivatePageSpotlight = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      pageSpotlight.classList.remove('is-active');
      if (activeCard) {
        activeCard.removeAttribute('data-spot-active');
        activeCard = null;
      }
    };

    window.addEventListener('pointermove', (e) => {
      if (reduceMotion.matches || e.pointerType !== 'mouse') return;
      latestX = e.clientX;
      latestY = e.clientY;
      latestTarget = e.target;

      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const curtainVisible = introCurtain && !introCurtain.hidden;
        if (curtainVisible) {
          deactivatePageSpotlight();
          return;
        }

        pageSpotlight.style.setProperty('--spot-x', `${latestX}px`);
        pageSpotlight.style.setProperty('--spot-y', `${latestY}px`);
        pageSpotlight.classList.add('is-active');

        const nextCard = latestTarget && latestTarget.closest ? latestTarget.closest('.spot-card') : null;
        if (activeCard && activeCard !== nextCard) {
          activeCard.removeAttribute('data-spot-active');
        }
        if (nextCard) {
          const rect = nextCard.getBoundingClientRect();
          nextCard.style.setProperty('--local-x', `${latestX - rect.left}px`);
          nextCard.style.setProperty('--local-y', `${latestY - rect.top}px`);
          nextCard.setAttribute('data-spot-active', 'true');
        }
        activeCard = nextCard;
      });
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', deactivatePageSpotlight);
    window.addEventListener('blur', deactivatePageSpotlight);
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) deactivatePageSpotlight();
    });
  }

  // Restore saved theme, initialize stamp UI & start darkroom counter
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      applyTheme(savedTheme, false);
    } else {
      applyTheme('light', false);
    }
  } catch (_) {
    applyTheme('light', false);
  }
  updateStampUI();
  renderSlotDisplay();
  startCurtainCounter();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initMotionAndInteractions();
      initPageSpotlight();
    });
  } else {
    initMotionAndInteractions();
    initPageSpotlight();
  }
})();
