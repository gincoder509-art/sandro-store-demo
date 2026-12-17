'use strict';

(function () {
  const Core = window.SandroCore;
  const DATA_URL = 'data/catalogue.demo.json';
  const CART_KEY = 'sandro-panye-v1';

  const PHOTO_DIMS = {
    'media/tenis-verts.webp': [920, 521],
    'media/tenis-orange-avant.webp': [920, 466],
    'media/tenis-orange-arriere.webp': [920, 481],
    'media/tenis-rouges.webp': [832, 578],
    'media/chemise-fleurs-vertes.webp': [809, 950],
    'media/chemise-tropicale-rose.webp': [787, 950],
    'media/bob-carreaux-bleu.webp': [712, 950],
  };

  const CAT_LABELS = { tenis: 'Tenis', chemiz: 'Chemiz', akseswa: 'Akseswa' };
  const DISPLAY_ORDER = ['d7148-42', 'ccc-3', 'bob-bleu', '34-7g1810', 'y26a0525-hy', '34-7g188'];

  const state = {
    articles: [],
    loaded: false,
    whatsapp: null,
    cart: [],
    filters: { query: '', categorie: 'tout', taille: 'tout', dispoSeulement: false },
    detail: { id: null, variant: null, qty: 1, photoIndex: 0, generatedMessage: null },
  };
  let cameFromGrid = false;
  let gridReturnId = null;
  let messageReturnTarget = null;

  const $ = (id) => document.getElementById(id);
  const els = {
    viewGrid: $('view-grid'),
    viewDetail: $('view-detail'),
    search: $('search-input'),
    catBtns: Array.from(document.querySelectorAll('.cat-btn')),
    sizeBtns: Array.from(document.querySelectorAll('.size-btn')),
    sizeFilter: $('size-filter'),
    sizeNote: $('size-note'),
    sizeToggle: $('size-toggle'),
    sizeMenu: $('size-menu'),
    dispo: $('dispo-toggle'),
    reset: $('reset-filters'),
    emptyReset: $('empty-reset'),
    resultCount: $('result-count'),
    grid: $('product-grid'),
    empty: $('empty-state'),
    loading: $('loading-state'),
    dataError: $('data-error'),
    reload: $('reload-data'),
    collection: $('koleksyon'),
    announcer: $('announcer'),
    detailBack: $('detail-back'),
    detailCat: $('detail-cat'),
    detailTitle: $('detail-title'),
    detailRef: $('detail-ref'),
    detailPrice: $('detail-price'),
    detailMain: $('detail-gallery-main'),
    detailGalleryWrap: document.querySelector('.gallery-main-wrap'),
    detailFallback: document.querySelector('.gallery-main-wrap .media-fallback'),
    detailZoom: $('detail-zoom'),
    detailThumbs: $('detail-gallery-thumbs'),
    variantHeading: $('variant-heading'),
    detailVariants: $('detail-variants'),
    detailAvailability: $('detail-availability'),
    qtyMinus: $('detail-qty-minus'),
    qtyPlus: $('detail-qty-plus'),
    qtyValue: $('detail-qty-value'),
    qtyLimit: $('detail-qty-limit'),
    detailSubtotal: $('detail-subtotal'),
    prepare: $('detail-prepare'),
    detailAddCart: $('detail-add-cart'),
    addCartStatus: $('add-cart-status'),
    cartOpen: $('cart-open'),
    cartCount: $('cart-count'),
    cartDialog: $('cart-dialog'),
    cartTitle: $('cart-title'),
    cartClose: $('cart-close'),
    cartEmpty: $('cart-empty'),
    cartList: $('cart-list'),
    cartTotal: $('cart-total'),
    cartLimit: $('cart-limit'),
    cartPrepare: $('cart-prepare'),
    messageDialog: $('message-dialog'),
    messageSummary: $('message-summary'),
    messageText: $('message-text'),
    copy: $('copy-message'),
    copyStatus: $('copy-status'),
    messageClose: $('message-close'),
    whatsappOpen: $('whatsapp-open'),
    whatsappFooter: $('whatsapp-footer'),
    zoomDialog: $('zoom-dialog'),
    zoomImage: $('zoom-image'),
    zoomCaption: $('zoom-caption'),
    zoomClose: $('zoom-close'),
  };

  function announce(text) {
    if (!els.announcer) return;
    els.announcer.textContent = '';
    window.setTimeout(() => { els.announcer.textContent = text; }, 30);
  }

  function articleById(id) {
    return state.articles.find((a) => a.id === id);
  }

  function altForPhoto(article, path) {
    if (path.indexOf('tenis-orange-avant') !== -1) return 'Tenis blan ak zoranj — vi devan';
    if (path.indexOf('tenis-orange-arriere') !== -1) return 'Tenis blan ak zoranj — vi dèyè';
    return article.nom + ' — foto demo';
  }

  /* ---------- image fallback ---------- */
  function bindImageFallback(img, mediaContainer, fallbackEl) {
    img.addEventListener('error', () => {
      img.hidden = true;
      if (fallbackEl) fallbackEl.hidden = false;
      if (mediaContainer) mediaContainer.classList.add('has-fallback');
    });
    img.addEventListener('load', () => {
      img.hidden = false;
      if (fallbackEl) fallbackEl.hidden = true;
      if (mediaContainer) mediaContainer.classList.remove('has-fallback');
    });
  }

  /* ---------- filters ---------- */
  function normalizeFilters() {
    const f = state.filters;
    const cats = ['tout', 'tenis', 'chemiz', 'akseswa'];
    if (!cats.includes(f.categorie)) f.categorie = 'tout';
    if (!(f.categorie === 'tout' || f.categorie === 'tenis')) f.taille = 'tout';
    const sizes = ['tout', '39', '40', '41', '42', '43', '44'];
    if (!sizes.includes(f.taille)) f.taille = 'tout';
    if (typeof f.query !== 'string') f.query = '';
    f.dispoSeulement = !!f.dispoSeulement;
  }

  function updateFilterUI() {
    const f = state.filters;
    if (els.search.value !== f.query) els.search.value = f.query;
    els.catBtns.forEach((btn) => {
      const active = btn.dataset.cat === f.categorie;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    els.sizeBtns.forEach((btn) => {
      const active = btn.dataset.size === f.taille;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const showSize = f.categorie === 'tout' || f.categorie === 'tenis';
    els.sizeFilter.hidden = !showSize;
    if (els.sizeNote) els.sizeNote.hidden = showSize;
    if (els.sizeToggle) {
      els.sizeToggle.textContent = f.taille === 'tout' ? 'Mezi ▾' : 'Mezi ' + f.taille + ' ▾';
    }
    if (!showSize) closeSizeMenu();
    els.dispo.setAttribute('aria-pressed', f.dispoSeulement ? 'true' : 'false');
    els.dispo.classList.toggle('is-active', f.dispoSeulement);
    const hasActiveFilter = f.query.trim() !== '' || f.categorie !== 'tout' ||
      (showSize && f.taille !== 'tout') || f.dispoSeulement;
    els.reset.hidden = !hasActiveFilter;
  }

  function closeSizeMenu() {
    if (!els.sizeMenu || !els.sizeToggle) return;
    els.sizeMenu.hidden = true;
    els.sizeToggle.setAttribute('aria-expanded', 'false');
  }

  function openSizeMenu() {
    if (!els.sizeMenu || !els.sizeToggle) return;
    els.sizeMenu.hidden = false;
    els.sizeToggle.setAttribute('aria-expanded', 'true');
  }

  function applyFilters() {
    normalizeFilters();
    updateFilterUI();
    renderGrid();
  }

  function resetFilters() {
    state.filters = { query: '', categorie: 'tout', taille: 'tout', dispoSeulement: false };
    applyFilters();
    if (els.search) els.search.focus();
    announce('Filtè yo efase.');
  }

  /* ---------- grid ---------- */
  function cardSizeLabel(article) {
    if (article.categorie !== 'tenis') return 'Gade detay yo';
    const sizes = (article.variantes || [])
      .filter((v) => v.disponible > 0)
      .map((v) => String(v.libelle));
    return sizes.length ? 'Mezi ' + sizes.join(' · ') : 'Epize';
  }

  function makeCard(article) {
    const stock = Core.cardStockState(article, state.filters.taille);
    const li = document.createElement('li');
    li.className = 'card';

    const link = document.createElement('a');
    link.className = 'card-link';
    link.href = '#atik/' + encodeURIComponent(article.id);
    link.dataset.articleId = article.id;
    const size = state.filters.taille;
    if (article.categorie === 'tenis' && size !== 'tout' && Core.getVariant(article, size)) {
      link.setAttribute('href', link.getAttribute('href') + '?mezi=' + encodeURIComponent(size));
    }
    link.setAttribute('aria-label', article.nom + ' — ' + stock.label + ', gade fiche a');

    const media = document.createElement('div');
    media.className = 'pic card-media';

    const img = document.createElement('img');
    img.src = article.photos[0];
    img.alt = altForPhoto(article, article.photos[0]);
    const dims = PHOTO_DIMS[article.photos[0]] || [800, 900];
    img.width = dims[0];
    img.height = dims[1];
    img.loading = 'lazy';
    img.decoding = 'async';

    const fallback = document.createElement('span');
    fallback.className = 'media-fallback';
    fallback.textContent = 'Foto pa disponib';
    fallback.hidden = true;
    bindImageFallback(img, media, fallback);

    const badge = document.createElement('em');
    badge.className = 'pic-badge stock-badge' + (stock.available ? '' : ' is-out');
    badge.textContent = (stock.available ? 'Disponib' : 'Epize') + ' · Demo';
    badge.setAttribute('aria-label', stock.label);
    media.append(img, fallback, badge);

    const body = document.createElement('div');
    body.className = 'info card-body';

    const title = document.createElement('h3');
    title.className = 'name';
    title.textContent = article.nom;

    const price = document.createElement('div');
    price.className = 'price card-price';
    price.textContent = Core.formatHTG(article.prixHTG) + ' ';
    const priceEx = document.createElement('span');
    priceEx.className = 'price-example sr-only';
    priceEx.textContent = '(egzanp)';
    price.appendChild(priceEx);

    const sizeLine = document.createElement('div');
    sizeLine.className = 'size';
    sizeLine.textContent = cardSizeLabel(article);

    const meta = document.createElement('span');
    meta.className = 'sr-only';
    meta.textContent = (CAT_LABELS[article.categorie] || article.categorie) +
      (article.reference ? ' · Referans: ' + article.reference : '');

    body.append(title, price, sizeLine, meta);

    link.append(media, body);
    li.appendChild(link);
    return li;
  }

  function renderGrid() {
    if (!state.loaded) return;
    const results = Core.filterArticles(state.articles, state.filters);
    els.grid.textContent = '';
    els.dataError.hidden = true;
    els.loading.hidden = true;

    const frag = document.createDocumentFragment();
    results.forEach((a) => frag.appendChild(makeCard(a)));
    els.grid.appendChild(frag);

    els.resultCount.textContent = results.length + (results.length === 1 ? ' atik' : ' atik');
    const empty = results.length === 0;
    els.empty.hidden = !empty;
    els.grid.hidden = empty;
  }

  /* ---------- detail ---------- */
  function defaultVariant(article) {
    const firstAvail = article.variantes.find((v) => v.disponible > 0);
    return (firstAvail || article.variantes[0] || {}).libelle || null;
  }

  function currentDetail() {
    const article = articleById(state.detail.id);
    if (!article) return null;
    const variant = state.detail.variant;
    const vObj = Core.getVariant(article, variant);
    return { article, variant, vObj, disponible: vObj ? Number(vObj.disponible) : 0 };
  }

  function showDetail(id, preferredSize) {
    const article = articleById(id);
    if (!article) { showGrid(); return; }
    state.detail = {
      id: id,
      variant: article.categorie === 'tenis' && preferredSize && Core.getVariant(article, preferredSize)
        ? preferredSize : defaultVariant(article),
      qty: 1,
      photoIndex: 0,
      generatedMessage: null,
    };
    state.detail.qty = Core.clampQty(article, state.detail.variant, 1);
    els.viewGrid.hidden = true;
    els.viewDetail.hidden = false;
    renderDetail();
    els.detailTitle.focus && els.detailTitle.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function renderPhoto() {
    const article = articleById(state.detail.id);
    if (!article) return;
    const photos = article.photos || [];
    const idx = Math.min(state.detail.photoIndex, Math.max(0, photos.length - 1));
    const path = photos[idx] || '';
    els.detailMain.src = path;
    els.detailMain.alt = altForPhoto(article, path);
    els.detailMain.hidden = false;
    if (els.detailFallback) els.detailFallback.hidden = true;
    els.detailGalleryWrap.classList.remove('has-fallback');
    const dims = PHOTO_DIMS[path];
    if (dims) { els.detailMain.width = dims[0]; els.detailMain.height = dims[1]; }

    els.detailThumbs.textContent = '';
    if (photos.length > 1) {
      photos.forEach((p, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gallery-thumb' + (i === idx ? ' is-active' : '');
        btn.setAttribute('aria-label', 'Montre foto ' + (i + 1));
        btn.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
        const im = document.createElement('img');
        im.src = p;
        im.alt = altForPhoto(article, p);
        im.width = 70;
        im.height = 70;
        im.loading = 'lazy';
        btn.appendChild(im);
        btn.addEventListener('click', () => {
          state.detail.photoIndex = i;
          renderPhoto();
        });
        els.detailThumbs.appendChild(btn);
      });
    }
  }

  function renderVariants(article) {
    els.variantHeading.textContent = 'Chwazi ' + Core.variantLabel(article).toLowerCase();
    els.detailVariants.textContent = '';
    article.variantes.forEach((v) => {
      const active = String(v.libelle) === String(state.detail.variant);
      const out = !(v.disponible > 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'variant-btn' + (active ? ' is-active' : '') + (out ? ' is-out' : '');
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const stateText = out ? 'Epize' : (v.disponible === 1 ? '1 disponib' : v.disponible + ' disponib');
      btn.setAttribute('aria-label', Core.variantLabel(article) + ' ' + v.libelle + ' — ' + stateText);
      const l = document.createElement('span');
      l.className = 'v-label';
      l.textContent = v.libelle;
      const s = document.createElement('span');
      s.className = 'v-state';
      s.textContent = stateText;
      btn.append(l, s);
      btn.addEventListener('click', () => selectVariant(v.libelle));
      els.detailVariants.appendChild(btn);
    });
  }

  function resetGeneratedMessage() {
    state.detail.generatedMessage = null;
    els.copyStatus.textContent = '';
    if (els.messageDialog.open) els.messageDialog.close();
  }

  function updateDetailState() {
    const cur = currentDetail();
    if (!cur) return;
    const { article, variant, disponible } = cur;
    const qty = state.detail.qty;

    els.detailVariants.querySelectorAll('.variant-btn').forEach((btn) => {
      const active = btn.querySelector('.v-label').textContent === String(variant);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const availLabel = Core.availableLabel(article, variant);
    els.detailAvailability.textContent = availLabel;
    els.detailAvailability.classList.toggle('is-out', disponible <= 0);

    els.qtyValue.textContent = String(qty);
    const noStock = disponible <= 0;
    els.qtyMinus.disabled = noStock || qty <= 1;
    els.qtyPlus.disabled = noStock;

    if (noStock) {
      els.qtyLimit.textContent = '';
    }

    if (qty >= 1 && !noStock) {
      els.detailSubtotal.textContent = qty + ' × ' + Core.formatHTG(article.prixHTG) +
        ' = ' + Core.formatHTG(Core.subtotalHTG(article, qty)) + ' (egzanp)';
    } else {
      els.detailSubtotal.textContent = '';
    }

    const canPrepare = !noStock && qty >= 1;
    els.prepare.disabled = !canPrepare;
    if (canPrepare) els.prepare.removeAttribute('aria-disabled');
    else els.prepare.setAttribute('aria-disabled', 'true');
    els.detailAddCart.disabled = !canPrepare;
    if (canPrepare) els.detailAddCart.removeAttribute('aria-disabled');
    else els.detailAddCart.setAttribute('aria-disabled', 'true');
  }

  function renderDetail() {
    const cur = currentDetail();
    if (!cur) return;
    const { article } = cur;

    els.detailCat.textContent = CAT_LABELS[article.categorie] || article.categorie;
    els.detailTitle.textContent = article.nom;
    if (article.reference) {
      els.detailRef.textContent = 'Referans: ' + article.reference;
      els.detailRef.hidden = false;
    } else {
      els.detailRef.textContent = '';
      els.detailRef.hidden = true;
    }
    els.detailPrice.textContent = Core.formatHTG(article.prixHTG) + ' ';
    const ex = document.createElement('span');
    ex.className = 'price-example';
    ex.textContent = '(egzanp)';
    els.detailPrice.appendChild(ex);

    renderPhoto();
    renderVariants(article);
    els.qtyLimit.textContent = '';
    els.addCartStatus.textContent = '';
    resetGeneratedMessage();
    updateDetailState();
  }

  function selectVariant(libelle) {
    const article = articleById(state.detail.id);
    if (!article) return;
    state.detail.variant = libelle;
    state.detail.qty = Core.clampQty(article, libelle, state.detail.qty || 1);
    els.qtyLimit.textContent = '';
    els.addCartStatus.textContent = '';
    resetGeneratedMessage();
    updateDetailState();
  }

  function stepQty(delta) {
    const cur = currentDetail();
    if (!cur || cur.disponible <= 0) return;
    const { article, disponible } = cur;
    if (delta > 0 && state.detail.qty >= disponible) {
      const msg = 'Maksimòm: ' + disponible + ' disponib nan ' + Core.variantLabel(article).toLowerCase() + ' sa a.';
      els.qtyLimit.textContent = msg;
      announce(msg);
      return;
    }
    if (delta < 0 && state.detail.qty <= 1) return;
    state.detail.qty = Math.max(1, Math.min(disponible, state.detail.qty + delta));
    els.qtyLimit.textContent = '';
    els.addCartStatus.textContent = '';
    resetGeneratedMessage();
    updateDetailState();
  }

  /* ---------- panier (localStorage + repli mémoire) ---------- */
  function loadCart() {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const seen = new Set();
      const out = [];
      parsed.forEach((it) => {
        if (!it || typeof it.articleId !== 'string' || typeof it.variant !== 'string') return;
        const article = articleById(it.articleId);
        if (!article) return;
        const v = Core.getVariant(article, it.variant);
        if (!v || !(v.disponible > 0)) return;
        const key = it.articleId + '::' + it.variant;
        if (seen.has(key)) return;
        seen.add(key);
        const qty = Math.min(Number(v.disponible), Math.max(1, Math.round(Number(it.qty)) || 1));
        out.push({ articleId: it.articleId, variant: it.variant, qty: qty });
      });
      return out;
    } catch (err) {
      return [];
    }
  }

  function saveCart() {
    try { window.localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch (err) {}
  }

  function cartItems() {
    return state.cart.map((it) => {
      const article = articleById(it.articleId);
      const v = article ? Core.getVariant(article, it.variant) : null;
      return article && v ? { article: article, variant: it.variant, qty: it.qty, disponible: Number(v.disponible) } : null;
    }).filter(Boolean);
  }

  function cartCount() {
    return state.cart.reduce((sum, it) => sum + it.qty, 0);
  }

  function updateCartCount() {
    els.cartCount.textContent = String(cartCount());
  }

  function addSelectedToCart() {
    const cur = currentDetail();
    if (!cur) return;
    const article = cur.article;
    const variant = String(cur.variant);
    const disponible = cur.disponible;
    const qty = state.detail.qty;
    if (disponible <= 0 || qty < 1) return;
    let line = state.cart.find((it) => it.articleId === article.id && it.variant === variant);
    const existing = line ? line.qty : 0;
    if (existing >= disponible) {
      const msg = 'Maksimòm nan panye a: ' + disponible + ' disponib pou ' + Core.variantLabel(article).toLowerCase() + ' sa a.';
      els.addCartStatus.textContent = msg;
      announce(msg);
      return;
    }
    const add = Math.min(qty, disponible - existing);
    if (line) line.qty = existing + add;
    else state.cart.push({ articleId: article.id, variant: variant, qty: add });
    saveCart();
    updateCartCount();
    if (els.cartDialog.open) renderCart();
    let msg;
    if (add === qty) {
      msg = article.nom + ' (' + variant + ') ajoute nan panye a. Panye: ' + cartCount() + ' atik.';
    } else {
      msg = 'Ou ajoute ' + add + '; ou rive nan maksimòm ' + disponible + ' disponib. Panye: ' + cartCount() + ' atik.';
    }
    els.addCartStatus.textContent = msg;
    announce(msg);
  }

  function stepCartQty(articleId, variant, delta) {
    const line = state.cart.find((it) => it.articleId === articleId && it.variant === variant);
    const article = articleById(articleId);
    if (!line || !article) return;
    const v = Core.getVariant(article, variant);
    const max = v ? Number(v.disponible) : 0;
    if (delta > 0 && line.qty >= max) {
      const msg = 'Maksimòm: ' + max + ' disponib pou ' + article.nom + ' (' + variant + ').';
      els.cartLimit.textContent = msg;
      announce(msg);
      return;
    }
    if (delta < 0 && line.qty <= 1) return;
    line.qty = Math.max(1, Math.min(max, line.qty + delta));
    els.cartLimit.textContent = '';
    saveCart();
    updateCartCount();
    renderCart();
    const row = [...els.cartList.children].find((item) => item.dataset.articleId === articleId && item.dataset.variant === variant);
    const control = row && row.querySelector(delta < 0 ? '.qty-decrease' : '.qty-increase');
    const target = control && !control.disabled ? control : row && row.querySelector('.qty-increase');
    if (target) target.focus({ preventScroll: true });
  }

  function removeCartItem(articleId, variant) {
    const removedIndex = state.cart.findIndex((it) => it.articleId === articleId && it.variant === variant);
    const article = articleById(articleId);
    state.cart = state.cart.filter((it) => !(it.articleId === articleId && it.variant === variant));
    saveCart();
    updateCartCount();
    renderCart();
    const remaining = els.cartList.children;
    const nextRow = remaining[Math.max(0, Math.min(removedIndex, remaining.length - 1))];
    (nextRow ? nextRow.querySelector('.cart-remove') : els.cartClose).focus({ preventScroll: true });
    if (article) announce(article.nom + ' retire nan panye a.');
  }

  function renderCart() {
    const items = cartItems();
    els.cartList.textContent = '';
    els.cartLimit.textContent = '';
    const empty = items.length === 0;
    els.cartEmpty.hidden = !empty;
    els.cartList.hidden = empty;
    els.cartPrepare.disabled = empty;
    if (empty) {
      els.cartTotal.textContent = '';
      return;
    }
    const totals = Core.cartTotals(items);
    items.forEach((it) => {
      const article = it.article;
      const variant = it.variant;
      const qty = it.qty;
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.dataset.articleId = article.id;
      li.dataset.variant = variant;

      const name = document.createElement('div');
      name.className = 'cart-item-name';
      name.textContent = article.nom;

      const meta = document.createElement('div');
      meta.className = 'cart-item-meta';
      meta.textContent = (article.reference ? 'Referans: ' + article.reference + ' · ' : '') +
        Core.variantLabel(article) + ': ' + variant;

      const unit = document.createElement('div');
      unit.className = 'cart-item-unit';
      unit.textContent = 'Pri inite: ' + Core.formatHTG(article.prixHTG) + ' (egzanp)';

      const row = document.createElement('div');
      row.className = 'cart-item-row';

      const qtyControls = document.createElement('div');
      qtyControls.className = 'qty-controls';

      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'qty-btn qty-decrease';
      minus.textContent = '−';
      minus.setAttribute('aria-label', 'Diminye kantite ' + article.nom + ' ' + variant + ' nan panye a');
      minus.disabled = qty <= 1;
      minus.addEventListener('click', () => stepCartQty(article.id, variant, -1));

      const val = document.createElement('span');
      val.className = 'qty-value';
      val.textContent = String(qty);
      val.setAttribute('aria-label', 'Kantite ' + article.nom + ' ' + variant + ' : ' + qty);

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'qty-btn qty-increase';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Ogmantasyon kantite ' + article.nom + ' ' + variant + ' nan panye a');
      plus.addEventListener('click', () => stepCartQty(article.id, variant, 1));

      qtyControls.append(minus, val, plus);

      const line = document.createElement('span');
      line.className = 'cart-item-line';
      line.textContent = 'Sous-total: ' + Core.formatHTG(Core.subtotalHTG(article, qty)) + ' (egzanp)';

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-remove';
      remove.textContent = 'Retire';
      remove.setAttribute('aria-label', 'Retire ' + article.nom + ' ' + variant + ' nan panye a');
      remove.addEventListener('click', () => removeCartItem(article.id, variant));

      row.append(qtyControls, line, remove);
      li.append(name, meta, unit, row);
      els.cartList.appendChild(li);
    });
    els.cartTotal.textContent = 'Total jeneral (egzanp) : ' + Core.formatHTG(totals.totalHTG);
  }

  function openCart() {
    renderCart();
    if (typeof els.cartDialog.showModal === 'function') els.cartDialog.showModal();
    else els.cartDialog.setAttribute('open', '');
    if (els.cartTitle && els.cartTitle.focus) els.cartTitle.focus();
  }

  function closeCart() {
    if (els.cartDialog.open) els.cartDialog.close();
    else els.cartDialog.removeAttribute('open');
  }

  /* ---------- message dialog ---------- */
  function summaryRow(dl, label, value) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dl.append(dt, dd);
  }

  function updateWhatsAppUI() {
    const number = Core.normalizeWhatsApp(state.whatsapp);
    state.whatsapp = number || null;
    const label = Core.formatWhatsApp(number);
    if (els.whatsappFooter) {
      if (number) {
        els.whatsappFooter.textContent = label;
        els.whatsappFooter.href = Core.buildWhatsAppUrl(number);
        els.whatsappFooter.setAttribute('aria-label', 'Komand sou WhatsApp ' + label);
        els.whatsappFooter.hidden = false;
      } else {
        els.whatsappFooter.hidden = true;
        els.whatsappFooter.removeAttribute('href');
      }
    }
    if (els.whatsappOpen) {
      if (number) {
        els.whatsappOpen.setAttribute('aria-label', 'Ouvri WhatsApp pou ' + label);
      } else {
        els.whatsappOpen.hidden = true;
        els.whatsappOpen.href = '#';
      }
    }
  }

  function setWhatsAppMessage(text) {
    if (!els.whatsappOpen) return;
    const url = state.whatsapp ? Core.buildWhatsAppUrl(state.whatsapp, text) : '';
    if (url) {
      els.whatsappOpen.href = url;
      els.whatsappOpen.hidden = false;
    } else {
      els.whatsappOpen.hidden = true;
      els.whatsappOpen.href = '#';
    }
  }

  function openMessage() {
    const cur = currentDetail();
    if (!cur) return;
    const { article, variant, disponible } = cur;
    const qty = state.detail.qty;
    if (disponible <= 0 || qty < 1) return;

    const text = Core.buildMessage(article, variant, qty);
    state.detail.generatedMessage = text;

    els.messageSummary.textContent = '';
    summaryRow(els.messageSummary, 'Non', article.nom);
    if (article.reference) summaryRow(els.messageSummary, 'Referans', article.reference);
    summaryRow(els.messageSummary, Core.variantLabel(article), variant);
    summaryRow(els.messageSummary, 'Kantite', String(qty));
    summaryRow(els.messageSummary, 'Pri inite', Core.formatHTG(article.prixHTG) + ' (egzanp)');
    summaryRow(els.messageSummary, 'Sous-total', Core.formatHTG(Core.subtotalHTG(article, qty)) + ' (egzanp)');

    messageReturnTarget = els.prepare;
    els.messageText.value = text;
    setWhatsAppMessage(text);
    els.copyStatus.textContent = '';
    if (typeof els.messageDialog.showModal === 'function') els.messageDialog.showModal();
    else els.messageDialog.setAttribute('open', '');
    els.messageText.focus();
    els.messageText.setSelectionRange(0, 0);
    els.messageText.scrollTop = 0;
  }

  function openCartMessage() {
    const items = cartItems();
    if (!items.length) return;
    const totals = Core.cartTotals(items);
    const text = Core.buildCartMessage(items);
    els.messageSummary.textContent = '';
    summaryRow(els.messageSummary, 'Atik', String(totals.count) + ' atik');
    summaryRow(els.messageSummary, 'Total jeneral', Core.formatHTG(totals.totalHTG) + ' (egzanp)');
    messageReturnTarget = els.cartPrepare;
    closeCart();
    els.messageText.value = text;
    setWhatsAppMessage(text);
    els.copyStatus.textContent = '';
    if (typeof els.messageDialog.showModal === 'function') els.messageDialog.showModal();
    else els.messageDialog.setAttribute('open', '');
    els.messageText.focus();
    els.messageText.setSelectionRange(0, 0);
    els.messageText.scrollTop = 0;
  }

  async function copyMessage() {
    const text = els.messageText.value;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (err) { ok = false; }
    if (!ok) {
      try {
        els.messageText.focus();
        els.messageText.select();
        ok = document.execCommand('copy');
      } catch (err) { ok = false; }
    }
    if (!ok) {
      try { els.messageText.focus(); els.messageText.select(); } catch (err) {}
    }
    els.copyStatus.textContent = ok
      ? 'Mesaj kopye nan prese-papye a.'
      : 'Tèks la seleksyone. Sou telefòn, peze lontan epi chwazi Kopye. Sou òdinatè, peze Ctrl+C oswa ⌘+C.';
  }

  function closeMessage() {
    if (els.messageDialog.open) els.messageDialog.close();
    else els.messageDialog.removeAttribute('open');
  }

  /* ---------- zoom ---------- */
  function openZoom() {
    const article = articleById(state.detail.id);
    if (!article) return;
    const path = (article.photos || [])[state.detail.photoIndex] || '';
    if (els.detailMain.hidden) return;
    els.zoomImage.src = path;
    els.zoomImage.alt = altForPhoto(article, path);
    els.zoomCaption.textContent = article.nom;
    if (typeof els.zoomDialog.showModal === 'function') els.zoomDialog.showModal();
    else els.zoomDialog.setAttribute('open', '');
  }

  function closeZoom() {
    if (els.zoomDialog.open) els.zoomDialog.close();
    else els.zoomDialog.removeAttribute('open');
  }

  /* ---------- routing ---------- */
  function parseDetailRoute() {
    const match = (window.location.hash || '').match(/^#atik\/([^?]+)(?:\?(.*))?$/);
    if (!match) return null;
    try {
      return { id: decodeURIComponent(match[1]), size: new URLSearchParams(match[2] || '').get('mezi') };
    } catch (err) { return null; }
  }

  function showGrid() {
    state.detail.id = null;
    els.viewDetail.hidden = true;
    els.viewGrid.hidden = false;
    updateFilterUI();
    renderGrid();
  }

  function scrollToCollection() {
    if (!els.collection) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { els.collection.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
    catch (err) { els.collection.scrollIntoView(); }
  }

  function renderRoute() {
    if (!state.loaded) return;
    const detail = parseDetailRoute();
    if (detail && articleById(detail.id)) {
      showDetail(detail.id, detail.size);
    } else {
      cameFromGrid = false;
      showGrid();
      const fromCard = gridReturnId;
      gridReturnId = null;
      const returnCard = fromCard && [...els.grid.querySelectorAll('.card-link')]
        .find((link) => link.dataset.articleId === fromCard);
      if (returnCard) {
        returnCard.focus({ preventScroll: true });
        returnCard.scrollIntoView({ block: 'nearest' });
      } else if ((window.location.hash || '') === '#koleksyon') scrollToCollection();
    }
  }

  function goBackToGrid() {
    const fromGrid = cameFromGrid;
    cameFromGrid = false;
    if (fromGrid && window.history.length > 1) {
      window.history.back();
    } else if (window.location.hash) {
      window.location.hash = '#koleksyon';
    } else {
      showGrid();
    }
  }

  /* ---------- data loading ---------- */
  async function loadData() {
    els.loading.hidden = false;
    els.dataError.hidden = true;
    els.grid.hidden = false;
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !Array.isArray(data.articles)) throw new Error('done envalid');
      state.whatsapp = Core.normalizeWhatsApp(data.whatsapp) || null;
      updateWhatsAppUI();
      state.articles = data.articles.slice().sort((a, b) => {
        const ia = DISPLAY_ORDER.indexOf(a.id);
        const ib = DISPLAY_ORDER.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
      state.loaded = true;
      state.cart = loadCart();
      updateCartCount();
      els.loading.hidden = true;
      normalizeFilters();
      renderRoute();
    } catch (err) {
      state.loaded = false;
      els.loading.hidden = true;
      els.grid.hidden = true;
      els.empty.hidden = true;
      els.resultCount.textContent = '';
      els.dataError.hidden = false;
    }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (event) => {
    const a = event.target.closest && event.target.closest('a[href^="#atik/"]');
    if (a && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !els.viewGrid.hidden) {
      cameFromGrid = true;
      gridReturnId = a.dataset.articleId || null;
    }
  });

  els.search.addEventListener('input', () => {
    state.filters.query = els.search.value;
    applyFilters();
  });
  els.catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filters.categorie = btn.dataset.cat;
      normalizeFilters();
      applyFilters();
    });
  });
  if (els.sizeToggle && els.sizeMenu) {
    els.sizeToggle.addEventListener('click', () => {
      if (els.sizeMenu.hidden) openSizeMenu(); else closeSizeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!els.sizeMenu.hidden && !els.sizeFilter.contains(event.target)) closeSizeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !els.sizeMenu.hidden) {
        closeSizeMenu();
        els.sizeToggle.focus();
      }
    });
  }
  els.sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filters.taille = btn.dataset.size;
      closeSizeMenu();
      applyFilters();
      els.sizeToggle.focus();
    });
  });
  els.dispo.addEventListener('click', () => {
    state.filters.dispoSeulement = !state.filters.dispoSeulement;
    applyFilters();
  });
  els.reset.addEventListener('click', resetFilters);
  els.emptyReset.addEventListener('click', resetFilters);
  els.reload.addEventListener('click', loadData);

  els.detailBack.addEventListener('click', goBackToGrid);
  els.detailZoom.addEventListener('click', openZoom);
  els.zoomClose.addEventListener('click', closeZoom);
  els.zoomDialog.addEventListener('click', (e) => { if (e.target === els.zoomDialog) closeZoom(); });
  els.zoomDialog.addEventListener('close', () => { if (state.detail.id) els.detailZoom.focus(); });

  els.qtyMinus.addEventListener('click', () => stepQty(-1));
  els.qtyPlus.addEventListener('click', () => stepQty(1));
  els.prepare.addEventListener('click', openMessage);
  els.detailAddCart.addEventListener('click', addSelectedToCart);
  els.cartOpen.addEventListener('click', openCart);
  els.cartClose.addEventListener('click', closeCart);
  els.cartDialog.addEventListener('click', (e) => { if (e.target === els.cartDialog) closeCart(); });
  els.cartDialog.addEventListener('close', () => {
    if (!els.cartDialog.open && !els.messageDialog.open && messageReturnTarget !== els.cartPrepare) {
      els.cartOpen.focus();
    }
  });
  els.cartPrepare.addEventListener('click', openCartMessage);
  els.copy.addEventListener('click', copyMessage);
  els.messageClose.addEventListener('click', closeMessage);
  els.messageDialog.addEventListener('click', (e) => { if (e.target === els.messageDialog) closeMessage(); });
  els.messageDialog.addEventListener('close', () => {
    const target = messageReturnTarget || els.prepare;
    messageReturnTarget = null;
    if (target === els.cartPrepare) {
      if (!els.cartDialog.open) openCart();
      (els.cartPrepare.disabled ? els.cartClose : els.cartPrepare).focus();
    } else if (target && document.contains(target) && !target.disabled && target.offsetParent !== null) target.focus();
  });

  bindImageFallback(els.detailMain, els.detailGalleryWrap, els.detailFallback);

  window.addEventListener('hashchange', renderRoute);

  loadData();
})();
