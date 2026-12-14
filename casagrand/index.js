/* ==========================================================================
   CASAGRAND CODENAME ROMANTOWN — INTERACTIVE ENGINE
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Scroll Progress Ribbon, Sticky Header Morph & Active Nav Links
  ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress-bar');
  const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
  const observedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateScrollUI() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 48);
    }
    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      progressBar.style.width = `${pct.toFixed(2)}%`;
    }

    if (observedSections.length) {
      let currentId = '';
      const marker = scrollY + 140;
      for (const sec of observedSections) {
        if (sec.offsetTop <= marker) {
          currentId = `#${sec.id}`;
        }
      }
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === currentId);
      });
    }
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------------
     2. Mobile Slide-Out Drawer (< 960px)
  ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const drawerClose = document.getElementById('drawer-close');
  const drawerBackdrop = document.getElementById('drawer-backdrop');

  function setDrawerOpen(open) {
    if (!mobileDrawer || !menuToggle) return;
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuToggle) menuToggle.addEventListener('click', () => setDrawerOpen(true));
  if (drawerClose) drawerClose.addEventListener('click', () => setDrawerOpen(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));
  if (mobileDrawer) {
    mobileDrawer.querySelectorAll('a, button[data-open-enquiry]').forEach((el) => {
      el.addEventListener('click', () => setDrawerOpen(false));
    });
  }

  /* ------------------------------------------------------------------------
     3. Hero Ken Burns Cross-Fade Carousel
  ------------------------------------------------------------------------ */
  const heroSlides = Array.from(document.querySelectorAll('.hero__slide'));
  const heroDots = Array.from(document.querySelectorAll('.hero__dot'));
  const heroIndexEl = document.getElementById('hero-slide-index');
  const heroCaptionEl = document.getElementById('hero-slide-caption');
  const heroCaptions = [
    'Roman Fountain Arrival Plaza',
    '3-Acre Lush Landscape Aerial',
    'Olympic Pool & Sun Deck',
    'Grand Roman Colonnade Entry'
  ];

  let activeSlide = 0;
  let heroTimer = null;

  function showHeroSlide(index) {
    if (!heroSlides.length) return;
    activeSlide = (index + heroSlides.length) % heroSlides.length;
    heroSlides.forEach((slide, i) => slide.classList.toggle('is-active', i === activeSlide));
    heroDots.forEach((dot, i) => dot.classList.toggle('is-active', i === activeSlide));
    if (heroIndexEl) heroIndexEl.textContent = String(activeSlide + 1).padStart(2, '0');
    if (heroCaptionEl) heroCaptionEl.textContent = heroCaptions[activeSlide] || '';
  }

  function startHeroCycle() {
    if (prefersReducedMotion || heroSlides.length < 2) return;
    stopHeroCycle();
    heroTimer = window.setInterval(() => showHeroSlide(activeSlide + 1), 5800);
  }

  function stopHeroCycle() {
    if (heroTimer) {
      window.clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.slide || 0);
      showHeroSlide(idx);
      startHeroCycle();
    });
  });

  const heroSection = document.getElementById('hero');
  if (heroSection) {
    heroSection.addEventListener('mouseenter', stopHeroCycle);
    heroSection.addEventListener('mouseleave', startHeroCycle);
  }
  startHeroCycle();

  /* ------------------------------------------------------------------------
     4. Hardware-Accelerated 3D Pointer Tilt Cards
  ------------------------------------------------------------------------ */
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotateX = (-y * 7).toFixed(2);
        const rotateY = (x * 7).toFixed(2);
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-3px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Scroll-Triggered Reveals & Animated Bento Count-Ups
  ------------------------------------------------------------------------ */
  const revealTargets = Array.from(document.querySelectorAll('[data-reveal]'));
  const butterflyStage = document.querySelector('.butterfly-stage');

  function animateCounter(el) {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';

    const target = Number(el.dataset.countTo || 0);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';

    if (prefersReducedMotion || target <= 0) {
      el.textContent = `${prefix}${target}${suffix}`;
      return;
    }

    const duration = 1350;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(eased * target);
      el.textContent = `${prefix}${val}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = `${prefix}${target}${suffix}`;
      }
    }
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          entry.target.querySelectorAll('[data-count-to]').forEach(animateCounter);
          revealObs.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    revealTargets.forEach((el) => revealObs.observe(el));
    if (butterflyStage) revealObs.observe(butterflyStage);
  } else {
    revealTargets.forEach((el) => el.classList.add('is-revealed'));
    document.querySelectorAll('[data-count-to]').forEach(animateCounter);
    if (butterflyStage) butterflyStage.classList.add('is-revealed');
  }

  /* ------------------------------------------------------------------------
     6. Interactive Butterfly Floor-Plate Wings & G+S+32 Tower Meter
  ------------------------------------------------------------------------ */
  const wingCatalog = {
    'wing-2bhk': {
      tag: '2 BHK ROMAN SIGNATURE',
      title: '851 Sq.ft. Carpet · Individual Corner Wing',
      desc: 'Zero shared walls, dual-aspect living & dining balcony, 100% Vastu-compliant kitchen and master suite orientation.',
      price: '₹92 Lakhs* <small>All-In</small>',
      config: '2 BHK · 851 Sq.ft.',
      modalTitle: 'Unlock 2 BHK Butterfly Wing Plan',
      modalSub: '851 Sq.ft. Carpet · ₹92 Lakhs* All-In · Zero Shared Walls.'
    },
    'wing-3bhk-969': {
      tag: '3 BHK IMPERIAL · EDITION I',
      title: '969 Sq.ft. Carpet · 3-Side Open Wing',
      desc: 'Corner independence with expansive foyer privacy, generous cross-ventilation corridors, and sunset deck views.',
      price: '₹1.04 Cr* <small>All-In</small>',
      config: '3 BHK · 969 Sq.ft.',
      modalTitle: 'Unlock 3 BHK Edition I Wing Plan',
      modalSub: '969 Sq.ft. Carpet · ₹1.04 Cr* All-In · 3-Side Open Wing.'
    },
    'wing-3bhk-1090': {
      tag: '3 BHK IMPERIAL · EDITION II',
      title: '1,090 Sq.ft. Carpet · Grand Family Wing',
      desc: 'Oversized Roman arch balcony, walk-in wardrobe alcove, and uninterrupted vistas over the 3-acre Roman greens.',
      price: '₹1.20 Cr* <small>All-In</small>',
      config: '3 BHK · 1,090 / 1,114 Sq.ft.',
      modalTitle: 'Unlock 3 BHK Edition II Wing Plan',
      modalSub: '1,090 Sq.ft. Carpet · ₹1.20 Cr* All-In · Grand Family Wing.'
    },
    'wing-3bhk-1114': {
      tag: '3 BHK IMPERIAL · EDITION III',
      title: '1,114 Sq.ft. Carpet · Flagship Corner Suite',
      desc: 'Our largest Butterfly residence with dual-master proportions, zero common walls, and panoramic East Pune skyline views.',
      price: '₹1.22 Cr* <small>All-In</small>',
      config: '3 BHK · 1,090 / 1,114 Sq.ft.',
      modalTitle: 'Unlock 3 BHK Edition III Wing Plan',
      modalSub: '1,114 Sq.ft. Carpet · ₹1.22 Cr* All-In · Flagship Corner Suite.'
    }
  };

  const bfWings = Array.from(document.querySelectorAll('.bf-wing'));
  const bfTag = document.getElementById('bf-tag');
  const bfTitle = document.getElementById('bf-title');
  const bfDesc = document.getElementById('bf-desc');
  const bfPrice = document.getElementById('bf-price');
  const bfCta = document.getElementById('bf-cta');

  function selectWing(wingKey) {
    const info = wingCatalog[wingKey];
    if (!info) return;
    bfWings.forEach((w) => w.classList.toggle('is-selected', w.dataset.wing === wingKey));
    if (bfTag) bfTag.textContent = info.tag;
    if (bfTitle) bfTitle.textContent = info.title;
    if (bfDesc) bfDesc.textContent = info.desc;
    if (bfPrice) bfPrice.innerHTML = info.price;
    if (bfCta) {
      bfCta.dataset.config = info.config;
      bfCta.dataset.modalTitle = info.modalTitle;
      bfCta.dataset.modalSub = info.modalSub;
    }
  }

  bfWings.forEach((wing) => {
    wing.addEventListener('click', () => selectWing(wing.dataset.wing));
    wing.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectWing(wing.dataset.wing);
      }
    });
  });

  const elevationZones = {
    rooftop: {
      title: 'Rooftop Sky Arena (Level 33)',
      desc: 'Interconnected rooftop terraces across the 6 towers featuring stargazing decks, sky lounge seating, and unobstructed 360° horizon vistas over Manjari.'
    },
    sky: {
      title: 'Imperial Sky Residences (Floors 17 – 32)',
      desc: 'Elevated luxury suites bathed in crisp breeze and sweeping panoramic views of East Pune, the 3-acre Roman lawns, and Olympic pool deck below.'
    },
    mid: {
      title: 'Garden-Canopy Butterfly Homes (Floors 01 – 16)',
      desc: 'Direct visual connection to cypress avenues, sunken amphitheatre plazas, and shaded travertine walkways while preserving zero-shared-wall tranquility.'
    },
    stilt: {
      title: 'Stilt Podium & 1-Acre Clubhouse',
      desc: 'Elevated vehicle-free podium hosting the Olympic-size swimming pool, central Roman fountain, cabanas, and the 1-acre multi-level clubhouse.'
    },
    ground: {
      title: 'Grand Colonnade Arrival & 3-Acre Greens',
      desc: 'Classical Roman archway boulevard, multi-tier security plaza, peripheral EV-ready traffic circulation, and ~65% open landscaped sanctuary.'
    }
  };

  const towerZones = Array.from(document.querySelectorAll('.tower-zone'));
  const zoneTitle = document.getElementById('zone-title');
  const zoneDesc = document.getElementById('zone-desc');

  towerZones.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.zone;
      const z = elevationZones[key];
      if (!z) return;
      towerZones.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (zoneTitle) zoneTitle.textContent = z.title;
      if (zoneDesc) zoneDesc.textContent = z.desc;
    });
  });

  /* ------------------------------------------------------------------------
     7. Fluid Pricing Tier Filter & Live EMI Calculator
  ------------------------------------------------------------------------ */
  const tierTabs = Array.from(document.querySelectorAll('.tier-tab'));
  const tierCards = Array.from(document.querySelectorAll('[data-tier-card]'));

  tierTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetTier = tab.dataset.tier;
      tierTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      tierCards.forEach((card) => {
        const match = targetTier === 'all' || card.dataset.tierCard === targetTier;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  // Live EMI Calculator
  const emiPriceInput = document.getElementById('emi-price');
  const emiDownPctInput = document.getElementById('emi-down-pct');
  const emiRateInput = document.getElementById('emi-rate');
  const emiTenureInput = document.getElementById('emi-tenure');
  const emiPresetBtns = Array.from(document.querySelectorAll('.emi-preset'));

  const emiPriceDisplay = document.getElementById('emi-price-display');
  const emiDownPctDisplay = document.getElementById('emi-down-pct-display');
  const emiDownDisplay = document.getElementById('emi-down-display');
  const emiRateDisplay = document.getElementById('emi-rate-display');
  const emiTenureDisplay = document.getElementById('emi-tenure-display');
  const emiMonthlyEl = document.getElementById('emi-monthly');
  const emiPrincipalValEl = document.getElementById('emi-principal-val');
  const emiTotalPrincipalEl = document.getElementById('emi-total-principal');
  const emiTotalInterestEl = document.getElementById('emi-total-interest');
  const emiBarPrincipal = document.getElementById('emi-bar-principal');
  const emiBarInterest = document.getElementById('emi-bar-interest');
  const emiLockCta = document.getElementById('emi-lock-cta');

  function formatIndianAmount(amount) {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(amount / 100000).toFixed(2)} L`;
  }

  function formatINR(num) {
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  }

  function recalcEMI() {
    if (!emiPriceInput || !emiDownPctInput || !emiRateInput || !emiTenureInput) return;

    const propertyPrice = Number(emiPriceInput.value);
    const downPct = Number(emiDownPctInput.value);
    const annualRate = Number(emiRateInput.value);
    const tenureYears = Number(emiTenureInput.value);

    const downPayment = propertyPrice * (downPct / 100);
    const principal = Math.max(0, propertyPrice - downPayment);
    const monthlyRate = annualRate / 12 / 100;
    const months = tenureYears * 12;

    let emi = 0;
    if (monthlyRate > 0 && months > 0) {
      const factor = Math.pow(1 + monthlyRate, months);
      emi = (principal * monthlyRate * factor) / (factor - 1);
    } else if (months > 0) {
      emi = principal / months;
    }

    const totalPayable = emi * months;
    const totalInterest = Math.max(0, totalPayable - principal);
    const pRatio = totalPayable > 0 ? (principal / totalPayable) * 100 : 50;
    const iRatio = 100 - pRatio;

    if (emiPriceDisplay) emiPriceDisplay.textContent = formatIndianAmount(propertyPrice);
    if (emiDownPctDisplay) emiDownPctDisplay.textContent = `${downPct}%`;
    if (emiDownDisplay) emiDownDisplay.textContent = formatIndianAmount(downPayment);
    if (emiRateDisplay) emiRateDisplay.textContent = `${annualRate.toFixed(1)}%`;
    if (emiTenureDisplay) emiTenureDisplay.textContent = `${tenureYears} Years`;

    if (emiMonthlyEl) emiMonthlyEl.textContent = formatINR(emi);
    if (emiPrincipalValEl) emiPrincipalValEl.textContent = formatIndianAmount(principal);
    if (emiTotalPrincipalEl) emiTotalPrincipalEl.textContent = formatIndianAmount(principal);
    if (emiTotalInterestEl) emiTotalInterestEl.textContent = formatIndianAmount(totalInterest);
    if (emiBarPrincipal) emiBarPrincipal.style.width = `${pRatio.toFixed(1)}%`;
    if (emiBarInterest) emiBarInterest.style.width = `${iRatio.toFixed(1)}%`;

    emiPresetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.emiPreset) === propertyPrice);
    });

    if (emiLockCta) {
      let emiConfig = '2 BHK · 851 Sq.ft.';
      if (propertyPrice >= 11500000) {
        emiConfig = '3 BHK · 1,090 / 1,114 Sq.ft.';
      } else if (propertyPrice >= 10000000) {
        emiConfig = '3 BHK · 969 Sq.ft.';
      }
      emiLockCta.dataset.config = emiConfig;
      emiLockCta.dataset.modalSub = `Estimated EMI ${formatINR(emi)}/mo for ${formatIndianAmount(propertyPrice)} (${tenureYears} yrs at ${annualRate.toFixed(1)}%).`;
    }
  }

  [emiPriceInput, emiDownPctInput, emiRateInput, emiTenureInput].forEach((input) => {
    if (input) input.addEventListener('input', recalcEMI);
  });

  document.querySelectorAll('[data-emi-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!emiPriceInput) return;
      emiPriceInput.value = btn.dataset.emiPreset;
      recalcEMI();
      if (btn.classList.contains('btn-link')) {
        const emiSection = document.getElementById('emi');
        if (emiSection) emiSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  recalcEMI();

  /* ------------------------------------------------------------------------
     8. 90+ Amenities Animated Tier Filter
  ------------------------------------------------------------------------ */
  const amenityPills = Array.from(document.querySelectorAll('.amenity-pill'));
  const mosaicCards = Array.from(document.querySelectorAll('.mosaic-card'));
  const amenityCatCards = Array.from(document.querySelectorAll('.amenity-cat-card'));

  amenityPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const cat = pill.dataset.amenityCat;
      amenityPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', String(active));
      });
      mosaicCards.forEach((card) => {
        card.classList.toggle('is-hidden', cat !== 'all' && card.dataset.cat !== cat);
      });
      amenityCatCards.forEach((card) => {
        card.classList.toggle('is-hidden', cat !== 'all' && card.dataset.cat !== cat);
      });
    });
  });

  /* ------------------------------------------------------------------------
     9. Unified Split 2-Column Priority Token Modal
  ------------------------------------------------------------------------ */
  const enquiryModal = document.getElementById('enquiry-modal');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalHeading = document.getElementById('modal-enquiry-title');
  const modalSubheading = document.getElementById('modal-enquiry-sub');
  const modalNameInput = document.getElementById('modal-name');
  const defaultModalTitle = modalHeading ? modalHeading.textContent : 'Unlock Pre-Launch Pricing';
  const defaultModalSub = modalSubheading
    ? modalSubheading.textContent
    : 'Receive the official e-brochure, Butterfly floor plans & early-bird pricing.';

  let hasSubmitted = false;
  let autoOpenCount = 0;      // 1 after initial auto-open on opening site
  let autoReopenCount = 0;    // 0 -> 1 (2nd appearance after 3s) -> 2 (3rd appearance after 3s)
  let reopenTimerId = null;
  let currentOpenMode = 'auto'; // 'auto' | 'manual'
  let lastTriggerEl = null;

  function isEnquiryModalOpen() {
    return Boolean(enquiryModal && !enquiryModal.hidden);
  }

  function clearReopenTimer() {
    if (reopenTimerId !== null) {
      window.clearTimeout(reopenTimerId);
      reopenTimerId = null;
    }
  }

  function selectModalRadio(configVal) {
    if (!configVal || !enquiryModal) return;
    const radios = Array.from(enquiryModal.querySelectorAll('input[name="modal-bhk"]'));
    const match = radios.find((r) => r.value === configVal);
    if (match) match.checked = true;
  }

  function openEnquiryModal(trigger, mode = 'manual') {
    if (!enquiryModal) return;

    clearReopenTimer();
    currentOpenMode = mode;
    lastTriggerEl = trigger || (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    const customTitle = trigger && trigger.dataset ? trigger.dataset.modalTitle : '';
    const customSub = trigger && trigger.dataset ? trigger.dataset.modalSub : '';
    const customConfig = trigger && trigger.dataset ? trigger.dataset.config : '';

    if (modalHeading) modalHeading.textContent = customTitle || defaultModalTitle;
    if (modalSubheading) modalSubheading.textContent = customSub || defaultModalSub;
    if (customConfig) selectModalRadio(customConfig);

    enquiryModal.hidden = false;
    enquiryModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    window.requestAnimationFrame(() => {
      enquiryModal.classList.add('is-visible');
      if (mode === 'manual' && modalNameInput) {
        modalNameInput.focus({ preventScroll: true });
      }
    });
  }

  function closeEnquiryModal() {
    if (!enquiryModal || enquiryModal.hidden) return;
    enquiryModal.classList.remove('is-visible');
    enquiryModal.setAttribute('aria-hidden', 'true');
    enquiryModal.hidden = true;

    if (!mobileDrawer || !mobileDrawer.classList.contains('is-open')) {
      document.body.style.overflow = '';
    }

    if (currentOpenMode === 'manual' && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus({ preventScroll: true });
    }

    // Reopen cadence matching ANP Privado: open on load -> +3s after 1st close -> +3s after 2nd close -> stop
    if (!hasSubmitted && currentOpenMode === 'auto' && autoReopenCount < 2) {
      clearReopenTimer();
      reopenTimerId = window.setTimeout(() => {
        reopenTimerId = null;
        if (hasSubmitted || isEnquiryModalOpen()) return;
        autoReopenCount += 1;
        openEnquiryModal(null, 'auto');
      }, 3000);
    }
  }

  document.querySelectorAll('[data-open-enquiry]').forEach((trigger) => {
    const activate = (e) => {
      if (e) e.preventDefault();
      openEnquiryModal(trigger, 'manual');
    };

    trigger.addEventListener('click', activate);
    if (trigger.getAttribute('role') === 'button') {
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(e);
        }
      });
    }
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeEnquiryModal);
  if (modalBackdrop) modalBackdrop.addEventListener('click', closeEnquiryModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isEnquiryModalOpen()) {
      closeEnquiryModal();
    }
  });

  // Appearance #1: Open automatically on site load (no sessionStorage block)
  function triggerInitialPopup() {
    if (hasSubmitted || autoOpenCount > 0 || isEnquiryModalOpen()) return;
    if (mobileDrawer && mobileDrawer.classList.contains('is-open')) return;
    autoOpenCount = 1;
    openEnquiryModal(null, 'auto');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.setTimeout(triggerInitialPopup, 150);
    });
  } else {
    window.setTimeout(triggerInitialPopup, 150);
  }

  /* ------------------------------------------------------------------------
     10. CRM Webhook Integration + Form Validation + Thank-You Redirect
  ------------------------------------------------------------------------ */
  const CRM_ENDPOINT = 'https://propertypilotcrm.com/api/webhooks/google-ads/';
  const CRM_GOOGLE_KEY = 'googleapikey2026';
  const CRM_FORM_ID = 'casagrand_romantown_web';
  const CRM_FORM_NAME = 'Casagrand Codename Romantown Website';

  (function captureAdLandingUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('gclid') || params.get('utm_source') || params.get('campaign_id')) {
      try {
        window.sessionStorage.setItem('landing_url', window.location.href);
      } catch (_) {}
    }
  })();

  function getLandingUrl() {
    let saved = null;
    try {
      saved = window.sessionStorage.getItem('landing_url');
    } catch (_) {}
    return saved || window.location.href;
  }

  function getAdParams() {
    try {
      return new URL(getLandingUrl()).searchParams;
    } catch (_) {
      return new URLSearchParams(window.location.search);
    }
  }

  function isFromAd() {
    const p = getAdParams();
    return Boolean(p.get('gclid') || p.get('utm_source') || p.get('campaign_id'));
  }

  let leadId = null;
  function newLeadId() {
    return 'cr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  function setFieldError(inputEl, message) {
    if (!inputEl) return;
    const field = inputEl.closest('.form-field');
    const errEl = field ? field.querySelector('.field-error') : null;
    if (errEl) errEl.textContent = message || '';
  }

  function wireEnquiryForm(formId, bannerId, radioName) {
    const form = document.getElementById(formId);
    const banner = document.getElementById(bannerId);
    if (!form || !banner) return;

    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    const emailInput = form.querySelector('input[name="email"]');
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitErrEl = document.getElementById('modal-submit-error');
    const defaultBtnText = submitBtn ? submitBtn.textContent.trim() : 'Request a Call Back';

    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
        setFieldError(phoneInput, '');
      });
    }

    if (nameInput) {
      nameInput.addEventListener('input', () => setFieldError(nameInput, ''));
    }
    if (emailInput) {
      emailInput.addEventListener('input', () => setFieldError(emailInput, ''));
    }

    function setSubmitError(msg) {
      if (!submitErrEl) return;
      submitErrEl.textContent = msg || '';
      submitErrEl.hidden = !msg;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      banner.hidden = true;
      setSubmitError('');

      const name = (nameInput ? nameInput.value : '').trim();
      const phoneDigits = (phoneInput ? phoneInput.value : '').replace(/\D/g, '');
      const email = (emailInput ? emailInput.value : '').trim();
      const selectedRadio = form.querySelector(`input[name="${radioName}"]:checked`);
      const config = selectedRadio ? selectedRadio.value : '2 BHK · 851 Sq.ft.';

      let valid = true;
      setFieldError(nameInput, '');
      setFieldError(phoneInput, '');
      setFieldError(emailInput, '');

      if (name.length < 2) {
        setFieldError(nameInput, 'Please enter your full name.');
        if (valid && nameInput) nameInput.focus();
        valid = false;
      }

      if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
        setFieldError(phoneInput, 'Please enter a valid 10-digit Indian mobile number.');
        if (valid && phoneInput) phoneInput.focus();
        valid = false;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailInput, 'Please enter a valid email address or leave blank.');
        if (valid && emailInput) emailInput.focus();
        valid = false;
      }

      if (!valid) return;

      const adP = getAdParams();
      const payload = {
        name,
        phone: phoneDigits,
        email: email || '',
        configuration: config || '',
        page_url: getLandingUrl(),
        form_id: CRM_FORM_ID,
        form_name: CRM_FORM_NAME
      };

      if (isFromAd()) {
        if (!leadId) leadId = newLeadId();
        payload.lead_id = leadId;
        if (adP.get('campaign_id')) payload.campaign_id = adP.get('campaign_id');
        if (adP.get('adgroup_id')) payload.adgroup_id = adP.get('adgroup_id');
        if (adP.get('creative_id')) payload.creative_id = adP.get('creative_id');
        if (adP.get('gclid')) payload.gclid = adP.get('gclid');
      }
      if (CRM_GOOGLE_KEY) payload.google_key = CRM_GOOGLE_KEY;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        const res = await fetch(CRM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const out = await res.json();
        if (res.ok && out.status === 'success') {
          hasSubmitted = true;
          leadId = null;
          clearReopenTimer();
          document.querySelectorAll('.blurred-plan-card').forEach((card) => {
            card.classList.add('is-unlocked');
          });

          try {
            window.sessionStorage.setItem('cg_ty_name', name);
            window.sessionStorage.setItem('cg_ty_phone', `+91 ${phoneDigits}`);
            window.sessionStorage.setItem('cg_ty_config', config);
            window.sessionStorage.setItem('cg_plans_unlocked', '1');
          } catch (_) {}

          const phoneSpan = banner.querySelector('.js-submitted-phone');
          if (phoneSpan) phoneSpan.textContent = `+91 ${phoneDigits} (${config})`;
          banner.hidden = false;
          form.reset();

          const defaultRadio = form.querySelector(`input[name="${radioName}"]`);
          if (defaultRadio) defaultRadio.checked = true;

          window.location.href = './thank-you.html';
        } else {
          setSubmitError((out && (out.message || out.error)) || 'Could not submit. Please try again.');
        }
      } catch (_) {
        setSubmitError('Network error. Please try again.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }

  try {
    if (window.sessionStorage.getItem('cg_plans_unlocked') === '1') {
      hasSubmitted = true;
      clearReopenTimer();
      document.querySelectorAll('.blurred-plan-card').forEach((card) => {
        card.classList.add('is-unlocked');
      });
    }
  } catch (_) {}

  wireEnquiryForm('modal-enquiry-form', 'modal-success-banner', 'modal-bhk');
})();
