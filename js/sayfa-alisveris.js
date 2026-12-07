/* ==========================================================================
   period. — alışveriş sayfaları ortak yardımcıları (sepet, ödeme, sipariş onayı).
   period.js'ten SONRA yüklenir: <script src="js/sayfa-alisveris.js"></script>
   Sepet, kargo, kupon ve sipariş mantığı period.js'tedir; burada yalnız çizim var.
   ========================================================================== */
(function (window, document) {
  'use strict';
  var P = window.PERIOD;
  function $(s, k) { return (k || document).querySelector(s); }
  function $$(s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); }
  function el(etiket, sinif, metin) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin != null) e.textContent = metin;
    return e;
  }

  /* Canlı sepetin toplamları (period.js API'si) */
  function sepetToplamlari() {
    var l = P.sepet.liste();
    return {
      araToplam: P.sepet.araToplam(), indirim: P.sepet.indirim(), kupon: P.kupon.aktif(),
      kargo: P.sepet.kargo(), genelToplam: P.sepet.genelToplam(),
      abonelikVar: l.some(function (x) { return x.tur === 'abonelik'; }), bos: !l.length
    };
  }

  /* Toplam satırlarını doldurur: [data-t-ara] [data-t-indirim-satir] [data-t-indirim] [data-t-kupon] [data-t-kargo] [data-t-genel] */
  function toplamlarCiz(kok, t) {
    $$('[data-t-ara]', kok).forEach(function (e) { e.textContent = P.tl(t.araToplam); });
    $$('[data-t-indirim-satir]', kok).forEach(function (e) { e.hidden = !t.indirim; });
    $$('[data-t-indirim]', kok).forEach(function (e) { e.textContent = '−' + P.tl(t.indirim); });
    $$('[data-t-kupon]', kok).forEach(function (e) { e.textContent = t.kupon ? '(' + t.kupon + ')' : ''; });
    $$('[data-t-kargo]', kok).forEach(function (e) { e.textContent = t.kargo ? P.tl(t.kargo) : 'Ücretsiz'; });
    $$('[data-t-genel]', kok).forEach(function (e) { e.textContent = P.tl(t.genelToplam); });
  }

  /* Salt okunur kalem listesi (ödeme özeti, sipariş onayı) */
  function kalemlerCiz(ul, liste) {
    ul.textContent = '';
    liste.forEach(function (x) {
      var li = el('li', 'kalem');
      var img = document.createElement('img');
      img.src = x.gorsel; img.alt = ''; img.width = 52; img.height = 52;
      li.appendChild(img);
      var orta = el('div');
      if (x.tur === 'abonelik') orta.appendChild(el('span', 'ss-tur', 'Abonelik'));
      orta.appendChild(el('p', 'kalem-ad', x.urunAd));
      orta.appendChild(el('p', 'kalem-alt', x.adet + ' × ' + P.tl(x.birimFiyat) + ' · ' + x.altBaslik));
      li.appendChild(orta);
      li.appendChild(el('span', 'kalem-tutar', P.tl(x.tutar)));
      ul.appendChild(li);
    });
  }

  /* İndirim kodu kutusu: kap içinde form[data-kupon-form] (input + Uygula) ve [data-kupon-aktif] (kod + Kaldır) */
  function kuponBagla(kap) {
    var form = $('[data-kupon-form]', kap), aktif = $('[data-kupon-aktif]', kap);
    if (!form || !aktif) return;
    var girdi = $('input', form), ileti = $('[data-kupon-ileti]', kap);
    function durum() {
      var k = P.kupon.aktif();
      form.hidden = !!k; aktif.hidden = !k;
      $$('[data-kupon-kod]', aktif).forEach(function (e) { e.textContent = k || ''; });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = P.kupon.uygula(girdi.value);
      ileti.textContent = r.mesaj;
      if (r.gecerli) {
        girdi.value = ''; girdi.removeAttribute('aria-invalid');
        durum();
        var kb = $('[data-kupon-kaldir]', aktif); if (kb) kb.focus();
      } else { girdi.setAttribute('aria-invalid', 'true'); girdi.focus(); }
    });
    girdi.addEventListener('input', function () { girdi.removeAttribute('aria-invalid'); ileti.textContent = ''; });
    $$('[data-kupon-kaldir]', aktif).forEach(function (b) {
      b.addEventListener('click', function () {
        P.kupon.kaldir(); ileti.textContent = 'İndirim kodu kaldırıldı.'; durum(); girdi.focus();
      });
    });
    document.addEventListener('period:sepet', durum);
    durum();
  }

  window.PERIOD_ALISVERIS = { sepetToplamlari: sepetToplamlari, toplamlarCiz: toplamlarCiz, kalemlerCiz: kalemlerCiz, kuponBagla: kuponBagla };
})(window, document);
