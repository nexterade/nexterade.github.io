(() => {
  const cfg = window.HIKARI_PROFILE || {};
  document.documentElement.classList.add('js-motion');
  const profile = cfg.profile || {};
  const links = cfg.links || {};
  document.querySelectorAll('[data-profile]').forEach(el => {
    const value = profile[el.dataset.profile];
    if (value) el.textContent = value;
  });
  document.querySelectorAll('[data-link]').forEach(el => {
    const value = links[el.dataset.link];
    if (value) el.href = value;
  });

  // Scroll reveal with staggered, low-motion-friendly entrance.
  const revealTargets = document.querySelectorAll(
    '.hero-copy, .hero-visual, .hero-bottom, .section-head, .about-lead, .about-body, .project-card, .tool-group, .contact-section, .contact-section > *'
  );
  revealTargets.forEach((el, i) => {
    el.classList.add('reveal');
    if (el.matches('.about-body,.hero-visual')) el.dataset.reveal = 'right';
    else if (el.matches('.about-lead,.hero-copy')) el.dataset.reveal = 'left';
    if (el.matches('.project-card,.tool-group')) el.style.transitionDelay = `${(i % 4) * 75}ms`;
  });
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }), { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach(el => revealObserver.observe(el));
  } else revealTargets.forEach(el => el.classList.add('is-visible'));

  // Lightweight scroll-linked depth; disabled on touch and reduced-motion devices.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const topbar = document.querySelector('.topbar');
  let scrollTicking = false;
  const updateScrollEffects = () => {
    const y = window.scrollY || 0;
    topbar?.classList.toggle('scrolled', y > 12);
    if (!reduceMotion && window.innerWidth > 760) {
      const visual = document.querySelector('.hero-visual');
      if (visual) visual.style.setProperty('--scroll-depth', `${Math.min(y * .10, 42)}px`);
      if (visual) visual.style.transform = `translate3d(0, ${Math.min(y * .10, 42)}px, 0)`;
    }
    scrollTicking = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(updateScrollEffects);
      scrollTicking = true;
    }
  }, { passive:true });
  updateScrollEffects();


  // Cinematic scroll progress and current-section atmosphere.
  const progressBar = document.querySelector('#scrollProgress span');
  const pointerAura = document.getElementById('pointerAura');
  const updateCinematicScroll = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    document.documentElement.style.setProperty('--scroll-progress', `${progress}%`);
    if (progressBar) progressBar.style.width = `${progress}%`;
  };
  window.addEventListener('scroll', updateCinematicScroll, { passive:true });
  window.addEventListener('resize', updateCinematicScroll, { passive:true });
  updateCinematicScroll();

  // Desktop pointer aura follows the cursor; no custom cursor or input interception.
  if (finePointer && !reduceMotion && pointerAura) {
    window.addEventListener('pointermove', event => {
      pointerAura.style.left = `${event.clientX}px`;
      pointerAura.style.top = `${event.clientY}px`;
      document.body.classList.add('pointer-active');
    }, { passive:true });
    document.addEventListener('pointerleave', () => document.body.classList.remove('pointer-active'));
    document.querySelectorAll('.project-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
      }, { passive:true });
    });
  }

  // Gentle magnetic response for primary calls to action on fine pointers.
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.btn-primary,.circle-link').forEach(el => {
      el.addEventListener('pointermove', event => {
        const rect = el.getBoundingClientRect();
        const dx = (event.clientX - rect.left - rect.width / 2) / rect.width;
        const dy = (event.clientY - rect.top - rect.height / 2) / rect.height;
        el.style.translate = `${dx * 5}px ${dy * 4}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // Subtle 3D tilt on project cards for mouse/trackpad users only.
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.project-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const rx = (0.5 - y) * 3.2;
        const ry = (x - 0.5) * 4.2;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
    const hero = document.querySelector('.hero');
    const visual = document.querySelector('.hero-visual');
    hero?.addEventListener('pointermove', event => {
      if (window.innerWidth <= 760) return;
      const rect = hero.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - .5;
      const py = (event.clientY - rect.top) / rect.height - .5;
      visual?.style.setProperty('--pointer-x', `${px * 12}px`);
      visual?.style.setProperty('--pointer-y', `${py * 10}px`);
      if (visual) visual.style.translate = `${px * 5}px ${py * 5}px`;
    });
    hero?.addEventListener('pointerleave', () => {
      if (visual) visual.style.translate = '';
    });
  }

  const clock = document.getElementById('clock');
  const localTime = document.getElementById('localTime');
  function tick() {
    const now = new Date();
    if (clock) clock.textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:cfg.timeZone || 'Asia/Jakarta'}).format(now);
    if (localTime) localTime.textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:cfg.timeZone || 'Asia/Jakarta'}).format(now) + ' WIB';
  }
  tick(); setInterval(tick,1000);
  document.getElementById('year').textContent = new Date().getFullYear();
  const toggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  toggle?.addEventListener('click',()=>toggle.setAttribute('aria-expanded',sidebar.classList.toggle('open')));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){sidebar.classList.remove('open');toggle?.setAttribute('aria-expanded','false')}});
  document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click',()=>{
    document.querySelectorAll('.nav-link').forEach(item=>item.classList.remove('active'));
    link.classList.add('active'); sidebar.classList.remove('open');
  }));
  const sections = [...document.querySelectorAll('main section[id]')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        document.querySelectorAll('.nav-link').forEach(link => link.classList.toggle('active',link.getAttribute('href') === '#' + entry.target.id));
        document.querySelectorAll('main section').forEach(section => section.classList.toggle('is-current', section === entry.target));
        entry.target.querySelector('.section-head')?.classList.add('is-lit');
      }
    }),{rootMargin:'-25% 0px -65% 0px'});
    sections.forEach(section=>observer.observe(section));
  }
})();