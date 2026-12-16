'use strict';

(function () {
  const Core = window.SandroCore;
  const DATA_URL = 'data/catalogue.demo.json';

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

  const state = {
    articles: [],
    loaded: false,
    filters: { query: '', categorie: 'tout', taille: 'tout', dispoSeulement: false },
    detail: { id: null, variant: null, qty: 1, photoIndex: 0, generatedMessage: null },
  };
  let cameFromGrid = false;

  const $ = (id) => document.getElementById(id);
  const els = {
    viewGrid: $('view-grid'),
    viewDetail: $('view-detail'),
    search: $('search-input'),
    catBtns: Array.from(document.querySelectorAll('.cat-btn')),
    sizeBtns: Array.from(document.querySelectorAll('.size-btn')),
    sizeFilter: $('size-filter'),
    sizeNote: $('size-note'),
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
    messageDialog: $('message-dialog'),
    messageSummary: $('message-summary'),
    messageText: $('message-text'),
    copy: $('copy-message'),
    copyStatus: $('copy-status'),
    messageClose: $('message-close'),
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
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const showSize = f.categorie === 'tout' || f.categorie === 'tenis';
    els.sizeFilter.hidden = !showSize;
    els.sizeNote.hidden = showSize;
    els.dispo.checked = f.dispoSeulement;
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
  function makeCard(article) {
    const stock = Core.cardStockState(article, state.filters.taille);
    const li = document.createElement('li');
    li.className = 'card';

    const link = document.createElement('a');
    link.className = 'card-link';
    link.href = '#atik/' + encodeURIComponent(article.id);
    link.setAttribute('aria-label', article.nom + ' — ' + stock.label + ', gade fiche a');

    const media = document.createElement('div');
    media.className = 'card-media';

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
    media.append(img, fallback);

    const body = document.createElement('div');
    body.className = 'card-body';

    const cat = document.createElement('span');
    cat.className = 'card-cat';
    cat.textContent = CAT_LABELS[article.categorie] || article.categorie;

    const title = document.createElement('h3');
    title.textContent = article.nom;

    body.append(cat, title);

    if (article.reference) {
      const ref = document.createElement('p');
      ref.className = 'card-ref';
      ref.textContent = 'Referans: ' + article.reference;
      body.appendChild(ref);
    }

    const price = document.createElement('p');
    price.className = 'card-price';
    price.textContent = Core.formatHTG(article.prixHTG) + ' ';
    const priceEx = document.createElement('span');
    priceEx.className = 'price-example';
    priceEx.textContent = '(egzanp)';
    price.appendChild(priceEx);
    body.appendChild(price);

    const badge = document.createElement('span');
    badge.className = 'stock-badge' + (stock.available ? '' : ' is-out');
    badge.textContent = stock.label;
    body.appendChild(badge);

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

  function showDetail(id) {
    const article = articleById(id);
    if (!article) { showGrid(); return; }
    state.detail = {
      id: id,
      variant: defaultVariant(article),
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
    resetGeneratedMessage();
    updateDetailState();
  }

  function selectVariant(libelle) {
    const article = articleById(state.detail.id);
    if (!article) return;
    state.detail.variant = libelle;
    state.detail.qty = Core.clampQty(article, libelle, state.detail.qty || 1);
    els.qtyLimit.textContent = '';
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
    resetGeneratedMessage();
    updateDetailState();
  }

  /* ---------- message dialog ---------- */
  function summaryRow(dl, label, value) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dl.append(dt, dd);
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

    els.messageText.value = text;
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
      : 'Kopye manyèlman: tèks la seleksyone, peze Ctrl+C (oswa Kòmand+C).';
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
  function parseDetailId() {
    const hash = window.location.hash || '';
    const m = hash.match(/^#atik\/(.+)$/);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (err) { return null; }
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
    const id = parseDetailId();
    if (id && articleById(id)) {
      showDetail(id);
    } else {
      cameFromGrid = false;
      showGrid();
      if ((window.location.hash || '') === '#koleksyon') scrollToCollection();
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
      state.articles = data.articles;
      state.loaded = true;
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
    if (a) cameFromGrid = !els.viewGrid.hidden;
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
  els.sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filters.taille = btn.dataset.size;
      applyFilters();
    });
  });
  els.dispo.addEventListener('change', () => {
    state.filters.dispoSeulement = els.dispo.checked;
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
  els.copy.addEventListener('click', copyMessage);
  els.messageClose.addEventListener('click', closeMessage);
  els.messageDialog.addEventListener('click', (e) => { if (e.target === els.messageDialog) closeMessage(); });
  els.messageDialog.addEventListener('close', () => { if (state.detail.id && !els.prepare.disabled) els.prepare.focus(); });

  bindImageFallback(els.detailMain, els.detailGalleryWrap, els.detailFallback);

  window.addEventListener('hashchange', renderRoute);

  loadData();
})();
