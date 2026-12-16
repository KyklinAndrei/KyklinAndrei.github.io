(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const prefersReducedMotion = () => reduceMotionQuery.matches;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // Mobile navigation: close on selection, outside tap, Escape, or scrolling.
  const header = $('.site-header');
  const menuToggle = $('#menuToggle');
  const siteNav = $('#siteNav');
  const closeMenu = () => {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    siteNav.classList.remove('is-open');
  };
  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    siteNav?.classList.toggle('is-open', open);
  });
  $$('#siteNav a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('pointerdown', event => {
    if (siteNav?.classList.contains('is-open') && header && !header.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && siteNav?.classList.contains('is-open')) {
      closeMenu();
      menuToggle?.focus();
    }
  });

  // Reading progress uses transform (compositor-friendly), never width/layout.
  const readingProgress = $('#readingProgress');
  const backToTop = $('#backToTop');
  const footer = $('.site-footer');
  let scrollPending = false;
  let footerVisible = false;
  const activeControlGroups = new Set();
  if ('IntersectionObserver' in window) {
    const controlsObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) activeControlGroups.add(entry.target);
        else activeControlGroups.delete(entry.target);
      });
      backToTop?.classList.toggle('is-controls-visible', activeControlGroups.size > 0);
    }, { threshold: 0.05, rootMargin: '0px 0px -8% 0px' });
    $$('.reactions-section,.lab-section,.final-section,.lab-buttons,.final-actions').forEach(group => controlsObserver.observe(group));
  }
  const updateScrollUI = () => {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const progress = clamp(window.scrollY / maxScroll, 0, 1);
    if (readingProgress) readingProgress.style.transform = `scaleX(${progress.toFixed(4)})`;
    const visible = window.scrollY > 650 && !footerVisible;
    backToTop?.classList.toggle('is-visible', visible);
    backToTop?.classList.toggle('is-footer-visible', footerVisible);
    if (window.scrollY > 24) closeMenu();
    scrollPending = false;
  };
  window.addEventListener('scroll', () => {
    if (scrollPending) return;
    scrollPending = true;
    window.requestAnimationFrame(updateScrollUI);
  }, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }));

  if (footer && 'IntersectionObserver' in window) {
    const footerObserver = new IntersectionObserver(entries => {
      footerVisible = entries.some(entry => entry.isIntersecting);
      updateScrollUI();
    }, { threshold: 0.05 });
    footerObserver.observe(footer);
  }

  // Pause/resume every visible animation and movie with one accessible control.
  const motionToggle = $('#motionToggle');
  const motionPaused = () => document.documentElement.classList.contains('motion-paused');
  const clips = $$('video[data-autoplay]');
  const visibleClips = new Set();
  const userPausedClips = new WeakSet();
  const videoButtons = $$('[data-video-toggle]');

  const updateVideoButton = video => {
    const button = video.closest('figure')?.querySelector('[data-video-toggle]');
    if (!button) return;
    const isPlaying = !video.paused && !video.ended;
    button.setAttribute('aria-pressed', String(isPlaying));
    button.setAttribute('aria-label', isPlaying ? 'Приостановить видео' : 'Воспроизвести видео');
    button.textContent = isPlaying ? 'Ⅱ' : '▶';
  };
  const playVisibleClip = (video, userInitiated = false) => {
    if (!video || (prefersReducedMotion() && !userInitiated) || motionPaused() || document.visibilityState !== 'visible') return;
    if (!visibleClips.has(video) || userPausedClips.has(video)) return;
    const result = video.play();
    if (result && typeof result.catch === 'function') result.catch(() => {});
    updateVideoButton(video);
  };
  const pauseClip = video => {
    if (!video) return;
    video.pause();
    updateVideoButton(video);
  };

  videoButtons.forEach(button => {
    const video = button.closest('figure')?.querySelector('video');
    if (!video) return;
    button.addEventListener('click', () => {
      if (video.paused) {
        userPausedClips.delete(video);
        if (!visibleClips.has(video)) visibleClips.add(video);
        playVisibleClip(video, true);
      } else {
        userPausedClips.add(video);
        pauseClip(video);
      }
    });
    video.addEventListener('play', () => updateVideoButton(video));
    video.addEventListener('pause', () => updateVideoButton(video));
    updateVideoButton(video);
  });

  if ('IntersectionObserver' in window) {
    const clipObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const video = entry.target;
        if (entry.isIntersecting) {
          visibleClips.add(video);
          playVisibleClip(video);
        } else {
          visibleClips.delete(video);
          pauseClip(video);
        }
      });
    }, { threshold: 0.25, rootMargin: '60px 0px' });
    clips.forEach(video => clipObserver.observe(video));
  } else {
    clips.forEach(video => {
      const rect = video.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) visibleClips.add(video);
    });
  }

  const refreshMotionButton = () => {
    const paused = motionPaused();
    if (!motionToggle) return;
    motionToggle.setAttribute('aria-pressed', String(paused));
    motionToggle.setAttribute('aria-label', paused ? 'Возобновить анимацию' : 'Остановить анимацию');
    motionToggle.title = paused ? 'Возобновить анимацию' : 'Остановить анимацию';
    motionToggle.querySelector('span').textContent = paused ? '▶' : 'Ⅱ';
  };
  motionToggle?.addEventListener('click', () => {
    document.documentElement.classList.toggle('motion-paused');
    if (motionPaused()) clips.forEach(pauseClip);
    else visibleClips.forEach(playVisibleClip);
    refreshMotionButton();
  });
  refreshMotionButton();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      clips.forEach(pauseClip);
      return;
    }
    // Resume only clips that are actually in the viewport, never every movie on the page.
    visibleClips.forEach(playVisibleClip);
  });

  // Observe only a small, explicit set of decorative motion primitives.
  const animatedElements = $$('.hero-glow,.hero-crystal,.hero-orbit,.title-gradient,.footnote-pulse,.water-molecules span,.property-heat,.safety-ring,.lab-particle');
  if (!prefersReducedMotion() && 'IntersectionObserver' in window) {
    const motionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('is-inview', entry.isIntersecting));
    }, { threshold: 0.01, rootMargin: '80px 0px' });
    animatedElements.forEach(element => {
      element.classList.add('motion-target');
      motionObserver.observe(element);
    });
  }

  // Content is never hidden. Small, one-shot reveal motions are an enhancement only.
  const revealItems = $$('[data-reveal]');
  const staggerGroups = $$('[data-stagger]');
  const revealOnce = element => {
    element.classList.add('is-visible');
    if (prefersReducedMotion() || motionPaused() || typeof element.animate !== 'function') return;
    element.classList.remove('reveal-play');
    void element.offsetWidth;
    element.classList.add('reveal-play');
    element.addEventListener('animationend', () => element.classList.remove('reveal-play'), { once: true });
  };
  const revealGroup = group => {
    group.classList.add('is-staggered');
    [...group.children].forEach((child, index) => {
      if (prefersReducedMotion() || motionPaused()) return;
      child.style.animationDelay = `${Math.min(index, 5) * 65}ms`;
      child.classList.add('reveal-play');
      child.addEventListener('animationend', () => {
        child.classList.remove('reveal-play');
        child.style.removeProperty('animation-delay');
      }, { once: true });
    });
  };
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('is-visible'));
    staggerGroups.forEach(group => group.classList.add('is-staggered'));
  } else {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        revealOnce(entry.target);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.03, rootMargin: '0px 0px -20px 0px' });
    revealItems.forEach(item => {
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) item.classList.add('is-visible');
      else revealObserver.observe(item);
    });
    const staggerObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        revealGroup(entry.target);
        staggerObserver.unobserve(entry.target);
      });
    }, { threshold: 0.03, rootMargin: '0px 0px -16px 0px' });
    staggerGroups.forEach(group => {
      const rect = group.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) group.classList.add('is-staggered');
      else staggerObserver.observe(group);
    });
  }

  // Active navigation section.
  const navLinks = $$('#siteNav a');
  const navSections = navLinks.map(link => $(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach(link => {
        const active = link.getAttribute('href') === `#${visible.target.id}`;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-28% 0px -60% 0px', threshold: [0, 0.12, 0.3, 0.55] });
    navSections.forEach(section => navObserver.observe(section));
  }

  // Cursor spotlight and slight 3D tilt are desktop-only enhancements.
  if (finePointerQuery.matches && !prefersReducedMotion()) {
    $$('[data-spotlight]').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        card.style.setProperty('--spot-x', `${x.toFixed(1)}%`);
        card.style.setProperty('--spot-y', `${y.toFixed(1)}%`);
        card.classList.add('is-spotlit');
      });
      card.addEventListener('pointerleave', () => card.classList.remove('is-spotlit'));
    });

    $$('[data-tilt]').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(900px) rotateY(${(x * 2.2).toFixed(2)}deg) rotateX(${(-y * 2.2).toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => card.style.removeProperty('transform'));
    });
  }

  // Formula explorer.
  const formulaContent = {
    salt: {
      icon: 'Cu',
      title: 'Основа кристалла',
      text: 'CuSO₄ — сульфат меди(II), соль, в составе которой присутствуют ионы меди и сульфат-ионы.'
    },
    water: {
      icon: 'H₂O',
      title: 'Вода внутри структуры',
      text: 'Пять молекул воды входят в кристаллическую структуру вещества. Это кристаллизационная вода, а не просто влага на поверхности.'
    }
  };
  const formulaButtons = $$('[data-formula-part]');
  formulaButtons.forEach(button => button.addEventListener('click', () => {
    const details = formulaContent[button.dataset.formulaPart];
    if (!details) return;
    formulaButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    $('#formulaExplainIcon').textContent = details.icon;
    $('#formulaExplainTitle').textContent = details.title;
    $('#formulaExplainText').textContent = details.text;
  }));

  // Three photo stages. The controls sit above the cards and the photo sequence remains in place.
  const reactionCards = $$('[data-reaction-card]');
  const reactionButtons = $$('[data-reaction-select]');
  const reactionInsight = $('#reactionInsight');
  const reactionMeter = $('#reactionMeter');
  const reactionNotes = [
    'В начале раствор ярко-синий: его цвет связан с ионами Cu²⁺.',
    'Железо окисляется до Fe²⁺, а ионы Cu²⁺ восстанавливаются до металлической меди.',
    'Красноватая медь оседает на гвозде, а в растворе образуется сульфат железа(II).'
  ];
  let reactionManualUntil = 0;
  const setReaction = (index, manual = false) => {
    const next = clamp(Number(index), 0, 2);
    if (manual) reactionManualUntil = performance.now() + 2200;
    reactionCards.forEach((card, cardIndex) => {
      const active = cardIndex === next;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', String(active));
      if (active) card.setAttribute('aria-current', 'step');
      else card.removeAttribute('aria-current');
    });
    reactionButtons.forEach((button, buttonIndex) => {
      const active = buttonIndex === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (reactionInsight) reactionInsight.textContent = reactionNotes[next];
    if (reactionMeter) reactionMeter.style.transform = `scaleX(${(next + 1) / 3})`;
  };
  reactionButtons.forEach(button => button.addEventListener('click', () => setReaction(button.dataset.reactionSelect, true)));
  reactionCards.forEach(card => {
    card.addEventListener('click', () => setReaction(card.dataset.reactionCard, true));
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setReaction(card.dataset.reactionCard, true);
      }
    });
  });
  if ('IntersectionObserver' in window) {
    const reactionObserver = new IntersectionObserver(entries => {
      if (performance.now() < reactionManualUntil) return;
      const visible = entries.filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setReaction(visible.target.dataset.reactionCard);
    }, { threshold: [0.2, 0.42, 0.62], rootMargin: '-12% 0px -32% 0px' });
    reactionCards.forEach(card => reactionObserver.observe(card));
  }
  setReaction(0);

  // Hydration model starts with white anhydrous CuSO4, so the first “add water” tap has an effect.
  const hydrationVisual = $('#hydrationVisual');
  const hydrationStatus = $('#hydrationStatus');
  const hydrationDescription = $('#hydrationDescription');
  const sampleLabel = $('#sampleLabel');
  const hydrationEquation = $('#hydrationEquation');
  const dehydrateButton = $('#dehydrateBtn');
  const rehydrateButton = $('#rehydrateBtn');
  let hydrationTransitionTimer = 0;
  let lastHydrationState = false;
  const setHydrationState = (hydrated, animate = true) => {
    if (!hydrationVisual) return;
    const changed = hydrated !== lastHydrationState;
    window.clearTimeout(hydrationTransitionTimer);
    hydrationVisual.classList.remove('is-transitioning', 'is-adding-water', 'flash-state');
    hydrationVisual.classList.toggle('is-white', !hydrated);
    hydrationVisual.dataset.state = hydrated ? 'hydrated' : 'anhydrous';
    lastHydrationState = hydrated;
    if (animate && changed && !prefersReducedMotion()) {
      hydrationVisual.classList.add('is-transitioning');
      if (hydrated) hydrationVisual.classList.add('is-adding-water');
      hydrationTransitionTimer = window.setTimeout(() => hydrationVisual.classList.remove('is-transitioning', 'is-adding-water'), 850);
      requestAnimationFrame(() => hydrationVisual.classList.add('flash-state'));
    }
    if (hydrationStatus) hydrationStatus.textContent = hydrated ? 'Синий кристаллогидрат' : 'Белый безводный сульфат меди';
    if (hydrationDescription) hydrationDescription.textContent = hydrated
      ? 'Пять молекул кристаллизационной воды входят в структуру пентагидрата. Поэтому кристаллы имеют насыщенный синий цвет.'
      : 'Безводный CuSO₄ — белое вещество. При добавлении воды он снова образует синий пентагидрат.';
    if (sampleLabel) sampleLabel.innerHTML = hydrated
      ? 'CuSO₄·5H₂O <span>ПЕНТАГИДРАТ</span>'
      : 'CuSO₄ <span>БЕЗВОДНЫЙ СУЛЬФАТ</span>';
    if (hydrationEquation) hydrationEquation.textContent = hydrated ? 'CuSO₄·5H₂O' : 'CuSO₄';
    dehydrateButton?.setAttribute('aria-pressed', String(!hydrated));
    rehydrateButton?.setAttribute('aria-pressed', String(hydrated));
  };
  dehydrateButton?.addEventListener('click', () => setHydrationState(false));
  rehydrateButton?.addEventListener('click', () => setHydrationState(true));
  setHydrationState(false, false);

  // Share the result when supported; otherwise copy the current page URL.
  const shareButton = $('#shareButton');
  shareButton?.addEventListener('click', async () => {
    const shareData = { title: document.title, text: 'Почему медный купорос синий? Посмотри на формулу, свойства и реакции.', url: window.location.href };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (error) { if (error?.name !== 'AbortError') console.warn('Share unavailable', error); }
      return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      shareButton.textContent = 'Ссылка скопирована ✓';
    } catch {
      shareButton.textContent = 'Скопируй адрес из строки браузера';
    }
  });
})();
