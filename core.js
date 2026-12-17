(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SandroCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function normalize(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatHTG(value) {
    return new Intl.NumberFormat('fr-FR').format(value) + ' HTG';
  }

  function normalizeWhatsApp(number) {
    var digits = String(number || '').replace(/[^\d]/g, '');
    if (digits.length === 8) digits = '509' + digits;
    if (digits.length < 11) return '';
    return digits;
  }

  function formatWhatsApp(number) {
    var d = normalizeWhatsApp(number);
    if (!d) return '';
    if (d.length === 11 && d.indexOf('509') === 0) {
      return '+509 ' + d.slice(3, 5) + ' ' + d.slice(5, 7) + ' ' + d.slice(7);
    }
    return '+' + d;
  }

  function buildWhatsAppUrl(number, text) {
    var d = normalizeWhatsApp(number);
    if (!d) return '';
    return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  function getVariant(article, libelle) {
    if (!article || !Array.isArray(article.variantes)) return null;
    return article.variantes.find(function (v) { return String(v.libelle) === String(libelle); }) || null;
  }

  function variantLabel(article) {
    if (!article) return 'Varyant';
    if (article.categorie === 'tenis') return 'Mezi';
    if (article.categorie === 'chemiz') return 'Tay';
    return 'Varyant';
  }

  function stockAny(article) {
    return !!article && Array.isArray(article.variantes) && article.variantes.some(function (v) { return v.disponible > 0; });
  }

  function cardStockState(article, sizeFilter) {
    if (!article) return { available: false, label: 'Epize', count: 0 };
    if (article.categorie === 'tenis' && sizeFilter && sizeFilter !== 'tout') {
      var v = getVariant(article, sizeFilter);
      var n = v ? Number(v.disponible) : 0;
      if (n > 0) {
        return { available: true, label: 'Gen nan stock', count: n, detail: n === 1 ? 'Dènye pè a' : n + ' disponib' };
      }
      return { available: false, label: 'Epize', count: 0 };
    }
    var any = stockAny(article);
    return { available: any, label: any ? 'Gen nan stock' : 'Epize', count: null };
  }

  function matchesSearch(article, query) {
    var q = normalize(query);
    if (!q) return true;
    var hay = [article.nom || '', article.categorie || '', article.reference || '']
      .map(normalize)
      .join(' ');
    return hay.indexOf(q) !== -1;
  }

  function filterArticles(articles, state) {
    var s = state || {};
    var cat = s.categorie || 'tout';
    var size = (cat === 'tenis' || cat === 'tout') ? (s.taille || 'tout') : 'tout';
    var dispo = !!s.dispoSeulement;
    return (articles || []).filter(function (a) {
      if (cat !== 'tout' && a.categorie !== cat) return false;
      if (!matchesSearch(a, s.query)) return false;
      if (size !== 'tout') {
        if (a.categorie !== 'tenis') return false;
        var v = getVariant(a, size);
        if (!v) return false;
        if (dispo && !(v.disponible > 0)) return false;
      } else if (dispo) {
        if (!stockAny(a)) return false;
      }
      return true;
    });
  }

  function availableLabel(article, libelle) {
    var v = getVariant(article, libelle);
    var n = v ? Number(v.disponible) : 0;
    if (n <= 0) return article && article.categorie === 'tenis' ? 'Epize nan mezi sa a' : 'Epize nan tay sa a';
    if (n === 1) return article && article.categorie === 'tenis' ? 'Dènye pè a' : 'Dènye a disponib';
    return n + ' disponib';
  }

  function subtotalHTG(article, qty) {
    return Number(article.prixHTG) * Number(qty);
  }

  function clampQty(article, libelle, qty) {
    var v = getVariant(article, libelle);
    var max = v ? Math.max(0, Number(v.disponible) || 0) : 0;
    if (max <= 0) return 0;
    var n = Math.round(Number(qty));
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(n, max);
  }

  function buildMessage(article, libelle, qty) {
    var lines = ['Bonjour Sandro Store,', '', 'Mwen enterese nan atik sa a:', '- ' + article.nom];
    if (article.reference) lines.push('  Referans: ' + article.reference);
    lines.push('  ' + variantLabel(article) + ': ' + libelle);
    lines.push('  Kantite: ' + qty);
    lines.push('  Pri inite: ' + formatHTG(article.prixHTG) + ' (egzanp)');
    lines.push('  Sous-total: ' + formatHTG(subtotalHTG(article, qty)) + ' (egzanp)');
    lines.push('');
    lines.push('Pri ak stock demonstrasyon : boutik la dwe konfime yo.');
    return lines.join('\n');
  }

  function cartTotals(items) {
    var total = 0;
    var count = 0;
    (items || []).forEach(function (it) {
      var line = Number(it.article.prixHTG) * Number(it.qty);
      total += line;
      count += Number(it.qty);
    });
    return { totalHTG: total, count: count };
  }

  function buildCartMessage(items) {
    var lines = ['Bonjour Sandro Store,', '', 'Mwen enterese nan atik sa yo:'];
    var totals = cartTotals(items);
    (items || []).forEach(function (it) {
      var a = it.article;
      lines.push('- ' + a.nom);
      if (a.reference) lines.push('  Referans: ' + a.reference);
      lines.push('  ' + variantLabel(a) + ': ' + it.variant);
      lines.push('  Kantite: ' + it.qty);
      lines.push('  Pri inite: ' + formatHTG(a.prixHTG) + ' (egzanp)');
      lines.push('  Sous-total: ' + formatHTG(Number(a.prixHTG) * Number(it.qty)) + ' (egzanp)');
    });
    lines.push('');
    lines.push('Total jeneral: ' + formatHTG(totals.totalHTG) + ' (egzanp)');
    lines.push('');
    lines.push('Pri ak stock demonstrasyon : boutik la dwe konfime yo.');
    return lines.join('\n');
  }

  return {
    normalize: normalize,
    formatHTG: formatHTG,
    normalizeWhatsApp: normalizeWhatsApp,
    formatWhatsApp: formatWhatsApp,
    buildWhatsAppUrl: buildWhatsAppUrl,
    getVariant: getVariant,
    variantLabel: variantLabel,
    stockAny: stockAny,
    cardStockState: cardStockState,
    matchesSearch: matchesSearch,
    filterArticles: filterArticles,
    availableLabel: availableLabel,
    subtotalHTG: subtotalHTG,
    clampQty: clampQty,
    buildMessage: buildMessage,
    cartTotals: cartTotals,
    buildCartMessage: buildCartMessage
  };
});
