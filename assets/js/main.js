(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // Mobile menu
  const menuToggle = $('#menuToggle');
  const siteNav = $('#siteNav');
  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    siteNav?.classList.toggle('is-open', isOpen);
    menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });
  $$('#siteNav a').forEach(link => link.addEventListener('click', () => {
    siteNav?.classList.remove('is-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Открыть меню');
  }));

  // Scroll progress + back-to-top button
  const readingProgress = $('#readingProgress');
  const backToTop = $('#backToTop');
  let scrollPending = false;
  const updateScrollUI = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    if (readingProgress) readingProgress.style.width = `${progress}%`;
    backToTop?.classList.toggle('is-visible', window.scrollY > 650);
    scrollPending = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollPending) {
      window.requestAnimationFrame(updateScrollUI);
      scrollPending = true;
    }
  }, { passive: true });
  updateScrollUI();
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  // Reveal blocks when they enter the viewport.
  const revealItems = $$('[data-reveal]');
  const staggerGroups = $$('[data-stagger]');
  staggerGroups.forEach(group => [...group.children].forEach((child, index) => {
    child.style.setProperty('--stagger-index', String(Math.min(index, 6)));
  }));
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));

    const staggerObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-staggered');
        staggerObserver.unobserve(entry.target);
      });
    }, { threshold: 0.13, rootMargin: '0px 0px -25px 0px' });
    staggerGroups.forEach(group => staggerObserver.observe(group));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
    staggerGroups.forEach(group => group.classList.add('is-staggered'));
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
    }, { rootMargin: '-32% 0px -54% 0px', threshold: [0, 0.1, 0.25, 0.5] });
    navSections.forEach(section => navObserver.observe(section));
  }

  // Subtle hero crystal parallax.
  const heroVisual = $('#heroVisual');
  const heroCrystal = $('.hero-crystal', heroVisual || document);
  if (heroVisual && heroCrystal && finePointer && !reduceMotion) {
    heroVisual.addEventListener('pointermove', event => {
      const rect = heroVisual.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      heroCrystal.style.setProperty('--mx', `${(x * 15).toFixed(1)}px`);
      heroCrystal.style.setProperty('--my', `${(y * 13).toFixed(1)}px`);
    });
    heroVisual.addEventListener('pointerleave', () => {
      heroCrystal.style.setProperty('--mx', '0px');
      heroCrystal.style.setProperty('--my', '0px');
    });
  }

  // Cursor spotlight for cards.
  if (finePointer && !reduceMotion) {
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
  }

  // Gentle 3D card tilt, limited to a few degrees.
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${(x * 3).toFixed(2)}deg) rotateX(${(-y * 3).toFixed(2)}deg) translateY(-3px)`;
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
    const part = button.dataset.formulaPart;
    const details = formulaContent[part];
    formulaButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    $('#formulaExplainIcon').textContent = details.icon;
    $('#formulaExplainTitle').textContent = details.title;
    $('#formulaExplainText').textContent = details.text;
  }));

  // Three-photo reaction story: the photos stay in place; the active stage and note change.
  const reactionCards = $$('[data-reaction-card]');
  const reactionButtons = $$('[data-reaction-select]');
  const reactionInsight = $('#reactionInsight');
  const reactionMeter = $('#reactionMeter');
  const reactionNotes = [
    'В начале раствор ярко-синий: его цвет связан с ионами Cu²⁺.',
    'Железо окисляется до Fe²⁺, а ионы Cu²⁺ восстанавливаются до металлической меди.',
    'Красноватая медь оседает на гвозде, а в растворе образуется сульфат железа(II).'
  ];
  let activeReaction = 0;
  let reactionManualUntil = 0;
  const setReaction = (index, manual = false) => {
    const next = clamp(Number(index), 0, 2);
    activeReaction = next;
    if (manual) reactionManualUntil = performance.now() + 1400;
    reactionCards.forEach((card, cardIndex) => {
      const active = cardIndex === next;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-current', active ? 'step' : 'false');
    });
    reactionButtons.forEach((button, buttonIndex) => {
      const active = buttonIndex === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (reactionInsight) reactionInsight.textContent = reactionNotes[next];
    if (reactionMeter) reactionMeter.style.width = `${((next + 1) / 3) * 100}%`;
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
    }, { threshold: [0.25, 0.42, 0.6], rootMargin: '-15% 0px -25% 0px' });
    reactionCards.forEach(card => reactionObserver.observe(card));
  }
  setReaction(0);

  // Hydrated / anhydrous copper sulfate visual model.
  const hydrationVisual = $('#hydrationVisual');
  const hydrationStatus = $('#hydrationStatus');
  const hydrationDescription = $('#hydrationDescription');
  const sampleLabel = $('#sampleLabel');
  const dehydrateButton = $('#dehydrateBtn');
  const rehydrateButton = $('#rehydrateBtn');
  const setHydrationState = (hydrated, animate = true) => {
    if (!hydrationVisual) return;
    hydrationVisual.classList.toggle('is-white', !hydrated);
    hydrationVisual.dataset.state = hydrated ? 'hydrated' : 'anhydrous';
    if (hydrationStatus) hydrationStatus.textContent = hydrated ? 'Синий кристаллогидрат' : 'Белый безводный сульфат меди';
    if (hydrationDescription) hydrationDescription.textContent = hydrated
      ? 'Пять молекул кристаллизационной воды входят в структуру кристалла — поэтому пентагидрат имеет характерный синий цвет.'
      : 'Безводный CuSO₄ — белое вещество. При соединении с водой он снова образует синий пентагидрат.';
    if (sampleLabel) sampleLabel.innerHTML = hydrated
      ? 'CuSO₄·5H₂O <span>ПЕНТАГИДРАТ</span>'
      : 'CuSO₄ <span>БЕЗВОДНЫЙ СУЛЬФАТ</span>';
    dehydrateButton?.setAttribute('aria-pressed', String(!hydrated));
    rehydrateButton?.setAttribute('aria-pressed', String(hydrated));
    hydrationVisual.classList.remove('flash-state');
    if (animate && !reduceMotion) {
      void hydrationVisual.offsetWidth;
      hydrationVisual.classList.add('flash-state');
    }
  };
  dehydrateButton?.addEventListener('click', () => setHydrationState(false));
  rehydrateButton?.addEventListener('click', () => setHydrationState(true));
  setHydrationState(true, false);

  // Three-question knowledge check.
  const quizQuestions = [
    {
      question: 'Почему кристаллы медного купороса имеют синий цвет?',
      answers: ['Из-за искусственного красителя', 'Из-за строения гидратированного соединения меди', 'Из-за пыли на поверхности'],
      correct: 1,
      explanation: 'Синий цвет характерен для пентагидрата сульфата меди(II), в структуру которого входит кристаллизационная вода.'
    },
    {
      question: 'Что произойдёт, если поместить железо в раствор CuSO₄?',
      answers: ['Железо вытеснит медь из раствора', 'Раствор мгновенно станет бесцветным', 'Ничего не произойдёт'],
      correct: 0,
      explanation: 'Железо активнее меди: оно окисляется до Fe²⁺, а медь выделяется на поверхности.'
    },
    {
      question: 'Что показывает формула CuSO₄·5H₂O?',
      answers: ['В кристалле пять атомов меди', 'В веществе пять молекул кристаллизационной воды', 'В растворе пять разных солей'],
      correct: 1,
      explanation: 'Пять молекул воды входят в кристаллическую структуру пентагидрата.'
    }
  ];
  const quizQuestion = $('#quizQuestion');
  const quizOptions = $('#quizOptions');
  const quizFeedback = $('#quizFeedback');
  const quizNext = $('#quizNext');
  const quizCounter = $('#quizCounter');
  const quizScore = $('#quizScore');
  const quizProgress = $('#quizProgress');
  let quizIndex = 0;
  let score = 0;
  let answered = false;
  let finished = false;
  const renderQuiz = () => {
    const item = quizQuestions[quizIndex];
    answered = false;
    finished = false;
    quizCounter.textContent = `ВОПРОС ${String(quizIndex + 1).padStart(2, '0')} / 03`;
    quizScore.textContent = String(score);
    quizProgress.style.width = `${(quizIndex / quizQuestions.length) * 100}%`;
    quizQuestion.textContent = item.question;
    quizFeedback.textContent = '';
    quizFeedback.className = 'quiz-feedback';
    quizOptions.innerHTML = '';
    item.answers.forEach((answer, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      button.dataset.answer = String(index);
      const letter = document.createElement('span');
      letter.textContent = String.fromCharCode(65 + index);
      button.append(letter, document.createTextNode(answer));
      button.addEventListener('click', () => chooseAnswer(index));
      quizOptions.append(button);
    });
    quizNext.disabled = true;
    quizNext.innerHTML = 'Следующий вопрос <span>→</span>';
  };
  const chooseAnswer = selected => {
    if (answered || finished) return;
    answered = true;
    const item = quizQuestions[quizIndex];
    const correct = selected === item.correct;
    if (correct) score += 1;
    [...quizOptions.children].forEach((button, index) => {
      button.disabled = true;
      if (index === item.correct) button.classList.add('is-correct');
      if (index === selected && !correct) button.classList.add('is-wrong');
    });
    quizScore.textContent = String(score);
    quizFeedback.textContent = `${correct ? '✓ Верно! ' : 'Не совсем. '} ${item.explanation}`;
    quizFeedback.classList.add(correct ? 'is-correct' : 'is-wrong');
    quizNext.disabled = false;
    if (quizIndex === quizQuestions.length - 1) quizNext.innerHTML = 'Узнать результат <span>→</span>';
  };
  quizNext?.addEventListener('click', () => {
    if (finished) {
      quizIndex = 0;
      score = 0;
      quizNext.onclick = null;
      renderQuiz();
      return;
    }
    if (!answered) return;
    if (quizIndex < quizQuestions.length - 1) {
      quizIndex += 1;
      renderQuiz();
      return;
    }
    finished = true;
    quizProgress.style.width = '100%';
    quizCounter.textContent = 'РЕЗУЛЬТАТ';
    quizQuestion.textContent = score === 3 ? 'Идеально! Ты отлично разобрался.' : score === 2 ? 'Очень хорошо! Почти все ответы верны.' : 'Хорошее начало — теперь ты знаешь больше.';
    quizOptions.innerHTML = '';
    quizFeedback.className = 'quiz-feedback is-correct';
    quizFeedback.textContent = `Твой результат: ${score} из 3. ${score === 3 ? 'Все ключевые идеи усвоены!' : 'Вернись к разделам выше и попробуй ещё раз.'}`;
    quizNext.disabled = false;
    quizNext.innerHTML = 'Пройти ещё раз <span>↻</span>';
  });
  renderQuiz();
})();
