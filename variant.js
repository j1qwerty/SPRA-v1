
(() => {
 const progress=document.createElement('div'); progress.className='scroll-progress'; document.body.appendChild(progress);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const items=[...document.querySelectorAll('[data-spra-reveal]')];
 if(reduced || !('IntersectionObserver' in window)) items.forEach(x=>x.classList.add('is-visible'));
 else { const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target)}}),{threshold:.18,rootMargin:'0px 0px -10%'}); items.forEach((x,i)=>{x.style.transitionDelay=`${(i%3)*90}ms`;io.observe(x)}); }
 let ticking=false; addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${max>0?scrollY/max:0})`;ticking=false});ticking=true}}, {passive:true});
 const form=document.getElementById('form'); const result=document.getElementById('result');
 if(form && result){ form.querySelectorAll('input,textarea').forEach(el=>{ if(el.name==='name'||el.name==='email'||el.name==='comments')el.required=true; }); }
})();

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (value) => String(value).padStart(2, '0');

  function initFeaturedProjects() {
    const section = document.querySelector('.spra-featured-projects');
    if (!section || !window.matchMedia('(max-width: 767px)').matches) return;

    const track = section.querySelector('.project-style-three-items');
    const items = [...section.querySelectorAll('.project-style-three-items > .project-style-three-item')];
    const toggle = section.querySelector('.project-view-all');
    const toggleText = toggle?.querySelector('span');
    const currentLabel = section.querySelector('.project-mobile-current');
    const totalLabel = section.querySelector('.project-mobile-total');
    const progress = section.querySelector('.project-mobile-progress span');
    if (!track || !items.length || !toggle) return;

    let activeIndex = 0;
    let timer = null;
    let expanded = false;

    section.classList.add('is-mobile-carousel');
    if (totalLabel) totalLabel.textContent = `/ ${pad(items.length)}`;

    const restartProgress = () => {
      if (!progress || reducedMotion) return;
      progress.style.animation = 'none';
      void progress.offsetWidth;
      progress.style.animation = '';
    };

    const updateHeight = () => {
      if (expanded) {
        track.style.height = '';
        return;
      }
      const active = items[activeIndex];
      if (active) track.style.height = `${active.offsetHeight}px`;
    };

    const show = (index) => {
      activeIndex = (index + items.length) % items.length;
      items.forEach((item, itemIndex) => {
        const isActive = itemIndex === activeIndex;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-hidden', String(!isActive));
      });
      if (currentLabel) currentLabel.textContent = pad(activeIndex + 1);
      requestAnimationFrame(updateHeight);
      restartProgress();
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };

    const start = () => {
      stop();
      if (!expanded && !reducedMotion) timer = window.setInterval(() => show(activeIndex + 1), 1000);
    };

    toggle.addEventListener('click', () => {
      expanded = !expanded;
      section.classList.toggle('show-all-projects', expanded);
      toggle.setAttribute('aria-expanded', String(expanded));
      if (toggleText) toggleText.textContent = expanded ? 'Show carousel' : 'View all projects';
      const icon = toggle.querySelector('i');
      if (icon) icon.className = expanded ? 'fa-solid fa-layer-group' : 'fa-solid fa-grip';
      if (expanded) {
        stop();
        items.forEach((item) => item.setAttribute('aria-hidden', 'false'));
        track.style.height = '';
      } else {
        show(activeIndex);
        start();
      }
    });

    section.addEventListener('pointerenter', stop);
    section.addEventListener('pointerleave', start);
    section.addEventListener('touchstart', () => {
      stop();
      window.setTimeout(start, 3500);
    }, { passive: true });
    window.addEventListener('resize', updateHeight, { passive: true });
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());

    show(0);
    window.setTimeout(updateHeight, 250);
    start();
  }

  function initIndustryGallery() {
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    const section = document.querySelector('.spra-industries');
    const track = section?.querySelector('.industry-gallery-row');
    const cards = track ? [...track.children] : [];
    const dotsHost = section?.querySelector('.industry-mobile-dots');
    const previous = section?.querySelector('.industry-mobile-prev');
    const next = section?.querySelector('.industry-mobile-next');
    if (!track || !cards.length || !dotsHost || !previous || !next) return;

    let activeIndex = 0;
    let timer = null;
    let scrollTimer = null;

    const dots = cards.map((_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Show industry ${index + 1}`);
      button.addEventListener('click', () => goTo(index, true));
      dotsHost.appendChild(button);
      return button;
    });

    const setDots = () => dots.forEach((dot, index) => dot.classList.toggle('is-active', index === activeIndex));

    const goTo = (index, smooth = true) => {
      activeIndex = (index + cards.length) % cards.length;
      const card = cards[activeIndex];
      const left = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: smooth && !reducedMotion ? 'smooth' : 'auto' });
      setDots();
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (!reducedMotion) timer = window.setInterval(() => goTo(activeIndex + 1), 2600);
    };

    previous.addEventListener('click', () => { goTo(activeIndex - 1); start(); });
    next.addEventListener('click', () => { goTo(activeIndex + 1); start(); });
    track.addEventListener('scroll', () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        const center = track.scrollLeft + track.clientWidth / 2;
        let closest = 0;
        let distance = Infinity;
        cards.forEach((card, index) => {
          const cardCenter = card.offsetLeft + card.clientWidth / 2;
          const currentDistance = Math.abs(center - cardCenter);
          if (currentDistance < distance) {
            closest = index;
            distance = currentDistance;
          }
        });
        activeIndex = closest;
        setDots();
      }, 90);
    }, { passive: true });
    track.addEventListener('touchstart', stop, { passive: true });
    track.addEventListener('touchend', () => window.setTimeout(start, 1800), { passive: true });

    setDots();
    start();
  }

  function initTechnologyCarousel() {
    if (!window.matchMedia('(max-width: 991px)').matches) return;
    const section = document.querySelector('.spra-technology-section');
    const cards = section ? [...section.querySelectorAll('.tech-stack-card')] : [];
    const previous = section?.querySelector('.tech-mobile-prev');
    const next = section?.querySelector('.tech-mobile-next');
    const count = section?.querySelector('.tech-mobile-count strong');
    const carousel = section?.querySelector('.tech-stack-carousel');
    if (!cards.length || !previous || !next || !carousel) return;

    let activeIndex = 0;
    let timer = null;

    const updateHeight = () => {
      const active = cards[activeIndex];
      if (active) carousel.style.minHeight = `${active.offsetHeight}px`;
    };

    const show = (index) => {
      activeIndex = (index + cards.length) % cards.length;
      cards.forEach((card, cardIndex) => {
        const active = cardIndex === activeIndex;
        card.classList.toggle('is-active', active);
        card.setAttribute('aria-hidden', String(!active));
      });
      if (count) count.textContent = pad(activeIndex + 1);
      requestAnimationFrame(updateHeight);
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (!reducedMotion) timer = window.setInterval(() => show(activeIndex + 1), 2400);
    };

    previous.addEventListener('click', () => { show(activeIndex - 1); start(); });
    next.addEventListener('click', () => { show(activeIndex + 1); start(); });
    section.addEventListener('pointerenter', stop);
    section.addEventListener('pointerleave', start);
    section.addEventListener('touchstart', stop, { passive: true });
    section.addEventListener('touchend', () => window.setTimeout(start, 2200), { passive: true });
    window.addEventListener('resize', updateHeight, { passive: true });

    show(0);
    start();
  }

  const initResponsiveExperiences = () => {
    initFeaturedProjects();
    initIndustryGallery();
    initTechnologyCarousel();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResponsiveExperiences, { once: true });
  } else {
    initResponsiveExperiences();
  }
})();
