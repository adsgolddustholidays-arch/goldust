/**
 * GoldDust Kashmir – Landing Page Interactivity
 */
(function () {
  'use strict';

  const FORMSUBMIT_AJAX = 'https://formsubmit.co/ajax/Ads.golddustholidays@gmail.com';
  const WEB3FORMS_ACCESS_KEY = ''; // Optional: paste Web3Forms key for Ads.golddustholidays@gmail.com

  // 1. Sticky header shadow
  const header = document.getElementById('site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  // 1b. Navigation menu (mobile toggle + packages dropdown)
  const navToggle = document.getElementById('nav-toggle');
  const mainNav = document.getElementById('main-nav');
  const navDropdown = document.querySelector('.nav-dropdown');
  const navDropdownBtn = document.querySelector('.nav-dropdown-btn');

  const setDropdown = (open) => {
    if (!navDropdown || !navDropdownBtn) return;
    navDropdown.classList.toggle('is-open', open);
    navDropdownBtn.setAttribute('aria-expanded', String(open));
  };

  const setNav = (open) => {
    if (!navToggle || !mainNav) return;
    mainNav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open) setDropdown(false);
  };

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => setNav(!mainNav.classList.contains('is-open')));

    // Close the menu after choosing a link
    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        setNav(false);
        // Desktop: hide the hover menu right away; it can reopen once the mouse leaves and comes back
        if (navDropdown) {
          navDropdown.classList.add('is-suppressed');
          if (document.activeElement) document.activeElement.blur();
        }
      });
    });

    if (navDropdown) {
      navDropdown.addEventListener('mouseleave', () => navDropdown.classList.remove('is-suppressed'));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setNav(false);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#site-header')) setNav(false);
    });
  }

  if (navDropdownBtn) {
    navDropdownBtn.addEventListener('click', () => {
      navDropdown.classList.remove('is-suppressed');
      setDropdown(!navDropdown.classList.contains('is-open'));
    });
  }

  // 2. Defer Google Maps iframe until user scrolls near the office section
  const lazyIframes = document.querySelectorAll('iframe[data-src]');
  if (lazyIframes.length) {
    if ('IntersectionObserver' in window) {
      const mapObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.src = el.dataset.src;
            el.removeAttribute('data-src');
            obs.unobserve(el);
          });
        },
        { rootMargin: '400px 0px' }
      );
      lazyIframes.forEach((el) => mapObserver.observe(el));
    } else {
      lazyIframes.forEach((el) => {
        el.src = el.dataset.src;
        el.removeAttribute('data-src');
      });
    }
  }

  // 3. Dynamic _next URL for thank-you.html + FormSubmit + WhatsApp + Thank You redirect
  const thankYouBase = new URL('thank-you.html', window.location.href).href;
  document.querySelectorAll('input[name="_next"]').forEach((input) => {
    input.value = thankYouBase;
  });

  function normalizeTenDigits(raw) {
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
    return digits;
  }

  function wireForm(formEl, errorEl, thankYouEl) {
    if (!formEl) return;
    const phoneInput = formEl.querySelector('input[name="phone"]');
    const submitBtn = formEl.querySelector('button[type="submit"]');

    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        phoneInput.value = normalizeTenDigits(phoneInput.value).slice(0, 10);
        if (errorEl) errorEl.textContent = '';
      });
    }

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errorEl) errorEl.textContent = '';

      const nameVal = (formEl.querySelector('input[name="name"]')?.value || '').trim();
      const phoneVal = normalizeTenDigits(phoneInput ? phoneInput.value : '');
      const monthVal = formEl.querySelector('select[name="travel_month"]')?.value || '';
      const travellersVal = formEl.querySelector('select[name="travellers"]')?.value || '';
      const pkgVal = formEl.querySelector('input[name="package"]')?.value || 'Kashmir Tour Package';

      if (!nameVal) {
        if (errorEl) errorEl.textContent = 'Please enter your full name.';
        return;
      }
      if (!/^\d{10}$/.test(phoneVal)) {
        if (errorEl) errorEl.textContent = 'Please enter a valid 10-digit phone / WhatsApp number.';
        phoneInput?.focus();
        return;
      }
      if (!monthVal) {
        if (errorEl) errorEl.textContent = 'Please select your travel month.';
        return;
      }

      if (phoneInput) phoneInput.value = phoneVal;

      const originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      const tyUrl = new URL('thank-you.html', window.location.href);
      tyUrl.searchParams.set('name', nameVal);
      tyUrl.searchParams.set('phone', phoneVal);
      tyUrl.searchParams.set('month', monthVal);
      if (travellersVal) tyUrl.searchParams.set('travellers', travellersVal);
      if (pkgVal) tyUrl.searchParams.set('package', pkgVal);

      const payload = {
        name: nameVal,
        phone: '+91 ' + phoneVal,
        travel_month: monthVal,
        travellers: travellersVal || 'Not specified',
        package: pkgVal,
        _subject: formEl.querySelector('input[name="_subject"]')?.value || 'New Kashmir Lead – GoldDust Kashmir',
        _template: formEl.querySelector('input[name="_template"]')?.value || 'table',
        _captcha: 'false'
      };

      // Standard FormSubmit POST: the browser sends the form to FormSubmit, which emails the lead
      // and then redirects to the thank-you page (_next). No AJAX timeout, so no false error message.
      if (!WEB3FORMS_ACCESS_KEY && window.location.protocol !== 'file:') {
        const nextInput = formEl.querySelector('input[name="_next"]');
        if (nextInput) nextInput.value = tyUrl.href;
        popupHandled = true;
        HTMLFormElement.prototype.submit.call(formEl);
        // Re-enable the button if the user comes back with the browser Back button
        window.addEventListener('pageshow', () => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
          }
        }, { once: true });
        return;
      }

      try {
        if (window.location.protocol !== 'file:') {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 30000);
          try {
            const endpoint = WEB3FORMS_ACCESS_KEY
              ? 'https://api.web3forms.com/submit'
              : FORMSUBMIT_AJAX;
            const requestBody = WEB3FORMS_ACCESS_KEY
              ? {
                  access_key: WEB3FORMS_ACCESS_KEY,
                  subject: payload._subject,
                  from_name: 'GoldDust Kashmir Website',
                  name: nameVal,
                  phone: '+91 ' + phoneVal,
                  travel_month: monthVal,
                  travellers: travellersVal || 'Not specified',
                  package: pkgVal
                }
              : payload;

            const res = await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
              },
              body: JSON.stringify(requestBody),
              signal: controller.signal
            });
            const result = await res.json().catch(() => null);
            if (!res.ok || (result && (result.success === false || result.success === 'false'))) {
              throw new Error((result && result.message) || 'Email server error (' + res.status + ')');
            }
          } finally {
            clearTimeout(timer);
          }
        }
        popupHandled = true;
        if (thankYouEl) thankYouEl.classList.add('is-visible');
        window.location.href = tyUrl.href;
      } catch (_err) {
        if (errorEl) {
          errorEl.textContent = 'Email service is temporarily unavailable. Please try again or call +91 84939 07781.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      }
    });
  }

  wireForm(
    document.getElementById('lead-form'),
    document.getElementById('lead-error'),
    document.getElementById('thank-you')
  );
  wireForm(
    document.getElementById('quote-popup-form'),
    document.getElementById('popup-error'),
    document.getElementById('popup-thank-you')
  );

  // 4. Modals (#quoteModal, #itineraryModal, #legalModal)
  const quoteModal = document.getElementById('quoteModal');
  const quotePackageDisplay = document.getElementById('quoteModalPackage');
  const quotePackageInput = document.getElementById('quotePackageInput');
  const popupThankYou = document.getElementById('popup-thank-you');
  const itineraryModal = document.getElementById('itineraryModal');
  const itineraryTitle = document.getElementById('itineraryTitle');
  const itineraryBrief = document.getElementById('itineraryBrief');
  const itineraryDays = document.getElementById('itineraryDays');
  const itineraryQuoteBtn = document.getElementById('itineraryQuoteBtn');
  const legalModal = document.getElementById('legalModal');
  const legalTitle = document.getElementById('legalTitle');
  const legalBody = document.getElementById('legalBody');

  let lastFocus = null;
  let popupHandled = false;

  function openModal(modal) {
    if (!modal) return;
    popupHandled = true;
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal-backdrop.is-open')) {
      document.body.style.overflow = '';
    }
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function openQuoteModal(pkgName) {
    const label = pkgName && pkgName.trim() ? pkgName.trim() : 'Kashmir Tour Package';
    if (quotePackageDisplay) quotePackageDisplay.textContent = `Package: ${label}`;
    if (quotePackageInput) quotePackageInput.value = label;
    if (popupThankYou) popupThankYou.classList.remove('is-visible');
    openModal(quoteModal);
    const firstInput = quoteModal?.querySelector('input[name="name"]');
    if (firstInput) setTimeout(() => firstInput.focus(), 50);
  }

  document.querySelectorAll('[data-open-quote]').forEach((btn) => {
    btn.addEventListener('click', () => openQuoteModal(btn.getAttribute('data-package')));
  });

  // On mobile where inline hero form is hidden, "Enquire Now" opens the popup modal
  document.querySelectorAll('a[href="#lead-form"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const card = document.querySelector('.quote-form-card');
      if (card && window.getComputedStyle(card).display === 'none') {
        e.preventDefault();
        openQuoteModal('Kashmir Group Tour Package');
      }
    });
  });

  // Brief Itinerary data for all 9 packages
  const itineraries = {
    'Kashmir Winter Tour Package': {
      brief: 'A 5-night, 6-day Kashmir winter holiday in the standard category. Ask for hotel options and a tailored quote.',
      days: [
        'Arrive in Srinagar, transfer to your stay and enjoy a relaxed evening.',
        'Explore Srinagar Mughal Gardens & Dal Lake sightseeing adapted to winter weather.',
        'Travel to Gulmarg for snowy mountain vistas and gondola/snow activities.',
        'Drive to Pahalgam via scenic saffron fields and riverside pine valleys.',
        'Return to Srinagar for a traditional houseboat or hotel stay and local markets.',
        'Check out and transfer to Srinagar Airport with unforgettable winter memories.'
      ]
    },
    'Srinagar Gulmarg Pahalgam Package': {
      brief: 'A 5-night, 6-day deluxe winter getaway covering Srinagar, Gulmarg snow slopes and Pahalgam.',
      days: [
        'Arrival in Srinagar, meet our representative and check into your deluxe hotel.',
        'Srinagar local tour including Mughal Gardens, Shankaracharya view and Dal Lake.',
        'Proceed to Gulmarg for snow meadows, pine trails and optional Gondola ride.',
        'Scenic drive to Pahalgam with leisure time by the Lidder River.',
        'Return to Srinagar for shopping and an evening shikara ride on Dal Lake.',
        'Airport drop in Srinagar after breakfast.'
      ]
    },
    'Kashmir Luxury Tour Package': {
      brief: 'A 5-night, 6-day premium winter retreat designed for comfort, warm hospitality and snowy views.',
      days: [
        'Warm welcome at Srinagar Airport and transfer to your premium accommodation.',
        'Romantic Dal Lake shikara cruise and Srinagar heritage sightseeing.',
        'Transfer to Gulmarg amidst snow-covered pines and alpine slopes.',
        'Drive to Pahalgam valley for peaceful riverside walks and winter charm.',
        'Return to Srinagar for a memorable evening stay.',
        'Departure transfer to Srinagar Airport.'
      ]
    },
    'Kashmir Couple Tour Package': {
      brief: 'A 4-night, 5-day Tulip Collection getaway covering Srinagar, Gulmarg and Pahalgam.',
      days: [
        'Arrive in Srinagar, check in and enjoy a sunset shikara ride on Dal Lake.',
        'Day excursion to Gulmarg meadows and optional Gondola cable car.',
        'Transfer to Pahalgam through scenic apple orchards and valley roads.',
        'Return to Srinagar for Tulip Garden / Mughal Gardens and local crafts.',
        'Drop at Srinagar Airport for your onward journey.'
      ]
    },
    'Kashmir Group Tour Package': {
      brief: 'Our best-selling 5-night, 6-day Tulip Collection itinerary crafted for friends, families and groups.',
      days: [
        'Group arrival in Srinagar, hotel check-in and evening Dal Lake leisure.',
        'Srinagar sightseeing including Nishat, Shalimar & Tulip Garden.',
        'Full-day transfer to Gulmarg with group snow & meadow activities.',
        'Travel to Pahalgam for Betaab Valley, Aru Valley or riverside exploration.',
        'Return to Srinagar for group dinner and houseboat/hotel night.',
        'Group transfer to Srinagar Airport.'
      ]
    },
    'Kashmir Family Tour Package': {
      brief: 'A 4-night, 5-day Tulip Collection family holiday covering Srinagar, Sonmarg, Pahalgam and Gulmarg.',
      days: [
        'Arrive in Srinagar, comfortable family transfer and evening shikara ride.',
        'Excursion to Sonmarg – Meadow of Gold – and return or overnight stay.',
        'Proceed to Pahalgam for scenic family viewpoints along the Lidder River.',
        'Visit Gulmarg alpine meadows and return to Srinagar.',
        'Departure transfer to Srinagar Airport.'
      ]
    },
    'Kashmir Honeymoon Package': {
      brief: 'A 6-night, 7-day Summer Sale romantic escape with extra time in Srinagar, Gulmarg and Pahalgam.',
      days: [
        'Arrival in Srinagar, check-in and evening shikara experience on Dal Lake.',
        'Srinagar Mughal Gardens & peaceful lakeside strolls.',
        'Drive to Gulmarg for cool pine air and mountain panoramas.',
        'Transfer to Pahalgam for scenic valleys and quiet riverside moments.',
        'Return to Srinagar for boutique shopping and relaxed evening.',
        'Leisure day in Srinagar with optional Sonmarg day excursion.',
        'Check out and airport drop in Srinagar.'
      ]
    },
    'Kashmir 6 Nights 7 Days Package': {
      brief: 'A 6-night, 7-day Summer Sale itinerary blending Srinagar & Pahalgam with Yusmarg and Doodhpathri.',
      days: [
        'Arrive in Srinagar and settle into your lakeside stay.',
        'Drive to peaceful Yusmarg pine forests and Nilnag trail.',
        'Continue to Doodhpathri – the Valley of Milk – with alpine streams.',
        'Travel to Pahalgam for lush meadows and valley views.',
        'Explore Pahalgam sightseeing spots at a relaxed pace.',
        'Return to Srinagar for local cuisine and evening shikara ride.',
        'Airport drop in Srinagar.'
      ]
    },
    'Kashmir & Ladakh Tour Package': {
      brief: 'An epic 8-night, 9-day overland journey from Srinagar across Kargil, Leh, Nubra Valley and Pangong Lake.',
      days: [
        'Arrive in Srinagar, check in and prepare for the Kashmir–Ladakh overland route.',
        'Srinagar sightseeing and Dal Lake shikara tour.',
        'Drive via Sonmarg & Zoji La pass to Kargil.',
        'Proceed to Leh visiting Lamayuru, Magnetic Hill and Sangam.',
        'Leh local monasteries, Shanti Stupa & market acclimatisation.',
        'Cross Khardung La to Nubra Valley & Hunder sand dunes.',
        'Drive along Shyok Valley to crystal-blue Pangong Lake.',
        'Return via Chang La pass to Leh for final evening.',
        'Departure from Leh / onward transfer.'
      ]
    }
  };

  document.querySelectorAll('[data-open-itinerary]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pkg = btn.getAttribute('data-package');
      const info = itineraries[pkg];
      if (!info || !itineraryModal) return;
      if (itineraryTitle) itineraryTitle.textContent = pkg;
      if (itineraryBrief) itineraryBrief.textContent = info.brief;
      if (itineraryDays) {
        itineraryDays.innerHTML = info.days
          .map((txt, idx) => `<div class="day-line"><strong>DAY ${idx + 1}</strong><p>${txt}</p></div>`)
          .join('');
      }
      if (itineraryQuoteBtn) {
        itineraryQuoteBtn.setAttribute('data-package', pkg);
      }
      openModal(itineraryModal);
    });
  });

  if (itineraryQuoteBtn) {
    itineraryQuoteBtn.addEventListener('click', () => {
      const pkg = itineraryQuoteBtn.getAttribute('data-package') || 'Kashmir Tour Package';
      closeModal(itineraryModal);
      openQuoteModal(pkg);
    });
  }

  const legalDocs = {
    privacy: {
      title: 'Privacy Policy – GoldDust Kashmir',
      body: '<p>GoldDust Kashmir respects your privacy. Details entered in our enquiry forms are used solely to prepare your customised Kashmir itinerary and respond via phone, WhatsApp, or email.</p><p>We never sell or share your personal details with third parties. Contact us at <a href="mailto:Ads.golddustholidays@gmail.com">Ads.golddustholidays@gmail.com</a>, <a href="mailto:golddustholidays@gmail.com">golddustholidays@gmail.com</a>, or <a href="tel:+918493907781">+91 84939 07781</a>.</p>'
    },
    terms: {
      title: 'Terms & Conditions – GoldDust Kashmir',
      body: '<p>All package rates shown are starting per-person land-only estimates and vary by travel season, hotel category, group size, and availability. Final pricing is confirmed in writing before booking.</p><p>Office: Munawar Abad, Srinagar, Jammu and Kashmir 190001, India.</p>'
    }
  };

  document.querySelectorAll('[data-legal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = legalDocs[btn.getAttribute('data-legal')];
      if (!doc || !legalModal) return;
      if (legalTitle) legalTitle.textContent = doc.title;
      if (legalBody) legalBody.innerHTML = doc.body;
      openModal(legalModal);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
    backdrop.querySelector('.modal-close')?.addEventListener('click', () => closeModal(backdrop));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.is-open').forEach(closeModal);
    }
  });

  // 5. Horizontal Carousels (Reviews & Places)
  function wireCarousel(trackId, prevId, nextId) {
    const track = document.getElementById(trackId);
    const prev = document.getElementById(prevId);
    const next = document.getElementById(nextId);
    if (!track || !prev || !next) return;
    const step = () => {
      const first = track.firstElementChild;
      return first ? first.getBoundingClientRect().width + 16 : 320;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  }

  wireCarousel('reviewsTrack', 'reviewsPrev', 'reviewsNext');

  // 6. Auto-open Quote Popup after 10 seconds
  setTimeout(() => {
    if (popupHandled) return;
    if (document.querySelector('.modal-backdrop.is-open')) return;
    const heroForm = document.getElementById('lead-form');
    if (heroForm && heroForm.contains(document.activeElement)) return;
    openQuoteModal('Kashmir Tour Package');
  }, 10000);
})();
