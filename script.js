// ===== BabyBlome interactions =====

document.addEventListener('DOMContentLoaded', () => {

  /* ---- ambient gold sparkles ---- */
  const field = document.getElementById('sparkleField');
  const SPARKLE_COUNT = window.innerWidth < 700 ? 12 : 24;
  for (let i = 0; i < SPARKLE_COUNT; i++) {
    const s = document.createElement('span');
    s.className = 'sparkle';
    s.style.left = Math.random() * 100 + 'vw';
    s.style.bottom = '-10px';
    s.style.animationDuration = (8 + Math.random() * 10) + 's';
    s.style.animationDelay = (Math.random() * 12) + 's';
    s.style.opacity = 0.4 + Math.random() * 0.6;
    field.appendChild(s);
  }

  /* ---- sticky header shadow ---- */
  const header = document.getElementById('siteHeader');
  const backToTop = document.getElementById('backToTop');
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY > 40;
    header.classList.toggle('scrolled', scrolled);
    backToTop.classList.toggle('visible', window.scrollY > 500);
  });

  /* ---- mobile nav toggle ---- */
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  menuToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', open);
  });

  /* ---- floating cocktail panel ---- */
  const cocktailToggle = document.getElementById('cocktailToggle');
  const cocktailPanel = document.getElementById('cocktailPanel');
  const cocktailClose = document.getElementById('cocktailClose');

  if (cocktailToggle && cocktailPanel) {
    const togglePanel = () => {
      const isOpen = cocktailPanel.classList.toggle('open');
      cocktailToggle.setAttribute('aria-expanded', String(isOpen));
    };

    cocktailToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      togglePanel();
    });
    cocktailClose?.addEventListener('click', (event) => {
      event.stopPropagation();
      cocktailPanel.classList.remove('open');
      cocktailToggle.setAttribute('aria-expanded', 'false');
    });

    cocktailPanel.querySelectorAll('.quick-link').forEach((button) => {
      button.addEventListener('click', () => {
        const targetId = button.getAttribute('data-target');
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        cocktailPanel.classList.remove('open');
        cocktailToggle.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (event) => {
      if (!cocktailPanel.contains(event.target) && !cocktailToggle.contains(event.target)) {
        cocktailPanel.classList.remove('open');
        cocktailToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }
  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---- scroll reveal for card grids ---- */
  const revealTargets = document.querySelectorAll('[data-reveal]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealTargets.forEach(t => io.observe(t));

  /* ---- back to top ---- */
  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---- browser cart ---- */
  const CART_STORAGE_KEY = 'babyblomeCart';

  const cartCountEl = document.getElementById('cartCount');
  const cartTotalEl = document.getElementById('cartTotal');

  function formatINR(amount) {
    const n = Number(amount) || 0;
    return `₹${n.toFixed(2).replace(/\.00$/, '')}`;
  }

  const VALID_COUPONS = {
    BABYBLOME10: { rate: 0.10, minTotal: 0, message: '10% off on any order.' },
    BLOSSOM20: { rate: 0.20, minTotal: 999, message: '20% off on orders above ₹999.' }
  };

  function getCart() {
    const json = localStorage.getItem(CART_STORAGE_KEY);
    if (!json) return { items: [], coupon: null };
    try {
      const cart = JSON.parse(json);
      if (!Array.isArray(cart.items)) return { items: [], coupon: null };
      return { items: cart.items, coupon: cart.coupon || null };
    } catch {
      return { items: [], coupon: null };
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }

  function computeTotals(cart) {
    const count = cart.items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.items.reduce((sum, item) => sum + item.qty * item.price, 0);
    let discount = 0;
    let discountLabel = '';

    if (cart.coupon) {
      const coupon = VALID_COUPONS[cart.coupon];
      if (coupon && subtotal >= coupon.minTotal) {
        discount = Math.round(subtotal * coupon.rate * 100) / 100;
        discountLabel = `${Math.round(coupon.rate * 100)}% coupon applied`;
      }
    }

    return {
      count,
      subtotal,
      discount,
      total: Math.max(subtotal - discount, 0),
      discountLabel
    };
  }

  function renderCartBadge(cart) {
    if (!cartCountEl || !cartTotalEl) return;
    const totals = computeTotals(cart);
    cartCountEl.textContent = totals.count;
    cartTotalEl.textContent = formatINR(totals.total);
  }

  async function addToCart({ name, price, qty = 1 }) {
    const cart = getCart();
    const priceValue = Number(price) || 0;
    const quantity = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1;
    const cleanName = name.trim();

    const existing = cart.items.find((item) => item.name === cleanName);
    if (existing) {
      existing.qty += quantity;
    } else {
      cart.items.push({ name: cleanName, price: priceValue, qty: quantity });
    }

    saveCart(cart);
    renderCartBadge(cart);
    refreshCartUI();
    return { ...cart, ...computeTotals(cart) };
  }

  // Initial badge
  renderCartBadge(getCart());

  function setupMenuSearch(sectionId, inputId, messageId) {
    const section = document.getElementById(sectionId);
    const input = document.getElementById(inputId);
    const message = document.getElementById(messageId);
    if (!section || !input || !message) return;

    const cards = Array.from(section.querySelectorAll('.food-card'));
    input.addEventListener('input', () => {
      const query = input.value.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach(card => {
        const title = card.querySelector('h4')?.textContent?.trim().toLowerCase() || '';
        const description = card.querySelector('p')?.textContent?.trim().toLowerCase() || '';
        const price = card.querySelector('.price')?.textContent?.trim().toLowerCase() || '';
        const matches = !query || title.includes(query) || description.includes(query) || price.includes(query);

        card.style.display = matches ? '' : 'none';
        if (matches) visibleCount += 1;
      });

      if (!query) {
        message.textContent = '';
      } else if (visibleCount === 0) {
        message.textContent = 'No matching items available.';
      } else {
        message.textContent = `${visibleCount} item${visibleCount === 1 ? '' : 's'} found.`;
      }
    });
  }

  setupMenuSearch('veg-menu', 'vegSearch', 'vegSearchMessage');
  setupMenuSearch('nonveg-menu', 'nonvegSearch', 'nonvegSearchMessage');
  setupMenuSearch('desserts', 'dessertSearch', 'dessertSearchMessage');

  const barSearchInput = document.getElementById('barSearch');
  const barSearchMessage = document.getElementById('barSearchMessage');
  const barCards = Array.from(document.querySelectorAll('.bar-card'));

  if (barSearchInput && barSearchMessage) {
    barSearchInput.addEventListener('input', () => {
      const query = barSearchInput.value.trim().toLowerCase();
      let visibleCount = 0;

      barCards.forEach(card => {
        const title = card.querySelector('h4')?.textContent?.trim().toLowerCase() || '';
        const type = card.querySelector('.bar-type')?.textContent?.trim().toLowerCase() || '';
        const description = card.querySelector('p')?.textContent?.trim().toLowerCase() || '';
        const matches = !query || title.includes(query) || type.includes(query) || description.includes(query);

        card.style.display = matches ? '' : 'none';
        if (matches) visibleCount += 1;
      });

      if (!query) {
        barSearchMessage.textContent = '';
      } else if (visibleCount === 0) {
        barSearchMessage.textContent = 'No matching bottles found.';
      } else {
        barSearchMessage.textContent = `${visibleCount} bottle${visibleCount === 1 ? '' : 's'} found.`;
      }
    });
  }

  function renderRatingStars(score) {
    const full = Math.floor(score);
    const half = score - full >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
  }

  function applyFoodRatings() {
    const ratingMap = {
      'Paneer Tikka': 4.8,
      'Veg Spring Roll': 4.5,
      'Crispy Corn': 4.4,
      'Paneer Butter Masala': 4.9,
      'Veg Biryani': 4.7,
      'Kadai Paneer': 4.6,
      'BabyBlome Veg Thali': 4.9,
      'Royal Paneer Platter': 4.8,
      'Chicken Tikka': 4.8,
      'Chicken Lollipop': 4.6,
      'Fish Fingers': 4.5,
      'Butter Chicken': 4.9,
      'Chicken Biryani': 4.7,
      'Mutton Rogan Josh': 4.8,
      'BabyBlome BBQ Platter': 4.9,
      'Seafood Feast': 4.7,
      'Chocolate Lava Cake': 4.8,
      'Gulab Jamun': 4.5,
      'Cheesecake': 4.6,
      'Ice Cream Sundae': 4.4
    };

    document.querySelectorAll('.food-card').forEach(card => {
      const title = card.querySelector('h4')?.textContent?.trim();
      if (!title) return;
      const score = ratingMap[title] ?? 4.5;
      const ratingElement = document.createElement('div');
      ratingElement.className = 'food-rating';
      ratingElement.innerHTML = `
        <span class="stars">${renderRatingStars(score)}</span>
        <span class="rating-value">${score.toFixed(1)}</span>
      `;
      const foodBody = card.querySelector('.food-body');
      if (foodBody) {
        foodBody.insertBefore(ratingElement, foodBody.querySelector('p'));
      }
    });
  }

  applyFoodRatings();

  // Order Now buttons
  document.querySelectorAll('.btn-order').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        const card = btn.closest('.food-card') || btn.closest('.bar-card');
        const dishName = card?.querySelector('h4')?.textContent?.trim();
        const priceEl = card?.querySelector('.price') || card?.querySelector('.bar-price');
        const priceText = priceEl?.textContent?.replace(/[₹,\s]/g, '') || '0';

        if (!dishName) throw new Error('Item name not found');

        const prev = btn.textContent;
        btn.textContent = 'Adding... ✦';
        btn.disabled = true;

        await addToCart({
          name: dishName,
          price: priceText,
          qty: 1
        });

        if (cartWidget) {
          cartWidget.classList.add('open');
        }

        btn.textContent = 'Added ✦';
        btn.style.background = 'var(--gold)';
        btn.style.borderColor = 'var(--gold)';

        setTimeout(() => {
          btn.textContent = prev;
          btn.disabled = false;
          btn.style.background = '';
          btn.style.borderColor = '';
        }, 1400);
      } catch (err) {
        console.error(err);
        btn.textContent = 'Try Again';
        setTimeout(() => (btn.textContent = 'Order Now'), 1200);
      }
    });
  });


  // Cart widget (open/close + render items)
  const cartWidget = document.getElementById('cartWidget');
  const cartBtn = document.getElementById('cartBtn');
  const cartPop = document.getElementById('cartPop');
  const cartItemsEl = document.getElementById('cartItems');
  const cartPopSummaryEl = document.getElementById('cartPopSummary');
  const cartClearBtn = document.getElementById('cartClearBtn');

  function renderCartDetails(cartData) {
    if (!cartItemsEl) return;
    const items = Array.isArray(cartData.items) ? cartData.items : [];
    const couponMessageEl = document.getElementById('couponMessage');

    const totals = computeTotals(cartData);
    cartPopSummaryEl.textContent = `${totals.count} items · ${formatINR(totals.total)}`;

    if (couponMessageEl) {
      if (cartData.coupon && totals.discount > 0) {
        couponMessageEl.innerHTML = `Coupon <strong>${cartData.coupon}</strong> saved: ${formatINR(totals.discount)} off.`;
      } else if (cartData.coupon) {
        couponMessageEl.textContent = `Coupon ${cartData.coupon} is not valid for this order yet.`;
      } else {
        couponMessageEl.innerHTML = `Try code <strong>BABYBLOME10</strong> for 10% off.`;
      }
    }

    if (items.length === 0) {
      cartItemsEl.innerHTML = `<div style="color: var(--ink-soft); padding: 10px;">Cart is empty.</div>`;
      return;
    }

    cartItemsEl.innerHTML = items
      .map((it) => {
        const subtotal = (it.qty * it.price);
        return `
          <div class="cart-item">
            <div>
              <div class="cart-item-name">${escapeHtml(it.name)}</div>
              <div class="cart-item-meta">${formatINR(it.price)} each</div>
            </div>
            <div style="text-align:right;">
              <div class="cart-item-qty">x${it.qty}</div>
              <div class="cart-item-meta">${formatINR(subtotal)}</div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function refreshCartUI() {
    const cart = getCart();
    const totals = computeTotals(cart);
    renderCartBadge(cart);
    renderCartDetails({ ...cart, ...totals });
  }
  function setCouponMessage(message, isError = false) {
    const couponMessageEl = document.getElementById('couponMessage');
    if (!couponMessageEl) return;
    couponMessageEl.textContent = message;
    couponMessageEl.style.color = isError ? '#B83D5B' : 'var(--ink-soft)';
  }
  if (cartBtn && cartWidget) {
    cartBtn.addEventListener('click', () => {
      cartWidget.classList.toggle('open');
    });
  }

  if (cartClearBtn) {
    cartClearBtn.addEventListener('click', () => {
      localStorage.removeItem(CART_STORAGE_KEY);
      refreshCartUI();
      setCouponMessage('Cart cleared. Try code BABYBLOME10 for 10% off.');
    });
  }

  const applyCouponBtn = document.getElementById('applyCouponBtn');
  const couponCodeInput = document.getElementById('couponCode');

  if (applyCouponBtn && couponCodeInput) {
    applyCouponBtn.addEventListener('click', () => {
      const code = couponCodeInput.value.trim().toUpperCase();
      const cart = getCart();

      if (!code) {
        setCouponMessage('Enter a coupon code to apply.', true);
        return;
      }

      if (!VALID_COUPONS[code]) {
        setCouponMessage('That coupon code is not valid.', true);
        return;
      }

      cart.coupon = code;
      saveCart(cart);
      refreshCartUI();
      setCouponMessage(`Coupon ${code} applied!`, false);
    });
  }

  // Close pop on outside click (desktop)
  if (cartWidget) {
    document.addEventListener('click', (e) => {
      if (!cartWidget.classList.contains('open')) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (cartWidget.contains(target)) return;
      cartWidget.classList.remove('open');
    });
  }

  // Initial render cart contents
  refreshCartUI();

  /* ---- booking form ---- */
  const bookForm = document.getElementById('book');
  const formNote = document.getElementById('formNote');
  bookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!bookForm.checkValidity()) {
      formNote.textContent = 'Please fill in all required fields.';
      return;
    }
    const name = bookForm.querySelector('[name="name"]').value;
    formNote.textContent = `Thank you, ${name}! Your table request has been received. ✦`;
    bookForm.reset();
  });

  /* ---- newsletter form ---- */
  const newsForm = document.getElementById('newsForm');
  newsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = newsForm.querySelector('input');
    input.value = '';
    input.placeholder = 'Subscribed! ✦';
    setTimeout(() => (input.placeholder = 'Your email'), 2500);
  });

});
