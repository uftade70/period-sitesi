/* ==========================================================================
   period. — ortak JS (1. aşama, kodcu 1)
   Çerçeve yok, derleme yok, dışarıya istek yok. Bütün sayfalarda en sonda:
     <script src="js/period.js"></script>        (kök klasördeki sayfa)
     <script src="../js/period.js"></script>     (alt klasördeki sayfa)
   Sayfaya özgü kod bu dosyadan SONRA yüklenir ve window.PERIOD'u kullanır.
   1.0.0: 1. aşama kodcusu; 1.1.0 (ayar, kargo, kupon, sipariş): K3; 1.2.0 (kupon abonelik dışı kalemlere,
   çekmece stilleri period.css'e, data-form): eşitleme turu. API: ../../gelistirme/TASARIM-SISTEMI.md § 5
   ========================================================================== */
(function (window, document) {
  'use strict';

  /* ---------- Kök yol: script'in kendi adresinden bulunur ----------
     js/period.js → kök = bir üst klasör. Böylece alt klasördeki sayfada da
     görsel ve sayfa yolları doğru çözülür (file:// ve yerel sunucuda). */
  var betik = document.currentScript;
  var KOK = (function () {
    try {
      if (betik && betik.src) return new URL('../', betik.src).href;
    } catch (e) { /* eski tarayıcı */ }
    return '';
  })();
  /* Siteye göre göreli yolu (ör. 'assets/x.png') tam adrese çevirir. */
  function yol(goreli) {
    if (!goreli) return '';
    if (!KOK) return goreli;
    try { return new URL(goreli, KOK).href; } catch (e) { return goreli; }
  }

  /* ---------- Katalog ----------
     Fiyatlar kuruş (tamsayı). Yalnız sunumdaki olgular: 96 g, 89 TL, içerikler.
     Paketteki adet, mg magnezyum vb. bilinmiyor → burada yok. */
  var URUNLER = {
    'limon-tarcin': {
      id: 'limon-tarcin', tur: 'cesit', no: '01', ad: 'Limon & Tarçın',
      fiyat: 8900, gram: 96, paketSayisi: 1,
      gorsel: 'assets/kurabiye-limon-tarcin.png',
      gorselAlt: 'Limon & Tarçın period. kurabiyesi: arası kremalı üç kurabiye, limon dilimi, zencefil kökü, tarçın çubuğu ve kurutulmuş yapraklar',
      icerik: ['Melisa', 'Tarçın', 'Limon', 'Zencefil', 'Magnezyum'],
      sayfa: 'cesitler/limon-tarcin.html', vurguSinifi: 'cesit-limon'
    },
    'bitter-cikolata': {
      id: 'bitter-cikolata', tur: 'cesit', no: '02', ad: 'Bitter Çikolata',
      fiyat: 8900, gram: 96, paketSayisi: 1,
      gorsel: 'assets/kurabiye-bitter-cikolata.png',
      gorselAlt: 'Bitter Çikolata period. kurabiyesi: arası çikolata kremalı üç koyu kurabiye, bitter çikolata parçaları, ısırgan otu yaprakları ve sarı çiçekler',
      icerik: ['Isırgan otu', 'Aslan pençesi', 'Bitter çikolata', 'Magnezyum'],
      sayfa: 'cesitler/bitter-cikolata.html', vurguSinifi: 'cesit-bitter'
    },
    'orman-meyveli': {
      id: 'orman-meyveli', tur: 'cesit', no: '03', ad: 'Orman Meyveli',
      fiyat: 8900, gram: 96, paketSayisi: 1,
      gorsel: 'assets/kurabiye-orman-meyveli.png',
      gorselAlt: 'Orman Meyveli period. kurabiyesi: arası meyve dolgulu üç açık renk kurabiye; çilek, ahududu, böğürtlen ve rezene tohumları',
      icerik: ['Rezene', 'Çilek', 'Ahududu', 'Böğürtlen', 'Magnezyum'],
      sayfa: 'cesitler/orman-meyveli.html', vurguSinifi: 'cesit-orman'
    },
    'deneme-kutusu': {
      id: 'deneme-kutusu', tur: 'kutu', no: null, ad: 'Deneme kutusu',
      fiyat: 23900, listeFiyat: 26700, gram: 96, paketSayisi: 3,   /* 3 × 96 g paket; 267,00 TL yerine 239,00 TL (ORNEK-DEGERLER.md) */
      gorsel: 'assets/kurabiye-orman-meyveli.png',
      gorselAlt: 'Deneme kutusu: üç çeşit period. kurabiyesi',
      icerik: ['Limon & Tarçın', 'Bitter Çikolata', 'Orman Meyveli'],
      sayfa: 'deneme-kutusu.html', vurguSinifi: 'cesit-kutu'
    }
  };
  var CESITLER = ['limon-tarcin', 'bitter-cikolata', 'orman-meyveli'];
  /* Örnek değerler (ORNEK-DEGERLER.md; kuruş). Bütün sayfalar buradan okur. */
  var AYAR = {
    kargoUcreti: 3990,            /* 39,90 TL */
    ucretsizKargoEsigi: 25000,    /* 250,00 TL ve üzeri ücretsiz (indirimden önceki ürün ara toplamı) */
    abonelikFiyati: 7565,         /* 75,65 TL = 89,00 TL'nin %15 indirimlisi; abonelikte kargo ücretsiz */
    abonelikIndirimOrani: 0.15,
    kutuFiyati: 23900,            /* deneme kutusu 239,00 TL */
    kutuListeFiyati: 26700,       /* 3 × 89,00 TL */
    kuponKodu: 'ILKMOLA10',
    kuponOrani: 0.10,             /* yalnız tek paket ve deneme kutusu kalemlerine %10; abonelik kalemine uygulanmaz (zaten %15 indirimli) */
    kargoyaVerilis: '1 iş günü içinde',
    teslimSuresi: '1–3 iş günü'
  };
  var ABONE_ON = 'abonelik:';
  var AZAMI = 99;
  var ANAHTAR = 'period-sepet-v1';

  /* ---------- Biçim ---------- */
  function tl(kurus) {
    var k = Math.round(Number(kurus));
    if (!isFinite(k)) k = 0;
    var eksi = k < 0; k = Math.abs(k);
    var tam = String(Math.floor(k / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var ond = String(k % 100); if (ond.length < 2) ond = '0' + ond;
    return (eksi ? '-' : '') + tam + ',' + ond + ' TL';
  }

  /* ---------- Tarih yardımcıları (yerel gece yarısı) ---------- */
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  function tarihOku(s) {
    if (s instanceof Date) return isNaN(s.getTime()) ? null : new Date(s.getFullYear(), s.getMonth(), s.getDate());
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var y = +m[1], a = +m[2] - 1, g = +m[3];
    var d = new Date(y, a, g);
    if (d.getFullYear() !== y || d.getMonth() !== a || d.getDate() !== g) return null;
    return d;
  }
  function isoYaz(d) {
    function iki(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + iki(d.getMonth() + 1) + '-' + iki(d.getDate());
  }
  function gunEkle(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function gunFarki(a, b) {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
                       Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  }
  function tarihYaz(d, gunAdi) {
    return d.getDate() + ' ' + AYLAR[d.getMonth()] + ' ' + d.getFullYear() + (gunAdi ? ', ' + GUNLER[d.getDay()] : '');
  }
  function aralikYaz(a, b) {
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth())
      return a.getDate() + '–' + b.getDate() + ' ' + AYLAR[b.getMonth()] + ' ' + b.getFullYear();
    if (a.getFullYear() === b.getFullYear())
      return a.getDate() + ' ' + AYLAR[a.getMonth()] + ' – ' + b.getDate() + ' ' + AYLAR[b.getMonth()] + ' ' + b.getFullYear();
    return tarihYaz(a, false) + ' – ' + tarihYaz(b, false);
  }
  function bugun() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }

  /* ---------- Döngü hesabı (yön B'den, sınanmış) ----------
     sonBaslangic: Date ya da 'YYYY-AA-GG'; uzunluk: 21–45 tamsayı; simdi: Date (yoksa bugün).
     Dönüş: { hata } ya da { sonraki, teslimBas, teslimSon, kalan, donguGunu, eski, gecti,
     ilkTeslimBas?, ilkTeslimSon? }. Teslim aralığı = sonraki başlangıçtan 3 ve 2 gün önce. */
  function donguHesapla(sonBaslangic, uzunluk, simdi) {
    var son = tarihOku(sonBaslangic);
    var bg = tarihOku(simdi || bugun());
    if (!son) return { hata: 'tarih-yok' };
    var n = Number(uzunluk);
    if (!isFinite(n) || Math.floor(n) !== n || n < 21 || n > 45) return { hata: 'uzunluk' };
    var fark = gunFarki(son, bg);
    if (fark < 0) return { hata: 'gelecek' };
    var k = Math.max(1, Math.ceil(fark / n));
    var sonraki = gunEkle(son, k * n);
    var teslimBas = gunEkle(sonraki, -3);
    var teslimSon = gunEkle(sonraki, -2);
    var sonuc = {
      uzunluk: n,
      sonraki: sonraki,
      teslimBas: teslimBas,
      teslimSon: teslimSon,
      kalan: gunFarki(bg, sonraki),
      donguGunu: (fark % n) + 1,
      eski: fark > 90,
      gecti: gunFarki(bg, teslimBas) < 0
    };
    if (sonuc.gecti) {
      var ileri = gunEkle(sonraki, n);
      sonuc.ilkTeslimBas = gunEkle(ileri, -3);
      sonuc.ilkTeslimSon = gunEkle(ileri, -2);
    }
    return sonuc;
  }

  /* ---------- Döngü halkası (SVG, yön B'den) ----------
     svg: <svg viewBox="0 0 600 600" role="img"><title>…</title></svg>
     o: { n: 28, regl: 5, once: 4, bugun: null | gün no, teslim: true }
     1. gün tepede, saat yönünde. Etiketler halkanın dışında (21–45 gün için sınandı).
     <title> korunur, öbür çocuklar silinip yeniden çizilir. */
  var NS = 'http://www.w3.org/2000/svg';
  function sv(ad, nit, ebeveyn, metin) {
    var e = document.createElementNS(NS, ad);
    Object.keys(nit).forEach(function (k) { e.setAttribute(k, String(nit[k])); });
    if (metin != null) e.textContent = metin;
    if (ebeveyn) ebeveyn.appendChild(e);
    return e;
  }
  function halkaCiz(svg, o) {
    if (!svg) return;
    o = o || {};
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 600 600');
    Array.prototype.slice.call(svg.childNodes).forEach(function (c) {
      if (!(c.nodeName && c.nodeName.toLowerCase() === 'title')) svg.removeChild(c);
    });
    var n = Math.round(Number(o.n) || 28);
    if (n < 21 || n > 45) n = 28;
    var regl = o.regl || 5, once = o.once || 4;
    var teslimGoster = o.teslim !== false;
    var cx = 300, cy = 300, R = 226;
    var adim = 360 / n;
    function aci(i) { return (-90 + (i - 1) * adim) * Math.PI / 180; }
    function nokta(i, r) { var a = aci(i); return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), a: a }; }
    var g = sv('g', { 'aria-hidden': 'true' }, svg);
    sv('circle', { cx: cx, cy: cy, r: R, 'class': 'h-iz' }, g);

    if (teslimGoster) {
      /* Teslim yayı: (n-2). ve (n-1). günler = sonraki başlangıçtan 3 ve 2 gün önce */
      var t1 = n - 2, t2 = n - 1, Ry = R + 24;
      var a1 = nokta(t1 - 0.4, Ry), a2 = nokta(t2 + 0.4, Ry);
      sv('path', { d: 'M ' + a1.x.toFixed(2) + ' ' + a1.y.toFixed(2) + ' A ' + Ry + ' ' + Ry + ' 0 0 1 ' + a2.x.toFixed(2) + ' ' + a2.y.toFixed(2), 'class': 'h-teslim' }, g);
      /* "PAKET KAPINDA": yayın ortasının dışında; sağ alt köşe bu noktada, yazı sol üste açılır. */
      var ty = nokta((t1 + t2) / 2, R + 48);
      var tt = sv('text', { 'text-anchor': 'end', 'class': 'h-yazi vurgu' }, g);
      sv('tspan', { x: ty.x.toFixed(1), y: (ty.y - 17).toFixed(1) }, tt, 'PAKET');
      sv('tspan', { x: ty.x.toFixed(1), dy: '1.25em' }, tt, 'KAPINDA');
    }

    for (var i = 1; i <= n; i++) {
      var p = nokta(i, R);
      var sinif = 'h-gun', r = 4.6;
      if (i <= regl) { sinif += ' regl'; r = 9.5; }
      else if (i > n - once) { sinif += ' once'; r = 7.5; }
      sv('circle', { cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: r, 'class': sinif }, g);
    }
    if (o.bugun) {
      var b = nokta(o.bugun, R);
      sv('circle', { cx: b.x.toFixed(2), cy: b.y.toFixed(2), r: 15, 'class': 'h-bugun' }, g);
    }
    /* Gün numaraları: 1 ve 7'nin katları (son 6 gün atlanır: teslim ve regl öncesi yazılarıyla çakışmasın) */
    [1, 7, 14, 21, 28, 35, 42].forEach(function (d) {
      if (d > n || (d !== 1 && d > n - 7)) return;
      var q = nokta(d, R + 34);
      sv('text', { x: q.x.toFixed(1), y: (q.y + 6).toFixed(1), 'text-anchor': 'middle', 'class': 'h-no' }, g, String(d));
    });
    /* Regl: regl noktalarının ortasının dışında, sağa açılır. */
    var ri = nokta((1 + regl) / 2, R + 30);
    sv('text', { x: ri.x.toFixed(1), y: (ri.y + 5).toFixed(1), 'text-anchor': 'start', 'class': 'h-yazi vurgu' }, g, 'REGL');
    /* Regl öncesi: ilk regl öncesi noktasının hizasında, halkanın solunda; iki satır, sola açılır.
       Sağ kenar halkanın 30 birim solunda; kısa döngüde sol kenara sığmazsa yazı halka boyunca yukarı kayar. */
    var ps = nokta(n - once + 1, R), oy = ps.y + 2, ox = 0;
    for (var k = 0; k < 60; k++) {
      var alt = oy + 16;
      ox = cx - Math.sqrt(Math.max(R * R - (alt - cy) * (alt - cy), 0)) - 30;
      if (ox - 72 >= 4) break; /* "ÖNCESİ" ≈ 72 birim; viewBox'ın sol kenarına 4 birim pay */
      oy -= 3;
    }
    var to = sv('text', { 'text-anchor': 'end', 'class': 'h-yazi' }, g);
    sv('tspan', { x: ox.toFixed(1), y: (oy - 2).toFixed(1) }, to, 'REGL');
    sv('tspan', { x: ox.toFixed(1), dy: '1.25em' }, to, 'ÖNCESİ');
  }

  /* ---------- Sepet ----------
     Kalem anahtarı: ürün kimliği ('limon-tarcin', 'deneme-kutusu') ya da
     abonelik için 'abonelik:<çeşit>' ('abonelik:orman-meyveli').
     Kayıt: localStorage[ANAHTAR] = {"v":1,"kalemler":[{"k":"limon-tarcin","n":2}, …]} */
  function anahtarCoz(anahtar) {
    var s = String(anahtar || '');
    if (s.indexOf(ABONE_ON) === 0) {
      var c = s.slice(ABONE_ON.length);
      return CESITLER.indexOf(c) >= 0 ? { tur: 'abonelik', urunId: c } : null;
    }
    return Object.prototype.hasOwnProperty.call(URUNLER, s) ? { tur: 'urun', urunId: s } : null;
  }
  function adetTemiz(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(AZAMI, n);
  }

  var kalemler = []; /* [{k, n}] ekleme sırasıyla */

  function yukle() {
    kuponKod = kuponOku();
    var temiz = [], bozuk = false;
    try {
      var ham = window.localStorage.getItem(ANAHTAR);
      if (ham) {
        var veri = JSON.parse(ham);
        if (!veri || typeof veri !== 'object' || !Array.isArray(veri.kalemler)) bozuk = true;
        else {
          var gorulen = {};
          veri.kalemler.forEach(function (x) {
            if (!x || typeof x !== 'object' || !anahtarCoz(x.k) || gorulen[x.k]) { bozuk = true; return; }
            var n = adetTemiz(x.n);
            if (n <= 0 || n !== x.n) bozuk = true;
            if (n > 0) { temiz.push({ k: x.k, n: n }); gorulen[x.k] = true; }
          });
        }
      }
    } catch (e) { bozuk = true; }
    kalemler = temiz;
    if (bozuk) kaydet();
  }
  function kaydet() {
    try {
      if (kalemler.length) window.localStorage.setItem(ANAHTAR, JSON.stringify({ v: 1, kalemler: kalemler }));
      else window.localStorage.removeItem(ANAHTAR);
    } catch (e) { /* localStorage kapalıysa sepet yalnız bu sayfada yaşar */ }
  }
  function bul(k) { for (var i = 0; i < kalemler.length; i++) if (kalemler[i].k === k) return i; return -1; }

  /* Kalemin birim fiyatı (kuruş): abonelik kalemi AYAR.abonelikFiyati, öbürleri katalog fiyatı */
  function birimFiyatBul(k) {
    var c = anahtarCoz(k);
    if (!c) return 0;
    return c.tur === 'abonelik' ? AYAR.abonelikFiyati : URUNLER[c.urunId].fiyat;
  }
  function kalemBilgi(x) {
    var c = anahtarCoz(x.k), u = URUNLER[c.urunId];
    var abone = c.tur === 'abonelik';
    var birim = birimFiyatBul(x.k);
    var alt = abone ? 'Her döngüde ' + u.gram + ' g paket'
      : (u.paketSayisi > 1 ? u.paketSayisi + ' × ' + u.gram + ' g paket' : u.gram + ' g paket');
    return {
      anahtar: x.k, tur: c.tur, urunId: u.id,
      ad: abone ? 'Abonelik · ' + u.ad : u.ad,
      urunAd: u.ad, altBaslik: alt,
      gorsel: yol(u.gorsel), sayfa: yol(abone ? 'abonelik.html' : u.sayfa),
      birimFiyat: birim, listeFiyat: abone ? u.fiyat : (u.listeFiyat || u.fiyat), adet: x.n, tutar: birim * x.n
    };
  }
  function liste() { return kalemler.map(kalemBilgi); }
  function toplamAdet() { return kalemler.reduce(function (t, x) { return t + x.n; }, 0); }
  function araToplam() { return kalemler.reduce(function (t, x) { return t + birimFiyatBul(x.k) * x.n; }, 0); }

  /* ---------- Kargo, kupon, genel toplam ----------
     kargo(): boş sepet 0 · yalnız abonelik 0 · ara toplam ≥ eşik 0 · aksi hâlde AYAR.kargoUcreti.
     Kupon sessionStorage'da (yalnız kod); indirim = tek paket ve deneme kutusu kalemlerinin (abonelik dışı)
     toplamının %10'u. Abonelik kalemi zaten %15 indirimli olduğundan kupon ona uygulanmaz. */
  var KUPON_ANAHTAR = 'period-kupon-v1';
  function yalnizAbonelik() { return kalemler.length > 0 && kalemler.every(function (x) { return anahtarCoz(x.k).tur === 'abonelik'; }); }
  function kargoDurumu() {
    var ara = araToplam();
    var esik = AYAR.ucretsizKargoEsigi;
    var d = { ucret: AYAR.kargoUcreti, esik: esik, araToplam: ara, kalan: Math.max(0, esik - ara), oran: Math.min(1, ara / esik), neden: 'ucretli' };
    if (!kalemler.length) { d.ucret = 0; d.neden = 'bos'; d.oran = 0; }
    else if (yalnizAbonelik()) { d.ucret = 0; d.neden = 'abonelik'; d.kalan = 0; d.oran = 1; }
    else if (ara >= esik) { d.ucret = 0; d.neden = 'esik'; d.kalan = 0; d.oran = 1; }
    return d;
  }
  function kargo() { return kargoDurumu().ucret; }
  function kuponOku() {
    try { var k = window.sessionStorage.getItem(KUPON_ANAHTAR); return k === AYAR.kuponKodu ? k : null; } catch (e) { return null; }
  }
  var kuponKod = null;
  function kuponAktif() { return kuponKod; }
  function kuponYaz() {
    try { if (kuponKod) window.sessionStorage.setItem(KUPON_ANAHTAR, kuponKod); else window.sessionStorage.removeItem(KUPON_ANAHTAR); } catch (e) { /* kapalıysa yalnız bu sayfada */ }
  }
  /* uygula(kod) → { gecerli, kod, mesaj } */
  function kuponUygula(kod) {
    var k = String(kod || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!k) return { gecerli: false, kod: null, mesaj: 'İndirim kodunu yaz.' };
    if (k !== AYAR.kuponKodu) return { gecerli: false, kod: null, mesaj: 'Bu indirim kodu geçerli değil.' };
    kuponKod = k; kuponYaz();
    bildir('kupon', null, true);
    var oran = '%' + Math.round(AYAR.kuponOrani * 100);
    if (yalnizAbonelik()) return { gecerli: true, kod: k, mesaj: k + ' kaydedildi. Abonelik zaten %' + Math.round(AYAR.abonelikIndirimOrani * 100) +
      ' indirimli olduğu için kod abonelik kalemine uygulanmaz; sepetine tek paket ya da deneme kutusu eklersen onlara ' + oran + ' indirim uygulanır.' };
    return { gecerli: true, kod: k, mesaj: k + ' uygulandı: tek paket ve deneme kutusu kalemlerine ' + oran + ' indirim' +
      (kalemler.some(function (x) { return anahtarCoz(x.k).tur === 'abonelik'; }) ? ' (abonelik kalemine uygulanmaz).' : '.') };
  }
  function kuponKaldir() {
    var vardi = !!kuponKod;
    kuponKod = null; kuponYaz();
    if (vardi) bildir('kupon', null, true);
    return vardi;
  }
  /* Kuponun uygulandığı tutar: abonelik dışı kalemler (tek paket, deneme kutusu) */
  function indirimMatrahi() {
    return kalemler.reduce(function (t, x) { return anahtarCoz(x.k).tur === 'abonelik' ? t : t + birimFiyatBul(x.k) * x.n; }, 0);
  }
  function indirim() { return kuponKod && kalemler.length ? Math.round(indirimMatrahi() * AYAR.kuponOrani) : 0; }
  function genelToplam() { return araToplam() - indirim() + kargo(); }

  function bildir(neden, anahtar, kaydetme) {
    if (!kaydetme) kaydet();
    var detay = { neden: neden, anahtar: anahtar || null, liste: liste(), adet: toplamAdet(), araToplam: araToplam(),
                  indirim: indirim(), kargo: kargo(), genelToplam: genelToplam(), kupon: kuponKod };
    var olay;
    try { olay = new CustomEvent('period:sepet', { detail: detay }); }
    catch (e) { olay = document.createEvent('CustomEvent'); olay.initCustomEvent('period:sepet', false, false, detay); }
    document.dispatchEvent(olay);
  }

  /* ekle(id, adet=1): var olan kaleme ekler; dönüş yeni adet ya da 0 (geçersiz kimlik) */
  function ekle(id, adet) {
    if (!anahtarCoz(id)) return 0;
    var n = adet == null ? 1 : adetTemiz(adet);
    if (n <= 0) return 0;
    var i = bul(id);
    if (i < 0) { kalemler.push({ k: id, n: Math.min(AZAMI, n) }); i = kalemler.length - 1; }
    else kalemler[i].n = Math.min(AZAMI, kalemler[i].n + n);
    bildir('ekle', id);
    return kalemler[i].n;
  }
  function adetAyarla(id, adet) {
    if (!anahtarCoz(id)) return 0;
    var n = adetTemiz(adet), i = bul(id);
    if (n <= 0) { if (i >= 0) { kalemler.splice(i, 1); bildir('cikar', id); } return 0; }
    if (i < 0) kalemler.push({ k: id, n: n }); else kalemler[i].n = n;
    bildir('adet', id);
    return n;
  }
  function cikar(id) {
    var i = bul(id);
    if (i < 0) return false;
    kalemler.splice(i, 1);
    bildir('cikar', id);
    return true;
  }
  function temizle() { kalemler = []; bildir('temizle', null); }
  function adetBul(id) { var i = bul(id); return i < 0 ? 0 : kalemler[i].n; }
  function abonelikEkle(cesitId, adet) {
    if (CESITLER.indexOf(cesitId) < 0) return 0;
    return ekle(ABONE_ON + cesitId, adet);
  }

  /* ---------- Sipariş (yalnız sessionStorage; KART VERİSİ YAZILMAZ) ----------
     olustur({ ad, il }) → sipariş kaydı ya da null (boş sepet). Yalnız şu alanlar yazılır:
     no, kalemler, araToplam, indirim, kupon, kargo, genelToplam, teslimat { ad, il }.
     Teslimat nesnesindeki öbür alanlar (adres, telefon, kart…) yok sayılır. Sepet ve kupon temizlenir. */
  var SIPARIS_ANAHTAR = 'period-siparis-v1';
  function siparisNo() {
    var n;
    try { var a = new Uint32Array(1); window.crypto.getRandomValues(a); n = a[0] % 900000 + 100000; }
    catch (e) { n = Math.floor(Math.random() * 900000) + 100000; }
    return 'PRD-' + n;
  }
  function siparisZenginlestir(k) {
    k.kalemler.forEach(function (x) {
      var u = URUNLER[x.urunId];
      x.gorsel = u ? yol(u.gorsel) : '';
      x.sayfa = u ? yol(x.tur === 'abonelik' ? 'abonelik.html' : u.sayfa) : '';
    });
    k.abonelikVar = k.kalemler.some(function (x) { return x.tur === 'abonelik'; });
    return k;
  }
  function siparisOlustur(teslimat) {
    if (!kalemler.length) return null;
    teslimat = teslimat || {};
    var kayit = {
      v: 1, no: siparisNo(),
      kalemler: liste().map(function (x) {
        return { anahtar: x.anahtar, tur: x.tur, urunId: x.urunId, ad: x.ad, urunAd: x.urunAd, altBaslik: x.altBaslik,
                 birimFiyat: x.birimFiyat, adet: x.adet, tutar: x.tutar };
      }),
      araToplam: araToplam(), indirim: indirim(), kupon: kuponKod, kargo: kargo(), genelToplam: genelToplam(),
      teslimat: { ad: String(teslimat.ad || '').trim().slice(0, 80), il: String(teslimat.il || '').trim().slice(0, 40) }
    };
    try { window.sessionStorage.setItem(SIPARIS_ANAHTAR, JSON.stringify(kayit)); } catch (e) { /* kapalıysa onay sayfası "sipariş yok" der */ }
    kuponKod = null; kuponYaz();
    temizle();
    return siparisZenginlestir(JSON.parse(JSON.stringify(kayit)));
  }
  /* son() → bu sekmedeki son sipariş ya da null; bozuk kayıt atılır */
  function siparisSon() {
    var k;
    try { k = JSON.parse(window.sessionStorage.getItem(SIPARIS_ANAHTAR) || 'null'); } catch (e) { k = null; }
    if (!k) return null;
    var gecerli = k && k.v === 1 && /^PRD-\d{6}$/.test(k.no) && Array.isArray(k.kalemler) && k.kalemler.length &&
      k.kalemler.every(function (x) { return x && URUNLER[x.urunId] && x.adet > 0; }) &&
      [k.araToplam, k.indirim, k.kargo, k.genelToplam].every(function (n) { return typeof n === 'number' && isFinite(n); });
    if (!gecerli) { try { window.sessionStorage.removeItem(SIPARIS_ANAHTAR); } catch (e) { /* */ } return null; }
    return siparisZenginlestir(k);
  }

  /* Başka sekmede değişirse bu sekme de güncellensin */
  window.addEventListener('storage', function (e) {
    if (e.key !== ANAHTAR) return;
    yukle();
    bildir('disaridan', null, true);
  });

  /* ---------- Arayüz yardımcıları ---------- */
  function $(s, k) { return (k || document).querySelector(s); }
  function $$(s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); }
  function el(etiket, sinif, metin) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin != null) e.textContent = metin;
    return e;
  }
  /* Ekran okuyucuya kısa duyuru (#duyuru canlı bölgesi) */
  function duyur(metin) {
    var d = document.getElementById('duyuru');
    if (!d) return;
    d.textContent = '';
    window.setTimeout(function () { d.textContent = metin; }, 30);
  }

  /* Başlık rozeti */
  function rozetGuncelle(zipla) {
    var adet = toplamAdet();
    $$('[data-sepet-rozet]').forEach(function (r) {
      r.textContent = String(adet);
      if (zipla) { r.classList.remove('zipla'); void r.offsetWidth; r.classList.add('zipla'); }
    });
    $$('[data-sepet-ac]').forEach(function (b) { b.setAttribute('aria-label', 'Sepet, ' + adet + ' ürün'); });
  }

  /* ---------- Sepet çekmecesi ---------- */
  var cekmece, perde, cekmeceListe, donusOdak = null;
  function cekmeceAcik() { return !!(cekmece && !cekmece.hidden); }
  function cekmeceAc(tetik) {
    if (!cekmece) return;
    donusOdak = tetik || document.activeElement;
    cekmeceCiz();
    cekmece.hidden = false; if (perde) perde.hidden = false;
    $$('[data-sepet-ac]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    document.body.style.overflow = 'hidden';
    var k = $('[data-sepet-kapat]', cekmece); if (k) k.focus();
  }
  function cekmeceKapat() {
    if (!cekmeceAcik()) return;
    cekmece.hidden = true; if (perde) perde.hidden = true;
    $$('[data-sepet-ac]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    document.body.style.overflow = '';
    var hedef = donusOdak && donusOdak.focus && document.contains(donusOdak) ? donusOdak : $('[data-sepet-ac]');
    if (hedef) hedef.focus();
  }

  /* Sepet satırlarını çizer. Çekmece ve sepet sayfası aynı işlevi kullanır:
     kap içinde data-islem="artir|azalt|kaldir" data-anahtar="…" düğmeleri oluşur. */
  function satirlarCiz(kap, secenek) {
    secenek = secenek || {};
    var odak = document.activeElement;
    var odakKap = odak && kap.contains(odak);
    var odakAnahtar = odakKap ? odak.getAttribute('data-anahtar') : null;
    var odakIslem = odakKap ? odak.getAttribute('data-islem') : null;
    kap.textContent = '';
    var l = liste();
    if (!l.length) {
      var bos = el('div', 'bos');
      bos.appendChild(el('p', null, 'Sepetin şimdilik boş.'));
      var git = el('a', 'dugme ikincil', 'Çeşitlere göz at');
      git.href = yol('index.html#cesitler');
      git.addEventListener('click', function () { cekmeceKapat(); });
      bos.appendChild(git);
      kap.appendChild(bos);
    } else {
      var ul = el('ul', 'sepet-liste');
      l.forEach(function (x) {
        var li = el('li', 'sepet-satir');
        var img = document.createElement('img');
        img.src = x.gorsel; img.alt = ''; img.width = 64; img.height = 64;
        li.appendChild(img);
        var orta = el('div');
        if (x.tur === 'abonelik') orta.appendChild(el('span', 'ss-tur', 'Abonelik'));
        var ad = el('p', 'ss-ad'); var a = el('a', null, x.tur === 'abonelik' ? x.urunAd : x.ad); a.href = x.sayfa; ad.appendChild(a);
        orta.appendChild(ad);
        orta.appendChild(el('p', 'ss-alt', x.altBaslik + ' · ' + tl(x.birimFiyat)));
        var kutu = el('div', 'adet');
        kutu.setAttribute('role', 'group'); kutu.setAttribute('aria-label', x.ad + ' adedi');
        var eksi = el('button', null, '−');
        eksi.type = 'button'; eksi.setAttribute('data-anahtar', x.anahtar); eksi.setAttribute('data-islem', 'azalt');
        eksi.setAttribute('aria-label', x.ad + ', bir azalt');
        var cikti = el('output', null, String(x.adet)); cikti.setAttribute('aria-label', 'Adet: ' + x.adet);
        var arti = el('button', null, '+');
        arti.type = 'button'; arti.setAttribute('data-anahtar', x.anahtar); arti.setAttribute('data-islem', 'artir');
        arti.setAttribute('aria-label', x.ad + ', bir artır');
        if (x.adet >= AZAMI) arti.disabled = true;
        kutu.appendChild(eksi); kutu.appendChild(cikti); kutu.appendChild(arti);
        orta.appendChild(kutu);
        li.appendChild(orta);
        var sag = el('div', 'ss-sag');
        sag.appendChild(el('span', 'ss-tutar', tl(x.tutar)));
        var sil = el('button', 'metin-dugme', 'Kaldır');
        sil.type = 'button'; sil.setAttribute('data-anahtar', x.anahtar); sil.setAttribute('data-islem', 'kaldir');
        sil.setAttribute('aria-label', x.ad + ', sepetten kaldır');
        sag.appendChild(sil);
        li.appendChild(sag);
        ul.appendChild(li);
      });
      kap.appendChild(ul);
    }
    if (odakKap) {
      var yeni = odakAnahtar && odakIslem ? $('[data-anahtar="' + odakAnahtar + '"][data-islem="' + odakIslem + '"]', kap) : null;
      if (yeni && !yeni.disabled) yeni.focus();
      else {
        var ilk = $('button:not([disabled]), a[href]', kap);
        if (ilk) ilk.focus(); else if (secenek.yedekOdak) secenek.yedekOdak.focus();
      }
    }
  }
  /* data-islem düğmelerini dinler (bir kez bağlanır) */
  function satirIslemBagla(kap) {
    kap.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-islem]') : null;
      if (!b || !kap.contains(b)) return;
      var k = b.getAttribute('data-anahtar'), islem = b.getAttribute('data-islem');
      var c = anahtarCoz(k); if (!c) return;
      var ad = kalemBilgi({ k: k, n: 1 }).ad;
      if (islem === 'artir') { var y = adetAyarla(k, adetBul(k) + 1); duyur(ad + ': ' + y + ' adet.'); }
      else if (islem === 'azalt') {
        var z = adetAyarla(k, adetBul(k) - 1);
        duyur(z ? ad + ': ' + z + ' adet.' : ad + ' sepetten çıkarıldı.');
      } else if (islem === 'kaldir') { cikar(k); duyur(ad + ' sepetten çıkarıldı.'); }
    });
  }

  /* Ücretsiz kargo çubuğu: kap içeriğini yeniden yazar. Stil period.css § 17: .kargo-ileti, .kargo-iz, .kargo-dolu
     (doluluk oranı --oran değişkeniyle verilir). */
  function kargoCubugu(kap) {
    if (!kap) return;
    var d = kargoDurumu();
    kap.textContent = '';
    kap.setAttribute('data-kargo-durum', d.neden);
    if (d.neden === 'bos') return;
    var p = el('p', 'kargo-ileti');
    if (d.neden === 'abonelik') p.textContent = 'Abonelikte kargo ücretsiz.';
    else if (d.neden === 'esik') p.textContent = 'Kargo ücretsiz.';
    else {
      p.appendChild(document.createTextNode('Ücretsiz kargo için '));
      p.appendChild(el('strong', null, tl(d.kalan)));
      p.appendChild(document.createTextNode(' kaldı (' + tl(d.esik) + ' ve üzeri).'));
    }
    kap.appendChild(p);
    var iz = el('div', 'kargo-iz'); iz.setAttribute('aria-hidden', 'true');
    var dol = el('div', 'kargo-dolu'); dol.style.setProperty('--oran', Math.round(d.oran * 100) + '%');
    iz.appendChild(dol); kap.appendChild(iz);
  }
  /* Çekmece: ara toplamın altına indirim, kargo, kargo çubuğu ve toplam satırları (JS üretir) */
  function hesapSatir(ad, deger, buyuk) {
    var s = el('div', buyuk ? 'hesap-satir hesap-toplam' : 'hesap-satir');
    s.appendChild(el('span', null, ad)); s.appendChild(el('span', null, deger));
    return s;
  }
  function cekmeceHesapCiz(alt) {
    var h = $('[data-cekmece-hesap]', alt);
    if (!h) {
      h = el('div', 'cekmece-hesap'); h.setAttribute('data-cekmece-hesap', '');
      var at = $('.ara-toplam', alt);
      if (at) at.parentNode.insertBefore(h, at.nextSibling);
      else alt.insertBefore(h, alt.firstChild);
    }
    h.textContent = '';
    if (indirim()) h.appendChild(hesapSatir('İndirim (' + kuponKod + ')', '−' + tl(indirim())));
    var k = kargo();
    h.appendChild(hesapSatir('Kargo', k ? tl(k) : 'Ücretsiz'));
    var cub = el('div', 'cekmece-kargo'); kargoCubugu(cub); h.appendChild(cub);
    h.appendChild(hesapSatir('Toplam', tl(genelToplam()), true));
  }
  function cekmeceCiz() {
    if (!cekmece) return;
    if (cekmeceListe) satirlarCiz(cekmeceListe, { yedekOdak: $('[data-sepet-kapat]', cekmece) });
    var adet = toplamAdet();
    $$('[data-sepet-ara-toplam]').forEach(function (s) { s.textContent = tl(araToplam()); });
    var alt = $('.cekmece-alt', cekmece);
    if (alt) { alt.hidden = adet === 0; if (adet) cekmeceHesapCiz(alt); }
  }

  /* ---------- Ödemeye geçiş ----------
     Geriye uyum: eski odemeDiyalogu() / data-odeme-diyalog artık ödeme sayfasına götürür
     (gerçek akış: Teslimat → Ödeme → Onay). */
  function odemeDiyalogu() { window.location.href = yol('odeme.html'); }

  /* ---------- Form yardımcısı (ağ isteği yapmaz) ----------
     formBagla(form, { tamam: function(veri, form){}, dogrula: function(form){ return [{alan, mesaj}] } })
     - Tarayıcının kısıtlarını (required, type=email, pattern, minlength…) Türkçe iletiyle denetler.
     - Hata iletisi alanın aria-describedby'ındaki ilk .alan-hata öğesine ya da #<id>-hata'ya yazılır.
     - Geçerliyse tamam(veri) çağrılır; yoksa form[data-tamam="#seçici"] gizlenip o öğe gösterilir.
     - Hiçbir koşulda ağ isteği yapılmaz. */
  function hataIletisi(g) {
    var v = g.validity;
    if (g.getAttribute('data-hata-iletisi') && !v.valid && !v.valueMissing) return g.getAttribute('data-hata-iletisi');
    if (v.valueMissing) return g.type === 'checkbox' ? 'Devam etmek için bu kutuyu işaretle.' : 'Bu alan gerekli.';
    if (v.typeMismatch && g.type === 'email') return 'Geçerli bir e-posta adresi yaz.';
    if (v.typeMismatch) return 'Geçerli bir değer yaz.';
    if (v.tooShort) return 'En az ' + g.minLength + ' karakter olmalı.';
    if (v.tooLong) return 'En çok ' + g.maxLength + ' karakter olabilir.';
    if (v.rangeUnderflow) return 'En az ' + g.min + ' olmalı.';
    if (v.rangeOverflow) return 'En çok ' + g.max + ' olabilir.';
    if (v.patternMismatch) return g.title || 'Biçim uygun değil.';
    if (v.customError) return g.validationMessage;
    return 'Bu alanı kontrol et.';
  }
  function hataYeri(g) {
    var ids = (g.getAttribute('aria-describedby') || '').split(/\s+/);
    for (var i = 0; i < ids.length; i++) {
      var x = ids[i] && document.getElementById(ids[i]);
      if (x && (x.classList.contains('alan-hata') || x.classList.contains('hata'))) return x;
    }
    return g.id ? document.getElementById(g.id + '-hata') : null;
  }
  function epostaGecerli(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }
  function formBagla(form, secenek) {
    if (!form || form.__periodForm) return;
    form.__periodForm = true;
    secenek = secenek || {};
    form.setAttribute('novalidate', '');
    var alanlar = function () { return $$('input, select, textarea', form).filter(function (g) { return g.name || g.id; }); };
    function temizleAlan(g) { g.removeAttribute('aria-invalid'); var h = hataYeri(g); if (h) h.textContent = ''; }
    alanlar().forEach(function (g) {
      g.addEventListener(g.type === 'checkbox' || g.tagName === 'SELECT' ? 'change' : 'input', function () { temizleAlan(g); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var hatalar = [];
      alanlar().forEach(function (g) {
        temizleAlan(g);
        if (g.type === 'email' && g.value && !epostaGecerli(g.value)) { hatalar.push({ alan: g, mesaj: 'Geçerli bir e-posta adresi yaz.' }); return; }
        if (g.willValidate && !g.checkValidity()) hatalar.push({ alan: g, mesaj: hataIletisi(g) });
      });
      if (typeof secenek.dogrula === 'function') hatalar = hatalar.concat(secenek.dogrula(form) || []);
      if (hatalar.length) {
        hatalar.forEach(function (h) {
          h.alan.setAttribute('aria-invalid', 'true');
          var yer = hataYeri(h.alan); if (yer && !yer.textContent) yer.textContent = h.mesaj;
        });
        hatalar[0].alan.focus();
        duyur(hatalar.length === 1 ? 'Bir alanda hata var.' : hatalar.length + ' alanda hata var.');
        return;
      }
      var veri = {};
      alanlar().forEach(function (g) {
        var ad = g.name || g.id;
        if (g.type === 'radio') { if (g.checked) veri[ad] = g.value; }
        else if (g.type === 'checkbox') veri[ad] = g.checked;
        else veri[ad] = g.value;
      });
      if (typeof secenek.tamam === 'function') { secenek.tamam(veri, form); return; }
      var hedef = form.getAttribute('data-tamam') ? $(form.getAttribute('data-tamam')) : null;
      form.reset();
      if (hedef) { form.hidden = true; hedef.hidden = false; if (!hedef.hasAttribute('tabindex')) hedef.setAttribute('tabindex', '-1'); hedef.focus(); }
      else duyur('Teşekkürler.');
    });
  }

  /* ---------- Döngü planlayıcı bağlayıcı ----------
     <form data-planlayici> içinde:
       input[data-p-tarih] (type=date), input[data-p-uzunluk] (type=number),
       [data-p-hata], [data-p-sonraki], [data-p-teslim], [data-p-bugun], [data-p-ek]
     İsteğe bağlı: data-p-halka="#svg-id", data-p-sayi="#id", data-p-yazi="#id", data-p-halka-baslik="#title-id"
     Tarih saklanmaz; yalnız sayfa içinde hesaplanır. */
  function planlayiciBagla(form) {
    if (!form || form.__periodPlan) return;
    form.__periodPlan = true;
    form.setAttribute('novalidate', '');
    var tarih = $('[data-p-tarih]', form), uz = $('[data-p-uzunluk]', form);
    if (!tarih || !uz) return;
    function ic(s) { return $(s, form); }
    function dis(nit) { var s = form.getAttribute(nit); return s ? $(s) : null; }
    var hataEl = ic('[data-p-hata]'), sSonraki = ic('[data-p-sonraki]'), sTeslim = ic('[data-p-teslim]'),
        sBugun = ic('[data-p-bugun]'), sEk = ic('[data-p-ek]');
    var svg = dis('data-p-halka'), mSayi = dis('data-p-sayi'), mYazi = dis('data-p-yazi'), hBaslik = dis('data-p-halka-baslik');
    var ilkBaslik = hBaslik ? hBaslik.textContent : '';
    var b = bugun();
    tarih.max = isoYaz(b);
    tarih.min = isoYaz(gunEkle(b, -365));
    function yaz(e, m) { if (e) e.textContent = m; }
    function temiz(n) {
      yaz(sSonraki, '—'); yaz(sTeslim, '—'); yaz(sBugun, '—'); yaz(sEk, '');
      var gecerli = isFinite(n) && n >= 21 && n <= 45 && Math.floor(n) === n;
      yaz(mSayi, gecerli ? String(n) : '—'); yaz(mYazi, 'günlük döngü');
      if (hBaslik) hBaslik.textContent = ilkBaslik;
      if (svg) halkaCiz(svg, { n: gecerli ? n : 28, bugun: null });
    }
    function hesapla(goster) {
      var nHam = uz.value.trim(), n = nHam === '' ? NaN : Number(nHam);
      var r = donguHesapla(tarih.value, n, bugun());
      if (r.hata) {
        temiz(n);
        var m = '';
        if (r.hata === 'uzunluk') m = 'Döngü uzunluğu 21 ile 45 gün arasında tam sayı olmalı.';
        else if (r.hata === 'gelecek') m = 'Son başlangıç tarihi bugünden sonra olamaz.';
        else if (r.hata === 'tarih-yok' && goster) m = 'Lütfen son regl başlangıç tarihini gir.';
        yaz(hataEl, m);
        tarih.setAttribute('aria-invalid', r.hata === 'gelecek' || (r.hata === 'tarih-yok' && goster) ? 'true' : 'false');
        uz.setAttribute('aria-invalid', r.hata === 'uzunluk' ? 'true' : 'false');
        return r;
      }
      yaz(hataEl, ''); tarih.setAttribute('aria-invalid', 'false'); uz.setAttribute('aria-invalid', 'false');
      yaz(sSonraki, tarihYaz(r.sonraki, true));
      yaz(sTeslim, aralikYaz(r.teslimBas, r.teslimSon));
      yaz(sBugun, 'Döngünün ' + r.donguGunu + '. günü (tahmini)');
      var ek = [];
      if (r.gecti) ek.push('Bu döngü için önerilen teslim günleri geçti ya da çok yakın; ilk paket bir sonraki döngüde: ' + aralikYaz(r.ilkTeslimBas, r.ilkTeslimSon) + '.');
      if (r.eski) ek.push('Girdiğin tarih 90 günden eski; tahmin daha az güvenilir olabilir.');
      yaz(sEk, ek.join(' '));
      if (mSayi) mSayi.textContent = r.kalan === 0 ? 'Bugün' : String(r.kalan);
      yaz(mYazi, r.kalan === 0 ? 'tahmini başlangıç bugün' : 'gün kaldı · tahmini başlangıca');
      if (svg) halkaCiz(svg, { n: n, bugun: r.donguGunu });
      if (hBaslik) hBaslik.textContent = n + ' günlük döngü halkası; bugün döngünün ' + r.donguGunu + '. günü. Sonraki tahmini başlangıç ' +
        tarihYaz(r.sonraki, false) + '; paket ' + aralikYaz(r.teslimBas, r.teslimSon) + ' arasında kapında.';
      form.dispatchEvent(new CustomEvent('period:dongu', { bubbles: true, detail: r }));
      return r;
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); hesapla(true); });
    tarih.addEventListener('change', function () { hesapla(false); });
    uz.addEventListener('input', function () { hesapla(false); });
    temiz(Number(uz.value) || 28);
    form.__periodHesapla = hesapla;
  }

  /* ---------- Otomatik bağlamalar ---------- */
  function ekleDugmesi(b) {
    var id = b.getAttribute('data-sepete-ekle');
    var adet = 1;
    var girdiSec = b.getAttribute('data-adet-girdi');
    if (girdiSec) { var g = $(girdiSec); if (g) adet = adetTemiz(g.value) || 1; }
    var y = ekle(id, adet);
    if (!y) return;
    var bilgi = kalemBilgi({ k: id, n: y });
    duyur(bilgi.ad + ' sepete eklendi. Sepette ' + toplamAdet() + ' ürün var.');
    geriBildirim(b);
    if (b.hasAttribute('data-cekmece-ac')) cekmeceAc(b);
  }
  function geriBildirim(b) {
    if (b.__ilkMetin == null) b.__ilkMetin = b.innerHTML;
    b.textContent = 'Eklendi ✓';
    window.clearTimeout(b.__zaman);
    b.__zaman = window.setTimeout(function () { b.innerHTML = b.__ilkMetin; }, 1600);
  }
  function abonelikDugmesi(b) {
    var cesit = b.getAttribute('data-abonelik-ekle');
    if (!cesit) {
      var kap = b.closest('[data-abonelik]') || document;
      var secili = $('input[name="abonelik-cesit"]:checked', kap);
      cesit = secili ? secili.value : '';
    }
    var y = abonelikEkle(cesit, 1);
    if (!y) { duyur('Lütfen bir çeşit seç.'); return; }
    duyur('Abonelik · ' + URUNLER[cesit].ad + ' sepete eklendi.');
    geriBildirim(b);
    if (!b.hasAttribute('data-cekmece-acma')) cekmeceAc(b);
  }

  function adetSeciciBagla(kap) {
    if (!kap || kap.__periodAdet) return;
    kap.__periodAdet = true;
    var g = $('input', kap), eksi = $('[data-adet-azalt]', kap), arti = $('[data-adet-artir]', kap);
    if (!g) return;
    var min = Number(g.min) || 1, max = Number(g.max) || AZAMI;
    function ayarla(n) {
      n = Math.max(min, Math.min(max, Math.floor(Number(n)) || min));
      g.value = String(n);
      if (eksi) eksi.disabled = n <= min;
      if (arti) arti.disabled = n >= max;
    }
    if (eksi) eksi.addEventListener('click', function () { ayarla(Number(g.value) - 1); });
    if (arti) arti.addEventListener('click', function () { ayarla(Number(g.value) + 1); });
    g.addEventListener('change', function () { ayarla(g.value); });
    ayarla(g.value);
  }

  function menuBagla() {
    var menu = document.getElementById('ana-menu');
    var dugme = $('[data-menu-ac]');
    /* Bulunduğun sayfanın menü bağlantısı */
    if (menu) {
      var burasi = location.href.split('#')[0].split('?')[0];
      $$('a[href]', menu).forEach(function (a) {
        if (a.getAttribute('href').indexOf('#') >= 0) return;
        if (a.href.split('#')[0].split('?')[0] === burasi) a.setAttribute('aria-current', 'page');
      });
    }
    if (!menu || !dugme) return;
    function kapat() { menu.classList.remove('acik'); dugme.setAttribute('aria-expanded', 'false'); }
    dugme.addEventListener('click', function () {
      var acik = menu.classList.toggle('acik');
      dugme.setAttribute('aria-expanded', acik ? 'true' : 'false');
      if (acik) { var a = $('a', menu); if (a) a.focus(); }
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', kapat); });
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && menu.classList.contains('acik') && !cekmeceAcik()) { kapat(); dugme.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('acik') && !menu.contains(e.target) && !dugme.contains(e.target)) kapat();
    });
  }

  function cekmeceBagla() {
    cekmece = document.getElementById('sepet-cekmece');
    perde = document.getElementById('sepet-perde');
    if (!cekmece) return;
    cekmeceListe = $('[data-sepet-liste]', cekmece);
    if (cekmeceListe) satirIslemBagla(cekmeceListe);
    $$('[data-sepet-ac]').forEach(function (b) { b.addEventListener('click', function () { cekmeceAc(b); }); });
    $$('[data-sepet-kapat]', cekmece).forEach(function (b) { b.addEventListener('click', cekmeceKapat); });
    if (perde) perde.addEventListener('click', cekmeceKapat);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      if (cekmeceAcik()) cekmeceKapat();
    });
    /* Odak tuzağı */
    cekmece.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var odaklanir = $$('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])', cekmece)
        .filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!odaklanir.length) return;
      var ilk = odaklanir[0], son = odaklanir[odaklanir.length - 1];
      if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    });
  }

  function seritBagla() {
    $$('[data-serit-dur]').forEach(function (b) {
      var serit = b.closest('.serit'); if (!serit) return;
      b.addEventListener('click', function () {
        var durdu = serit.classList.toggle('durdu');
        b.setAttribute('aria-pressed', durdu ? 'true' : 'false');
        b.textContent = durdu ? 'Oynat' : 'Durdur';
      });
    });
  }

  function baslat() {
    yukle();
    menuBagla();
    cekmeceBagla();
    seritBagla();
    /* Sepete ekle: data-sepete-ekle="kimlik" taşıyan her öğe (olay devriyle; sonradan eklenen düğmeler de çalışır) */
    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var b = e.target.closest('[data-sepete-ekle]');
      if (b) { e.preventDefault(); ekleDugmesi(b); return; }
      var a = e.target.closest('[data-abonelik-ekle]');
      if (a) { e.preventDefault(); abonelikDugmesi(a); return; }
      var o = e.target.closest('[data-odeme-diyalog]');
      if (o) { e.preventDefault(); if (!o.disabled && o.getAttribute('aria-disabled') !== 'true') odemeDiyalogu(); }
    });
    $$('[data-adet-secici]').forEach(adetSeciciBagla);
    $$('form[data-planlayici]').forEach(planlayiciBagla);
    $$('form[data-form]').forEach(function (f) { formBagla(f); });
    $$('svg[data-halka]').forEach(function (s) {
      halkaCiz(s, { n: Number(s.getAttribute('data-halka')) || 28, bugun: null });
    });
    document.addEventListener('period:sepet', function (e) {
      rozetGuncelle(e.detail && e.detail.neden === 'ekle');
      cekmeceCiz();
    });
    rozetGuncelle(false);
    cekmeceCiz();
  }

  /* ---------- Dışa açılan API ---------- */
  var PERIOD = {
    surum: '1.2.0',
    ayar: AYAR,
    kok: KOK,
    yol: yol,
    urunler: URUNLER,
    cesitler: CESITLER.slice(),
    urun: function (id) { return URUNLER[id] || null; },
    tl: tl,
    tarih: { oku: tarihOku, isoYaz: isoYaz, gunEkle: gunEkle, gunFarki: gunFarki, yaz: tarihYaz, aralikYaz: aralikYaz, bugun: bugun },
    sepet: {
      ekle: ekle, cikar: cikar, adetAyarla: adetAyarla, adet: adetBul,
      liste: liste, araToplam: araToplam, toplamAdet: toplamAdet, temizle: temizle,
      abonelikEkle: abonelikEkle, abonelikAnahtari: function (c) { return ABONE_ON + c; },
      birimFiyat: birimFiyatBul, kargo: kargo, kargoDurumu: kargoDurumu, indirim: indirim, indirimMatrahi: indirimMatrahi,
      genelToplam: genelToplam,
      azami: AZAMI, depoAnahtari: ANAHTAR
    },
    kupon: { uygula: kuponUygula, kaldir: kuponKaldir, aktif: kuponAktif },
    siparis: { olustur: siparisOlustur, son: siparisSon },
    dongu: { hesapla: donguHesapla, halkaCiz: halkaCiz, planlayiciBagla: planlayiciBagla },
    arayuz: {
      cekmeceAc: cekmeceAc, cekmeceKapat: cekmeceKapat, duyur: duyur,
      odemeDiyalogu: odemeDiyalogu, satirlarCiz: satirlarCiz, satirIslemBagla: satirIslemBagla,
      adetSeciciBagla: adetSeciciBagla, kargoCubugu: kargoCubugu
    },
    form: { bagla: formBagla, epostaGecerli: epostaGecerli }
  };
  window.PERIOD = PERIOD;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
  else baslat();
})(window, document);
