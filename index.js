/* ==========================================================================
   ANP PRIVADO V2 — INTERACTIVE CONTROLLER
   ========================================================================== */
(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. SCROLL PROGRESS HAIRLINE & STICKY HEADER
  ------------------------------------------------------------------------ */
  const scrollProgressEl = document.getElementById("scroll-progress");
  const siteHeader = document.getElementById("site-header");

  function updateScrollChrome() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (siteHeader) {
      siteHeader.classList.toggle("is-scrolled", scrollY > 40);
    }
    if (scrollProgressEl) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      scrollProgressEl.style.transform = `scaleX(${ratio})`;
    }
  }

  window.addEventListener("scroll", updateScrollChrome, { passive: true });
  updateScrollChrome();

  /* ------------------------------------------------------------------------
     2. MOBILE NAVIGATION DRAWER
  ------------------------------------------------------------------------ */
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");

  function setDrawerOpen(open) {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.classList.toggle("is-open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    mobileToggle.setAttribute("aria-expanded", String(open));
    if (open) {
      document.body.classList.add("is-modal-open");
    } else if (!isEnquiryModalOpen()) {
      document.body.classList.remove("is-modal-open");
    }
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.contains("is-open");
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll("[data-close-drawer]").forEach((el) => {
      el.addEventListener("click", () => setDrawerOpen(false));
    });
  }

  /* ------------------------------------------------------------------------
     3. HERO VIDEO CONTROLS (Skip Opening Title Slate + Safe Icon Toggling)
  ------------------------------------------------------------------------ */
  const heroVideo = document.getElementById("hero-video");
  const playToggleBtn = document.getElementById("video-toggle-play");
  const muteToggleBtn = document.getElementById("video-toggle-mute");
  const HERO_INTRO_SKIP_SEC = 6.0;

  if (heroVideo && playToggleBtn && muteToggleBtn) {
    const iconPause = playToggleBtn.querySelector(".icon-pause");
    const iconPlay = playToggleBtn.querySelector(".icon-play");
    const iconMuted = muteToggleBtn.querySelector(".icon-muted");
    const iconSound = muteToggleBtn.querySelector(".icon-sound");

    function seekPastIntroSlate() {
      if (!Number.isFinite(heroVideo.duration) || heroVideo.duration <= HERO_INTRO_SKIP_SEC + 1) {
        heroVideo.classList.add("is-video-ready");
        return;
      }
      if (heroVideo.currentTime < HERO_INTRO_SKIP_SEC - 0.25) {
        try {
          heroVideo.currentTime = HERO_INTRO_SKIP_SEC;
        } catch (err) {
          // Ignore seek errors before buffer is ready; loadeddata/canplay retries
        }
      } else {
        heroVideo.classList.add("is-video-ready");
      }
    }

    function syncPlayIcons() {
      const paused = heroVideo.paused;
      if (iconPause) iconPause.toggleAttribute("hidden", paused);
      if (iconPlay) iconPlay.toggleAttribute("hidden", !paused);
      playToggleBtn.setAttribute("aria-label", paused ? "Play background video" : "Pause background video");
    }

    function syncMuteIcons() {
      const muted = heroVideo.muted;
      if (iconMuted) iconMuted.toggleAttribute("hidden", !muted);
      if (iconSound) iconSound.toggleAttribute("hidden", muted);
      muteToggleBtn.setAttribute("aria-label", muted ? "Turn sound on" : "Mute sound");
    }

    if (prefersReducedMotion) {
      heroVideo.pause();
    } else {
      heroVideo.addEventListener("loadedmetadata", seekPastIntroSlate);
      heroVideo.addEventListener("loadeddata", seekPastIntroSlate);
      heroVideo.addEventListener("canplay", seekPastIntroSlate);
      heroVideo.addEventListener("seeked", () => {
        if (heroVideo.currentTime >= HERO_INTRO_SKIP_SEC - 0.25) {
          heroVideo.classList.add("is-video-ready");
        }
      });
      heroVideo.addEventListener("timeupdate", () => {
        if (!Number.isFinite(heroVideo.duration)) return;
        if (
          heroVideo.currentTime < HERO_INTRO_SKIP_SEC - 0.25 ||
          heroVideo.currentTime >= heroVideo.duration - 0.3
        ) {
          heroVideo.currentTime = HERO_INTRO_SKIP_SEC;
        } else if (!heroVideo.classList.contains("is-video-ready")) {
          heroVideo.classList.add("is-video-ready");
        }
      });

      if (heroVideo.readyState >= 1) {
        seekPastIntroSlate();
      }
    }

    syncPlayIcons();
    syncMuteIcons();

    heroVideo.addEventListener("play", syncPlayIcons);
    heroVideo.addEventListener("pause", syncPlayIcons);
    heroVideo.addEventListener("volumechange", syncMuteIcons);

    playToggleBtn.addEventListener("click", () => {
      if (heroVideo.paused) {
        if (!prefersReducedMotion && heroVideo.currentTime < HERO_INTRO_SKIP_SEC - 0.25) {
          seekPastIntroSlate();
        }
        heroVideo.play().then(syncPlayIcons).catch(syncPlayIcons);
      } else {
        heroVideo.pause();
        syncPlayIcons();
      }
    });

    muteToggleBtn.addEventListener("click", () => {
      heroVideo.muted = !heroVideo.muted;
      syncMuteIcons();
    });
  }

  /* ------------------------------------------------------------------------
     4. INTERSECTION OBSERVER REVEALS, COUNTERS, SVG FLOOR PLATE & BARS
  ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll("[data-reveal]");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const delay = Number(entry.target.dataset.revealDelay || 0);
          if (delay > 0) {
            entry.target.style.transitionDelay = `${delay}ms`;
          }
          entry.target.classList.add("is-revealed");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  // Numeric Counters
  const countersGrid = document.getElementById("counters-grid");
  let countersAnimated = false;

  function formatCounterValue(val, decimals, format, prefix) {
    let str = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
    if (format === "comma") {
      str = Number(str).toLocaleString("en-IN");
    }
    return `${prefix || ""}${str}`;
  }

  function animateCounters() {
    if (!countersGrid || countersAnimated) return;
    countersAnimated = true;

    const nums = countersGrid.querySelectorAll(".counter-num");
    if (prefersReducedMotion) {
      nums.forEach((el) => {
        const target = parseFloat(el.dataset.target || "0");
        const decimals = parseInt(el.dataset.decimals || "0", 10);
        el.textContent = formatCounterValue(target, decimals, el.dataset.format, el.dataset.prefix);
      });
      return;
    }

    const duration = 1250;
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);

      nums.forEach((el) => {
        const target = parseFloat(el.dataset.target || "0");
        const decimals = parseInt(el.dataset.decimals || "0", 10);
        const current = target * eased;
        el.textContent = formatCounterValue(current, decimals, el.dataset.format, el.dataset.prefix);
      });

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        nums.forEach((el) => {
          const target = parseFloat(el.dataset.target || "0");
          const decimals = parseInt(el.dataset.decimals || "0", 10);
          el.textContent = formatCounterValue(target, decimals, el.dataset.format, el.dataset.prefix);
        });
      }
    }

    requestAnimationFrame(tick);
  }

  if (countersGrid) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      animateCounters();
    } else {
      const counterObs = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            animateCounters();
            obs.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      counterObs.observe(countersGrid);
    }
  }

  // Animated SVG Floor Plate
  const floorplateSvg = document.getElementById("floorplate-svg");
  if (floorplateSvg) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      floorplateSvg.classList.add("is-drawn");
    } else {
      const fpObs = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            floorplateSvg.classList.add("is-drawn");
            obs.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      fpObs.observe(floorplateSvg);
    }
  }

  // Connectivity Progress Bars
  const connGrid = document.getElementById("connectivity-grid");
  function fillConnectivityBars() {
    if (!connGrid) return;
    connGrid.querySelectorAll(".conn-bar-fill").forEach((bar) => {
      bar.style.width = `${bar.dataset.width || 0}%`;
    });
  }

  if (connGrid) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      fillConnectivityBars();
    } else {
      const connObs = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            fillConnectivityBars();
            obs.disconnect();
          }
        },
        { threshold: 0.2 }
      );
      connObs.observe(connGrid);
    }
  }

  /* ------------------------------------------------------------------------
     5. INTERACTIVE ARCHITECTURE SWITCHER & WING INSPECTOR
  ------------------------------------------------------------------------ */
  const wingCopy = {
    A: {
      badge: "WING A · NORTH-WEST",
      detail:
        "Dual-aspect corner layout with zero shared living walls, cross-ventilation voids, and ~200 ft. separation to the opposing tower."
    },
    B: {
      badge: "WING B · NORTH-EAST",
      detail:
        "Morning-light orientation with private skydeck, all en-suite bedrooms, and unobstructed landscaped horizon views."
    },
    C: {
      badge: "WING C · SOUTH-WEST",
      detail:
        "Pashan Hill green backdrop with recessed sit-out deck, dedicated powder room, and acoustic isolation from adjacent residences."
    },
    D: {
      badge: "WING D · SOUTH-EAST",
      detail:
        "Overlooking the 80% open podium waterscapes and Lazy River, anchored off a high-speed 3.0 m/s central elevator lobby."
    }
  };

  const wingEls = document.querySelectorAll(".fp-wing");
  const wingBadge = document.getElementById("wing-badge");
  const wingDetail = document.getElementById("wing-detail");

  function selectWing(wingKey) {
    const data = wingCopy[wingKey];
    if (!data) return;
    wingEls.forEach((g) => g.classList.toggle("is-selected", g.dataset.wing === wingKey));
    if (wingBadge) wingBadge.textContent = data.badge;
    if (wingDetail) wingDetail.textContent = data.detail;
  }

  wingEls.forEach((g) => {
    g.addEventListener("click", () => selectWing(g.dataset.wing));
    g.addEventListener("mouseenter", () => selectWing(g.dataset.wing));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectWing(g.dataset.wing);
      }
    });
  });

  // Architecture View Mode Pills
  const archPills = document.querySelectorAll("[data-arch-mode]");
  const archPanels = {
    wing: document.getElementById("arch-panel-wing"),
    master: document.getElementById("arch-panel-master"),
    elevation: document.getElementById("arch-panel-elevation")
  };

  archPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const mode = pill.dataset.archMode;
      archPills.forEach((btn) => {
        const active = btn === pill;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      Object.entries(archPanels).forEach(([key, panel]) => {
        if (!panel) return;
        const show = key === mode;
        panel.hidden = !show;
        panel.classList.toggle("is-active", show);
      });
    });
  });

  // Residences BHK Tabs
  const bhkTabs = document.querySelectorAll("[data-bhk-tab]");
  const bhkPanels = {
    "3bhk": document.getElementById("bhk-panel-3bhk"),
    "4bhk": document.getElementById("bhk-panel-4bhk"),
    "5bhk": document.getElementById("bhk-panel-5bhk")
  };

  bhkTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.bhkTab;
      bhkTabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      Object.entries(bhkPanels).forEach(([key, panel]) => {
        if (!panel) return;
        const show = key === target;
        panel.hidden = !show;
        panel.classList.toggle("is-active", show);
      });
    });
  });

  /* ------------------------------------------------------------------------
     6. AMENITIES TIER FILTERING & 20-RENDER CAROUSEL
  ------------------------------------------------------------------------ */
  const carouselViewport = document.getElementById("carousel-viewport");
  const carouselTrack = document.getElementById("carousel-track");
  const carouselPrev = document.getElementById("carousel-prev");
  const carouselNext = document.getElementById("carousel-next");
  const carouselProgressFill = document.getElementById("carousel-progress-fill");
  const carouselCounter = document.getElementById("carousel-counter");

  const tierFilterBtns = document.querySelectorAll("[data-tier-filter]");
  const tierCards = document.querySelectorAll("[data-tier-card]");

  let currentSlide = 0;

  function getVisibleCount() {
    const w = window.innerWidth;
    if (w <= 640) return 1;
    if (w <= 1120) return 2;
    return 3;
  }

  function getVisibleSlides() {
    if (!carouselTrack) return [];
    return Array.from(carouselTrack.querySelectorAll(".carousel-slide")).filter((s) => !s.hidden);
  }

  function updateCarousel() {
    if (!carouselTrack) return;
    const slides = getVisibleSlides();
    if (slides.length === 0) return;

    const visible = Math.min(getVisibleCount(), slides.length);
    const maxIndex = Math.max(0, slides.length - visible);
    currentSlide = Math.min(Math.max(0, currentSlide), maxIndex);

    const firstSlide = slides[0];
    if (firstSlide) {
      const gap = parseFloat(getComputedStyle(carouselTrack).gap || "20") || 20;
      const step = firstSlide.getBoundingClientRect().width + gap;
      carouselTrack.style.transform = `translate3d(${-currentSlide * step}px, 0, 0)`;
    }

    if (carouselPrev) carouselPrev.disabled = currentSlide === 0;
    if (carouselNext) carouselNext.disabled = currentSlide >= maxIndex;

    const startDisplay = String(currentSlide + 1).padStart(2, "0");
    const endDisplay = String(Math.min(slides.length, currentSlide + visible)).padStart(2, "0");
    const totalDisplay = String(slides.length).padStart(2, "0");
    if (carouselCounter) {
      carouselCounter.textContent = visible > 1 ? `${startDisplay}\u2013${endDisplay} / ${totalDisplay}` : `${startDisplay} / ${totalDisplay}`;
    }

    if (carouselProgressFill) {
      const pct = maxIndex > 0 ? ((currentSlide + visible) / slides.length) * 100 : 100;
      carouselProgressFill.style.width = `${Math.min(100, Math.max(12, pct))}%`;
    }
  }

  // Tier Filter Tabs
  tierFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.tierFilter || "all";

      tierFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      tierCards.forEach((card) => {
        const tier = card.dataset.tierCard;
        if (filter === "all") {
          card.classList.remove("is-highlighted", "is-dimmed");
        } else {
          card.classList.toggle("is-highlighted", tier === filter);
          card.classList.toggle("is-dimmed", tier !== filter);
        }
      });

      if (carouselTrack) {
        carouselTrack.querySelectorAll(".carousel-slide").forEach((slide) => {
          const matches = filter === "all" || slide.dataset.tier === filter;
          slide.hidden = !matches;
        });
      }

      currentSlide = 0;
      updateCarousel();
    });
  });

  if (carouselPrev && carouselNext) {
    carouselPrev.addEventListener("click", () => {
      currentSlide -= 1;
      updateCarousel();
    });
    carouselNext.addEventListener("click", () => {
      currentSlide += 1;
      updateCarousel();
    });
  }

  if (carouselViewport) {
    carouselViewport.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        currentSlide -= 1;
        updateCarousel();
      } else if (e.key === "ArrowRight") {
        currentSlide += 1;
        updateCarousel();
      }
    });

    let touchStartX = 0;
    carouselViewport.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    carouselViewport.addEventListener(
      "touchend",
      (e) => {
        const diff = touchStartX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 40) {
          currentSlide += diff > 0 ? 1 : -1;
          updateCarousel();
        }
      },
      { passive: true }
    );
  }

  window.addEventListener("resize", updateCarousel);
  updateCarousel();

  /* ------------------------------------------------------------------------
     7. MEDIA LIGHTBOX DIALOG (Unlocked Floor Plans Only — Post Submit)
  ------------------------------------------------------------------------ */
  const lightbox = document.getElementById("media-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxClose = document.getElementById("lightbox-close");

  function openLightboxSingle(src, title) {
    if (!lightbox || !lightboxImg || !lightboxTitle) return;
    lightboxImg.src = src;
    lightboxImg.alt = title;
    lightboxTitle.textContent = title;
    if (typeof lightbox.showModal === "function") {
      if (!lightbox.open) lightbox.showModal();
    } else {
      lightbox.setAttribute("open", "");
    }
  }

  function closeLightbox() {
    if (!lightbox) return;
    if (typeof lightbox.close === "function") {
      if (lightbox.open) lightbox.close();
    } else {
      lightbox.removeAttribute("open");
    }
  }

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lightbox-stage") || e.target.classList.contains("lightbox-img-frame")) {
        closeLightbox();
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. INTERACTIVE GOOGLE MAP LOADER
  ------------------------------------------------------------------------ */
  const loadMapBtn = document.getElementById("load-map-btn");
  const mapPreview = document.getElementById("map-preview");
  const mapIframeWrap = document.getElementById("map-iframe-wrap");

  if (loadMapBtn && mapPreview && mapIframeWrap) {
    loadMapBtn.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.title = "ANP Privado — Pan Card Club Road, Baner, Pune";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.src =
        "https://maps.google.com/maps?q=ANP+Privado+Pan+Card+Club+Road+Baner+Pune&t=&z=14&ie=UTF8&iwloc=&output=embed";
      mapIframeWrap.appendChild(iframe);
      mapPreview.hidden = true;
      mapIframeWrap.hidden = false;
    });
  }

  /* ------------------------------------------------------------------------
     9. EMI CALCULATOR (Default ₹2.75 Cr, Crimson Track & Thumb)
  ------------------------------------------------------------------------ */
  const amountInput = document.getElementById("emi-amount");
  const rateInput = document.getElementById("emi-rate");
  const tenureInput = document.getElementById("emi-tenure");

  const amountDisplay = document.getElementById("emi-amount-display");
  const rateDisplay = document.getElementById("emi-rate-display");
  const tenureDisplay = document.getElementById("emi-tenure-display");
  const emiMonthlyEl = document.getElementById("emi-monthly");
  const emiPrincipalEl = document.getElementById("emi-principal");
  const emiInterestEl = document.getElementById("emi-interest");
  const emiTotalEl = document.getElementById("emi-total");

  function formatINR(num) {
    return `\u20B9${Math.round(num).toLocaleString("en-IN")}`;
  }

  function formatLoanCroreLakhs(amount) {
    if (amount >= 10000000) {
      return `\u20B9${(amount / 10000000).toFixed(2)} Cr`;
    }
    return `\u20B9${Math.round(amount / 100000)} Lakhs`;
  }

  function updateRangeFill(input) {
    if (!input) return;
    const min = parseFloat(input.min);
    const max = parseFloat(input.max);
    const val = parseFloat(input.value);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    input.style.background = `linear-gradient(to right, #b73a46 0%, #dc4755 ${pct}%, rgba(248, 250, 253, 0.16) ${pct}%, rgba(248, 250, 253, 0.16) 100%)`;
  }

  function calculateEMI() {
    if (!amountInput || !rateInput || !tenureInput) return;

    const P = parseFloat(amountInput.value);
    const annualRate = parseFloat(rateInput.value);
    const years = parseInt(tenureInput.value, 10);

    const r = annualRate / 12 / 100;
    const n = years * 12;

    const factor = Math.pow(1 + r, n);
    const emi = r > 0 ? (P * r * factor) / (factor - 1) : P / n;
    const totalPayable = emi * n;
    const totalInterest = totalPayable - P;

    if (amountDisplay) amountDisplay.textContent = formatLoanCroreLakhs(P);
    if (rateDisplay) rateDisplay.textContent = `${annualRate.toFixed(2)}% p.a.`;
    if (tenureDisplay) tenureDisplay.textContent = `${years} Years`;

    if (emiMonthlyEl) emiMonthlyEl.textContent = formatINR(emi);
    if (emiPrincipalEl) emiPrincipalEl.textContent = formatINR(P);
    if (emiInterestEl) emiInterestEl.textContent = formatINR(totalInterest);
    if (emiTotalEl) emiTotalEl.textContent = formatINR(totalPayable);

    updateRangeFill(amountInput);
    updateRangeFill(rateInput);
    updateRangeFill(tenureInput);
  }

  [amountInput, rateInput, tenureInput].forEach((input) => {
    if (input) input.addEventListener("input", calculateEMI);
  });
  calculateEMI();

  /* ------------------------------------------------------------------------
     10. FAQ ACCORDION
  ------------------------------------------------------------------------ */
  const faqItems = document.querySelectorAll("#faq-accordion .faq-item");

  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    const panel = item.querySelector(".faq-panel");
    if (!trigger || !panel) return;

    trigger.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      faqItems.forEach((other) => {
        const otherBtn = other.querySelector(".faq-trigger");
        const otherPanel = other.querySelector(".faq-panel");
        other.classList.remove("is-open");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        if (otherPanel) otherPanel.hidden = true;
      });

      if (willOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        panel.hidden = false;
      }
    });
  });

  /* ------------------------------------------------------------------------
     11. CRITICAL: ENQUIRY POPUP CADENCE + BLURRED FLOOR-PLAN GATING
         1) Opens automatically on site load (Appearance #1)
         2) Close -> waits 3,000 ms -> reopens automatically (Appearance #2)
         3) Close -> waits 3,000 ms -> reopens one more time (Appearance #3)
         4) Stops permanently after 3rd close OR any form submission
         - Clicking any CTA, brochure photo, or blurred floor plan opens the
           Enquiry Modal with contextual heading & BHK pre-selection.
         - After submission, floor plans unblur & allow full-res inspection.
  ------------------------------------------------------------------------ */
  const enquiryModal = document.getElementById("enquiry-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalHeading = document.getElementById("modal-heading");
  const modalSubheading = document.getElementById("modal-subheading");
  const modalForm = document.getElementById("modal-enquiry-form");
  const inlineForm = document.getElementById("inline-enquiry-form");
  const modalNameInput = document.getElementById("modal-name");
  const unlockToast = document.getElementById("unlock-toast");

  const DEFAULT_MODAL_TITLE = "Book a Site Visit";
  const DEFAULT_MODAL_SUB =
    "Receive the official e-brochure, unlocked floor plans & exclusive pre-launch pricing.";

  let hasSubmitted = false;
  let autoOpenCount = 0;      // 1 after initial auto-open on page load
  let autoReopenCount = 0;    // 0 -> 1 (2nd appearance) -> 2 (3rd appearance)
  let reopenTimerId = null;
  let currentOpenMode = "auto"; // "auto" | "manual"
  let lastFocusedEl = null;

  function isEnquiryModalOpen() {
    return Boolean(enquiryModal && !enquiryModal.hidden);
  }

  function clearReopenTimer() {
    if (reopenTimerId !== null) {
      window.clearTimeout(reopenTimerId);
      reopenTimerId = null;
    }
  }

  function preselectModalBhk(bhkValue) {
    if (!modalForm || !bhkValue) return;
    const radio = modalForm.querySelector(`input[name="modal-bhk"][value="${bhkValue}"]`);
    if (radio) {
      radio.checked = true;
    }
  }

  function unlockAllPlans() {
    document.querySelectorAll(".blurred-plan-trigger").forEach((trigger) => {
      trigger.classList.remove("is-locked");
      trigger.classList.add("is-unlocked");
      const lockLabel = trigger.querySelector(".js-lock-label");
      if (lockLabel) {
        lockLabel.textContent = "Unlocked — Click to Inspect Full Plan";
      }
    });

    document.querySelectorAll(".js-gated-plan").forEach((btn) => {
      if (!btn.classList.contains("blurred-plan-trigger")) {
        btn.textContent = "Inspect Full Plan";
      }
    });

    if (unlockToast) {
      unlockToast.hidden = false;
      window.setTimeout(() => {
        unlockToast.hidden = true;
      }, 5000);
    }
  }

  function openEnquiryModal({ mode = "manual", bhk = "", title = "", sub = "" } = {}) {
    if (!enquiryModal) return;

    clearReopenTimer();
    currentOpenMode = mode;

    if (modalHeading) {
      modalHeading.textContent = title || DEFAULT_MODAL_TITLE;
    }
    if (modalSubheading) {
      modalSubheading.textContent = sub || DEFAULT_MODAL_SUB;
    }

    if (bhk) {
      preselectModalBhk(bhk);
    }

    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    enquiryModal.hidden = false;
    enquiryModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-modal-open");

    requestAnimationFrame(() => {
      enquiryModal.classList.add("is-visible");
      if (mode === "manual" && modalNameInput) {
        modalNameInput.focus({ preventScroll: true });
      }
    });
  }

  function closeEnquiryModal() {
    if (!enquiryModal || enquiryModal.hidden) return;

    enquiryModal.classList.remove("is-visible");
    enquiryModal.setAttribute("aria-hidden", "true");
    enquiryModal.hidden = true;

    if (!mobileDrawer || !mobileDrawer.classList.contains("is-open")) {
      document.body.classList.remove("is-modal-open");
    }

    if (lastFocusedEl && typeof lastFocusedEl.focus === "function" && currentOpenMode === "manual") {
      lastFocusedEl.focus({ preventScroll: true });
    }

    // Schedule 3,000 ms reopen ONLY for automatic appearances #1 and #2 if not submitted
    if (!hasSubmitted && currentOpenMode === "auto" && autoReopenCount < 2) {
      clearReopenTimer();
      reopenTimerId = window.setTimeout(() => {
        reopenTimerId = null;
        if (hasSubmitted || isEnquiryModalOpen()) return;
        autoReopenCount += 1;
        openEnquiryModal({ mode: "auto" });
      }, 3000);
    }
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeEnquiryModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", closeEnquiryModal);
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (isEnquiryModalOpen()) {
        closeEnquiryModal();
      } else if (mobileDrawer && mobileDrawer.classList.contains("is-open")) {
        setDrawerOpen(false);
      }
    }
  });

  // All CTAs & Brochure Photos -> Open Contextual Enquiry Modal
  document.querySelectorAll(".js-open-enquiry").forEach((el) => {
    el.addEventListener("click", () => {
      openEnquiryModal({
        mode: "manual",
        bhk: el.dataset.bhk || "",
        title: el.dataset.modalTitle || "",
        sub: el.dataset.modalSub || ""
      });
    });
  });

  // Blurred Floor Plans & Master Plan / Elevation -> Open Enquiry Modal until submitted, then open Lightbox
  document.querySelectorAll(".js-gated-plan").forEach((el) => {
    el.addEventListener("click", () => {
      if (hasSubmitted && el.dataset.src) {
        openLightboxSingle(el.dataset.src, el.dataset.title || "ANP Privado Architectural Plan");
        return;
      }
      openEnquiryModal({
        mode: "manual",
        bhk: el.dataset.bhk || "",
        title: el.dataset.modalTitle || "Unlock High-Res Floor Plan & Cost Sheet",
        sub: el.dataset.modalSub || DEFAULT_MODAL_SUB
      });
    });
  });

  // Trigger #1: Automatically appear on opening site
  function triggerInitialPopup() {
    if (hasSubmitted || autoOpenCount > 0 || isEnquiryModalOpen()) return;
    autoOpenCount = 1;
    openEnquiryModal({ mode: "auto" });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      window.setTimeout(triggerInitialPopup, 150);
    });
  } else {
    window.setTimeout(triggerInitialPopup, 150);
  }

  /* ------------------------------------------------------------------------
     12. CRM WEBHOOK SUBMISSION + VALIDATION + THANK-YOU REDIRECT
  ------------------------------------------------------------------------ */
  const CRM_ENDPOINT = "https://propertypilotcrm.com/api/webhooks/google-ads/";
  const CRM_GOOGLE_KEY = "googleapikey2026";
  const CRM_FORM_ID = "anp_privado_web";
  const CRM_FORM_NAME = "ANP Privado Website";

  (function captureAdLandingUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("gclid") || params.get("utm_source") || params.get("campaign_id")) {
      try {
        window.sessionStorage.setItem("landing_url", window.location.href);
      } catch (_) {}
    }
  })();

  function getLandingUrl() {
    let saved = null;
    try {
      saved = window.sessionStorage.getItem("landing_url");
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
    return Boolean(p.get("gclid") || p.get("utm_source") || p.get("campaign_id"));
  }

  let leadId = null;
  function newLeadId() {
    return "ap_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  }

  function attachFormHandler(form, successBanner) {
    if (!form) return;

    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    const emailInput = form.querySelector('input[name="email"]');
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitErrEl = form.querySelector(".form-submit-error");
    const defaultBtnText = submitBtn ? submitBtn.textContent.trim() : "Request a Call Back";

    if (phoneInput) {
      phoneInput.addEventListener("input", () => {
        phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
      });
    }

    function setError(input, msg) {
      if (!input) return;
      const field = input.closest(".form-field");
      const errEl = field ? field.querySelector(".field-error") : null;
      if (errEl) errEl.textContent = msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    }

    function setSubmitError(msg) {
      if (!submitErrEl) return;
      submitErrEl.textContent = msg || "";
      submitErrEl.hidden = !msg;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setSubmitError("");
      let valid = true;

      const nameVal = nameInput ? nameInput.value.trim() : "";
      const phoneVal = phoneInput ? phoneInput.value.replace(/\D/g, "") : "";
      const emailVal = emailInput ? emailInput.value.trim() : "";

      if (nameVal.length < 2) {
        setError(nameInput, "Please enter your full name.");
        valid = false;
      } else {
        setError(nameInput, "");
      }

      if (!/^[6-9]\d{9}$/.test(phoneVal)) {
        setError(phoneInput, "Please enter a valid 10-digit Indian mobile number.");
        valid = false;
      } else {
        setError(phoneInput, "");
      }

      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setError(emailInput, "Please enter a valid email address.");
        valid = false;
      } else {
        setError(emailInput, "");
      }

      if (!valid) return;

      const bhkRadio = form.querySelector('input[type="radio"]:checked');
      const bhkVal = bhkRadio ? bhkRadio.value : "3 BHK / 4 BHK";
      const adP = getAdParams();

      const payload = {
        name: nameVal,
        phone: phoneVal,
        email: emailVal || "",
        configuration: bhkVal || "",
        page_url: getLandingUrl(),
        form_id: CRM_FORM_ID,
        form_name: CRM_FORM_NAME
      };

      if (isFromAd()) {
        if (!leadId) leadId = newLeadId();
        payload.lead_id = leadId;
        if (adP.get("campaign_id")) payload.campaign_id = adP.get("campaign_id");
        if (adP.get("adgroup_id")) payload.adgroup_id = adP.get("adgroup_id");
        if (adP.get("creative_id")) payload.creative_id = adP.get("creative_id");
        if (adP.get("gclid")) payload.gclid = adP.get("gclid");
      }
      if (CRM_GOOGLE_KEY) payload.google_key = CRM_GOOGLE_KEY;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
      }

      try {
        const res = await fetch(CRM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const out = await res.json();
        if (res.ok && out.status === "success") {
          hasSubmitted = true;
          leadId = null;
          clearReopenTimer();
          unlockAllPlans();

          try {
            window.sessionStorage.setItem("anp_ty_name", nameVal);
            window.sessionStorage.setItem("anp_ty_phone", `+91 ${phoneVal}`);
            window.sessionStorage.setItem("anp_ty_bhk", bhkVal);
            window.sessionStorage.setItem("anp_plans_unlocked", "1");
          } catch (_) {}

          if (successBanner) {
            const phoneSpan = successBanner.querySelector(".js-submitted-phone");
            if (phoneSpan) phoneSpan.textContent = `+91 ${phoneVal}`;
            successBanner.hidden = false;
          }

          form.reset();
          window.location.href = "./thank-you.html";
        } else {
          setSubmitError((out && (out.message || out.error)) || "Could not submit. Please try again.");
        }
      } catch (_) {
        setSubmitError("Network error. Please try again.");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }

  try {
    if (window.sessionStorage.getItem("anp_plans_unlocked") === "1") {
      hasSubmitted = true;
      clearReopenTimer();
      unlockAllPlans();
    }
  } catch (_) {}

  attachFormHandler(modalForm, document.getElementById("modal-success-banner"));
  attachFormHandler(inlineForm, document.getElementById("inline-success-banner"));
})();
