/* Карта Кольца Аннапурны — Шаг 5 (камера обзора на телефоне, мелкие значки на обзоре, без рамок-заглушек в ленте дней); Шаг 4: рельеф (чистая копия DEM в ./dem), горизонтали, трек, Google Earth, KML,
   точки data/points.json — только WebGL symbol-слои, 3 уровня зума;
   карточка полевого дневника (панель справа / bottom sheet) и лента дней трека. */
(function () {
  "use strict";

  var LANG = /(?:^|[?&])lang=en(?:&|$)/.test(location.search) ? "en" : "ru";
  var T = {
    ru: { title: "Карта Кольца Аннапурны", reset: "Всё Кольцо", earth: "Открыть в Google Earth", kml: "Скачать трек (.kml)",
          zin: "Приблизить", zout: "Отдалить", to2d: "2D", to3d: "3D", map: "Карта Кольца Аннапурны",
          err: "Карта не загрузилась. Обновите страницу или откройте её в другом браузере.",
          day: "День", kmlName: "Кольцо Аннапурны — наш трек", kmlDesc: "Весна 2027 · 30.03–15.04 · shikut.com",
          close: "Закрыть", days: "Дни трека", alt: "Высота", when: "День", chance: "Шанс", season: "Когда", facts: "Заметки",
          of5: "из 5", legend: "легенда — шанса нет, есть рассказы", km: "км", noTrack: "без пешего отрезка", offMap: "Катманду — за краем карты",
          night: "ночуем", cat: { peak: "Вершина", village: "Деревня", waterfall: "Водопад", landmark: "Место", bird: "Птица",
            flora: "Растение", fauna: "Зверь", stone: "Камень", phenomenon: "Явление" } },
    en: { title: "Annapurna Circuit map", reset: "Whole circuit", earth: "Open in Google Earth", kml: "Download track (.kml)",
          zin: "Zoom in", zout: "Zoom out", to2d: "2D", to3d: "3D", map: "Annapurna Circuit map",
          err: "The map did not load. Refresh the page or open it in another browser.",
          day: "Day", kmlName: "Annapurna Circuit — our track", kmlDesc: "Spring 2027 · 30 Mar – 15 Apr · shikut.com",
          close: "Close", days: "Trek days", alt: "Altitude", when: "Day", chance: "Chance", season: "When", facts: "Notes",
          of5: "of 5", legend: "a legend — no odds, only stories", km: "km", noTrack: "no walking section", offMap: "Kathmandu — off the map",
          night: "overnight", cat: { peak: "Peak", village: "Village", waterfall: "Waterfall", landmark: "Place", bird: "Bird",
            flora: "Plant", fauna: "Animal", stone: "Stone", phenomenon: "Moment" } }
  }[LANG];

  /* 17 дней программы — названия со страницы programma (RU/EN). place — куда вести камеру, если пешего отрезка в ring_route.json нет. */
  var DAYS = [
    { ru: "Патан", en: "Patan" }, { ru: "Тамель", en: "Thamel" }, { ru: "Покхара", en: "Pokhara", place: "v_pokhara" },
    { ru: "Дарапани", en: "Dharapani", place: "v_dharapani" }, { ru: "Чаме", en: "Chame" }, { ru: "Верхний Писанг", en: "Upper Pisang" },
    { ru: "Нгавал", en: "Ngawal" }, { ru: "Брага", en: "Braga" }, { ru: "Ледяное озеро", en: "Ice Lake" }, { ru: "Як Кхарка", en: "Yak Kharka" },
    { ru: "Торонг Педи", en: "Thorong Phedi" }, { ru: "Перевал Торонг-Ла", en: "Thorong La pass" }, { ru: "Муктинатх", en: "Muktinath", place: "v_mukti" },
    { ru: "Кагбени → Марфа", en: "Kagbeni → Marpha" }, { ru: "Татопани", en: "Tatopani", place: "v_tatopani" },
    { ru: "Покхара", en: "Pokhara", place: "v_pokhara" }, { ru: "Покхара", en: "Pokhara", place: "v_pokhara" }
  ];
  /* Вау-рейтинг v2 (Аннапурна/Система/рабочие/karta_wow): порядок важности находок сцены. 1–6 — ключевые, видны с обзора;
     7–8 — второстепенные заглушки сцены, проявляются с z 10.5 (на обзоре не налезают на ключевые и на подписи пиков). */
  var WOW = { thorong_pass: 1, gneiss: 2, monal: 3, yak: 4, yeti: 5, shaligram: 6, springs108: 7, rhododendron: 8 };
  var Z1B = 10.5, T1_LABELS = 9.6;

  document.documentElement.lang = LANG;
  document.title = T.title;
  document.getElementById("map").setAttribute("aria-label", T.map);
  Array.prototype.forEach.call(document.querySelectorAll("[data-t]"), function (el) { el.textContent = T[el.getAttribute("data-t")]; });
  document.querySelector("[data-act=zin]").setAttribute("aria-label", T.zin);
  document.querySelector("[data-act=zout]").setAttribute("aria-label", T.zout);

  var css = getComputedStyle(document.documentElement);
  function cssVar(n) { return css.getPropertyValue(n).trim(); }
  var PAPER = cssVar("--paper") || "#F4F0E6";
  var INK = cssVar("--ink") || "#1B1A18";
  var ACCENT = cssVar("--accent") || "#C8161E";
  function inkA(a) {
    var h = INK.replace("#", "");
    return "rgba(" + parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) + "," + a + ")";
  }

  var DEM_URL = new URL("./dem/{z}/{x}/{y}.png", location.href).href.replace(/%7B/g, "{").replace(/%7D/g, "}");
  var ROUTE_URL = "../programma/ring_route.json";
  /* Один «лист» карты: тайл z9 375/213. Внутри него у DEM есть все соседи (maplibre-contour читает 3×3),
     поэтому рельеф, тень и горизонтали обрываются по одной и той же границе, а весь трек внутри. */
  var DEM_BOUNDS = [83.6720, 28.3045, 84.3749, 28.9215];
  var EXAG = 1.4, PITCH3D = 50, BEARING3D = -12, DAY_PITCH = 40;

  var state = { is3d: true, route: null, bounds: null, worker: { requested: true, created: 0, error: null, fallback: false, contourTiles: 0 } };
  window.__karta = state; // для проверки в консоли

  var errEl = document.querySelector(".karta-err");
  function fail(e) { errEl.textContent = T.err; errEl.hidden = false; if (e) console.error(e); }

  if (typeof maplibregl === "undefined") { fail("maplibre-gl не загрузился"); return; }

  /* Считаем воркеры maplibre-contour: так видно, что worker:true реально завёлся. */
  if (window.Worker) {
    var NativeWorker = window.Worker;
    window.Worker = function (url, opts) {
      var w = new NativeWorker(url, opts);
      if (String(url).indexOf("blob:") === 0) {
        state.worker.created++;
        w.addEventListener("error", function (ev) { state.worker.error = (ev && ev.message) || "worker error"; });
      }
      return w;
    };
    window.Worker.prototype = NativeWorker.prototype;
  }

  /* ---------- горизонтали (maplibre-contour, worker:true) ---------- */
  var contourUrl = null;
  function makeDem(worker) {
    var ds = new mlcontour.DemSource({ url: DEM_URL, encoding: "terrarium", maxzoom: 11, worker: worker, cacheSize: 120, timeoutMs: 15000 });
    ds.setupMaplibre(maplibregl);
    return ds.contourProtocolUrl({
      thresholds: { 9: [200, 1000], 10: [200, 1000], 11: [100, 500], 12: [100, 500], 13: [50, 250], 14: [50, 250], 15: [25, 100] },
      elevationKey: "ele", levelKey: "level", contourLayer: "contours", overzoom: 0
    });
  }
  if (window.mlcontour) {
    try { contourUrl = makeDem(true); }
    catch (e) { state.worker.error = String(e); state.worker.fallback = true; try { contourUrl = makeDem(false); } catch (e2) { contourUrl = null; } }
  }

  var style = {
    version: 8,
    /* SDF-глифы шрифта сайта Jost 500, собраны локально (Аннапурна/Система/рабочие/karta_step3/make_glyphs.py) */
    glyphs: new URL("./glyphs/{fontstack}/{range}.pbf", location.href).href.replace(/%7B/g, "{").replace(/%7D/g, "}"),
    sources: {
      dem: { type: "raster-dem", tiles: [DEM_URL], tileSize: 256, encoding: "terrarium", minzoom: 9, maxzoom: 11, bounds: DEM_BOUNDS },
      hs: { type: "raster-dem", tiles: [DEM_URL], tileSize: 256, encoding: "terrarium", minzoom: 9, maxzoom: 11, bounds: DEM_BOUNDS }
    },
    layers: [
      { id: "paper", type: "background", paint: { "background-color": PAPER } },
      /* мягкий объём: палитра карандашного режима карты programma, без «пластикового» контраста */
      { id: "hill", type: "hillshade", source: "hs", paint: {
          "hillshade-exaggeration": 0.38,
          "hillshade-shadow-color": "#B3A78F",
          "hillshade-highlight-color": "#FFFDF8",
          "hillshade-accent-color": "#CEC4B0",
          "hillshade-illumination-direction": 315 } }
    ],
    terrain: { source: "dem", exaggeration: EXAG },
    sky: { "sky-color": PAPER, "horizon-color": PAPER, "fog-color": PAPER, "sky-horizon-blend": 0.7, "horizon-fog-blend": 0.9, "fog-ground-blend": 0.4, "atmosphere-blend": 0 }
  };
  if (contourUrl) {
    /* overzoom 0: горизонтали z9 строятся из DEM z9 (тайлов DEM ниже z9 нет). Векторный источник в MapLibre 5 — только 512px,
       поэтому на обзоре телефона (z≈8.4) горизонталей нет: они появляются с z9, объём до этого даёт hillshade + 3D. */
    style.sources.contours = { type: "vector", tiles: [contourUrl], minzoom: 9, maxzoom: 15, bounds: DEM_BOUNDS };
    style.layers.push({ id: "cont", type: "line", source: "contours", "source-layer": "contours",
      layout: { "line-join": "round" },
      paint: {
        "line-color": ["match", ["get", "level"], 1, inkA(0.55), inkA(0.26)],
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, ["match", ["get", "level"], 1, 0.7, 0.35], 13, ["match", ["get", "level"], 1, 1.1, 0.6]]
      } });
  }

  var map;
  try {
    map = new maplibregl.Map({
      container: "map",
      style: style,
      bounds: [[83.75, 28.45], [84.42, 28.88]],
      fitBoundsOptions: { padding: 30 },
      pitch: PITCH3D, bearing: BEARING3D,
      minZoom: 8.0, maxZoom: 14.5, maxPitch: 70,
      /* Шаг 4: рамка шире — на портретном 375×812 старая рамка не пускала камеру ниже z 8.83, и запад трека обрезался */
      maxBounds: [[82.6, 27.5], [85.4, 29.7]],
      renderWorldCopies: false,
      attributionControl: { compact: true, customAttribution: (LANG === "en" ? "Terrain" : "Рельеф") + ": Terrarium (Mapzen/AWS)" },
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      fadeDuration: 150
    });
  } catch (e) { fail(e); return; }
  state.map = map;

  map.on("error", function (e) { if (e && e.error) console.warn("[karta]", e.error.message || e.error); });
  map.on("sourcedata", function (e) { if (e.sourceId === "contours" && e.tile && e.isSourceLoaded !== undefined) state.worker.contourTiles++; });

  /* ---------- трек ---------- */
  function routeGeo(R) {
    return { type: "FeatureCollection", features: R.days.map(function (d) {
      return { type: "Feature", properties: { day: d.n }, geometry: { type: "LineString", coordinates: d.coords } };
    }) };
  }
  function boundsOf(R) {
    var b = new maplibregl.LngLatBounds();
    R.days.forEach(function (d) { d.coords.forEach(function (c) { b.extend(c); }); });
    return b;
  }
  /* Поля под кнопки и ленту дней. На узком экране (Шаг 5) поля меряются по самим кнопкам: сверху — низ столбика +/–/3D/«Всё Кольцо»,
     снизу — верх ленты дней; по бокам — запас под подписи крайних точек (Марфа, Шалиграм, Чаме), чтобы они не резались краем. */
  function pad() {
    var w = map.getContainer().clientWidth, h = map.getContainer().clientHeight;
    if (w >= 600) return { top: Math.round(h * .1), bottom: Math.round(h * .14), left: Math.round(w * .08), right: Math.round(w * .08) };
    var top = 96, bottom = 96, c = document.querySelector(".karta-ctrl"), d = document.querySelector(".kdays-row");
    if (c) top = Math.round(c.getBoundingClientRect().bottom) + 12;
    if (d && d.offsetHeight) bottom = Math.round(h - d.getBoundingClientRect().top) + 12;
    return { top: top, bottom: bottom, left: 40, right: 40 };
  }
  function addPad(a, b) { return { top: a.top + b.top, bottom: a.bottom + b.bottom, left: a.left + b.left, right: a.right + b.right }; }
  /* «Всё Кольцо»: пеший трек + западная дуга до Татопани (Джомсом, Марфа, Шалиграм у Кагбени) */
  var WEST = ["v_jomsom", "v_marpha", "v_tatopani", "shaligram"];

  var routeP = fetch(ROUTE_URL).then(function (r) { if (!r.ok) throw new Error("ring_route.json " + r.status); return r.json(); });

  map.on("load", function () {
    Promise.all([routeP, ptsP]).then(function (r) {
      var R = r[0];
      state.route = R;
      state.bounds = boundsOf(R);
      state.west = [];
      r[1].features.forEach(function (f) { if (WEST.indexOf(f.properties.id) >= 0) { state.bounds.extend(f.geometry.coordinates); state.west.push(f.geometry.coordinates); } });
      map.addSource("route", { type: "geojson", data: routeGeo(R), tolerance: 0.25 });
      /* подложка-«бумага» под пунктиром, чтобы следы читались поверх горизонталей */
      map.addLayer({ id: "route-halo", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": PAPER, "line-opacity": 0.75, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 4, 13, 7] } });
      map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": INK, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.6, 13, 2.6], "line-dasharray": [0.1, 2.2] } });
      /* выбранный день — тот же пунктир-следы, но акцентом и чуть толще */
      map.addLayer({ id: "route-day", type: "line", source: "route", filter: ["==", ["get", "day"], -1],
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": ACCENT, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 2.6, 13, 4], "line-dasharray": [0.1, 1.6] } });
      /* выбранная точка: тонкое кольцо акцентом под иконкой (геометрия, не иллюстрация). Вокруг центральной виньетки —
         по её краю, у пиков/мест/деревень — маленькое кольцо в основании */
      map.addSource("sel", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      var selR = ["interpolate", ["linear"], ["zoom"]];
      ZS.forEach(function (z, i) { selR.push(z, ["case", ["==", ["get", "anchor"], "center"], Math.round(52 / 2 * ICON[i] + 5), 5]); }); // ZS/ICON — ступени иконок (ниже)
      map.addLayer({ id: "sel", type: "circle", source: "sel", paint: { "circle-radius": selR, "circle-color": "rgba(0,0,0,0)",
        "circle-stroke-color": ACCENT, "circle-stroke-width": 1.5, "circle-pitch-alignment": "viewport" } });
      days.build(R);
      resetCam(false);
      points.start();
    }).catch(fail);
  });

  /* ---------- точки: только WebGL symbol-слои (никаких DOM-маркеров), 3 уровня зума ---------- */
  var FONT = ["jost-500"];
  var Z2 = 10.6, Z3 = 12.2;   // средний зум (tier 2) и ближний (tier 3)
  var FADE = 0.35;            // за сколько зума до порога точки начинают проявляться
  var PRELOAD = 0.5;          // ленивая подгрузка tier 2/3 начинается ещё раньше, чтобы к проявлению всё было готово
  var CENTER = { bird: 1, flora: 1, fauna: 1, stone: 1, phenomenon: 1 };
  /* размер заглушки/иконки в CSS-px: пики — горизонтальные (тип A), ориентиры и водопады — на ровном нижнем крае (B),
     птицы, флора, фауна, камни, явления — виньетка по центру (C) */
  function boxOf(cat) { return cat === "peak" ? [76, 44] : CENTER[cat] ? [52, 52] : [56, 50]; }
  /* Шаг 5: значки на общем зуме мельче (обзор телефона z ≈ 9.2, десктопа ≈ 9.4), чтобы сцена не забивала кольцо;
     с z 10.6 — прежние размеры Шага 4 */
  var ZS = [8, 9.3, Z2, Z3, 14], ICON = [0.4, 0.5, 0.8, 1, 1.2], TXT = [10, 10.5, 11.5, 12.5, 13];
  function byZoom(vals) { var e = ["interpolate", ["linear"], ["zoom"]]; ZS.forEach(function (z, i) { e.push(z, vals[i]); }); return e; }
  /* подпись под иконкой: у центральной — на половину высоты иконки ниже точки, у нижней — сразу под точкой */
  function textOffset() {
    var e = ["interpolate", ["linear"], ["zoom"]], x = 0;
    ZS.forEach(function (z, i) {
      var em = Math.round((52 / 2 * ICON[i] / TXT[i] + 0.2 + x) * 100) / 100;
      e.push(z, ["case", ["==", ["get", "anchor"], "center"], ["literal", [0, em]], ["literal", [0, 0.3 + x]]]);
    });
    return e;
  }
  function fadeFrom(z) { return ["interpolate", ["linear"], ["zoom"], z - FADE, 0, z, 1]; }
  function fadeIn(tier) { return tier === 1 ? 1 : fadeFrom(tier === 2 ? Z2 : Z3); }
  function minZ(tier) { return tier === 1 ? 0 : (tier === 2 ? Z2 : Z3) - FADE; }

  var pts = { groups: {}, loading: {}, art: [], images: { art: 0, stub: 0 }, raw: {} };
  state.points = pts;
  var ptsP = fetch("data/points.json").then(function (r) { if (!r.ok) throw new Error("points.json " + r.status); return r.json(); });
  /* art/manifest.json — список готовых WebP. Файл из списка грузится, остальное — техническая заглушка.
     Так нет 404 на каждую ещё не нарисованную иллюстрацию. */
  var artP = fetch("art/manifest.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  var fontP = document.fonts && document.fonts.load ? document.fonts.load("20px 'PT Mono'").catch(function () {}) : Promise.resolve();

  function fmtM(m) {
    var s = String(Math.round(m)).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === "en" ? "," : "\u00a0");
    return s + (LANG === "en" ? " m" : "\u00a0м");
  }
  /* слой точки: pk — пики сцены (ставятся первыми, их подписи важнее рамок заглушек), t1 — ключевые «вау»,
     t1b — второстепенные заглушки сцены (с z 10.5), v1/v2 — деревни, t2/t3 — средний и ближний зум */
  function groupOf(p) {
    var t = +p.tier;
    if (p.category === "village") return "v" + t;
    if (t === 1) return p.category === "peak" ? "pk" : (WOW[p.id] || 9) <= 6 ? "t1" : "t1b";
    return "t" + t;
  }
  function prep(f) {
    var p = f.properties, cat = p.category, t = +p.tier;
    /* symbol-sort-key: меньше — важнее. Пики — по высоте, находки сцены — по Вау-рейтингу, дальше tier, внутри tier — пики, затем находки */
    var sort = cat === "peak" && t === 1 ? 9000 - (p.elevation_m || 0) : t === 1 && WOW[p.id] ? WOW[p.id] : t * 10 + (cat === "peak" ? 0 : 1);
    return { type: "Feature", geometry: f.geometry, properties: {
      id: p.id, cat: cat, tier: t, icon: p.icon || "", grp: groupOf(p),
      img: cat === "village" ? "" : "ic-" + p.id,
      anchor: p.anchor || (CENTER[cat] ? "center" : "bottom"),
      label: (p.title && (p.title[LANG] || p.title.ru)) || p.id,
      sub: cat === "peak" && p.elevation_m ? fmtM(p.elevation_m) : "",
      sort: sort
    } };
  }

  /* Техническая заглушка (не иллюстрация): прозрачный прямоугольник, тонкая пунктирная рамка тушью и имя файла. */
  function stub(icon, cat) {
    var r = 2, b = boxOf(cat), w = b[0] * r, h = b[1] * r;
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d");
    g.strokeStyle = INK; g.lineWidth = r; g.setLineDash([3 * r, 2 * r]);
    g.strokeRect(r / 2, r / 2, w - r, h - r);
    var lines = icon.replace(/\.webp$/, "").split("_"), fs = 9 * r;
    g.font = fs + "px 'PT Mono', monospace";
    var widest = Math.max.apply(null, lines.map(function (l) { return g.measureText(l).width; }));
    fs = Math.max(5 * r, Math.min(fs, fs * (w - 6 * r) / widest, (h - 6 * r) / (lines.length * 1.15)));
    g.font = fs + "px 'PT Mono', monospace";
    g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach(function (l, i) { g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15); });
    return g.getImageData(0, 0, w, h);
  }
  function addIcon(p) {
    if (!p.img || map.hasImage(p.img)) return Promise.resolve();
    var put = function (data) { if (!map.hasImage(p.img)) map.addImage(p.img, data, { pixelRatio: 2 }); };
    if (p.icon && pts.art.indexOf(p.icon) >= 0) {
      return map.loadImage("art/" + p.icon).then(function (res) { put(res.data); pts.images.art++; })
        .catch(function () { put(stub(p.icon, p.cat)); pts.images.stub++; });
    }
    put(stub(p.icon || p.id, p.cat)); pts.images.stub++;
    return Promise.resolve();
  }

  /* порядок слоёв снизу вверх; MapLibre расставляет символы сверху вниз, поэтому верхние слои выигрывают коллизии:
     t1 — ключевые «вау» (ставятся первыми; их подписи включаются с z 9.6, чтобы на обзоре телефона подпись одной находки
     не выталкивала рамку соседней), pk — пики (рамка + обязательная подпись, важнее остальных рамок), дальше второстепенное.
     symbol-sort-key работает внутри тайла; на стыке тайлов порядок может отличаться — это поведение MapLibre. */
  var ORDER = ["t3", "t2", "v2", "v1", "t1b", "pk", "t1"];
  function beforeOf(key) {
    for (var i = ORDER.indexOf(key) + 1; i < ORDER.length; i++) if (map.getLayer("pts-" + ORDER[i])) return "pts-" + ORDER[i];
    return undefined;
  }
  var HALO = { "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 1.6, "text-halo-blur": 0.4 };
  function addLayer(key, feats, tier) {
    var src = "pts-" + key;
    map.addSource(src, { type: "geojson", data: { type: "FeatureCollection", features: feats } });
    var op = key === "t1b" ? fadeFrom(Z1B) : fadeIn(tier), L;
    var mz = key === "t1b" ? Z1B - FADE : minZ(tier);
    if (key.charAt(0) === "v") {
      L = { id: "pts-" + key, type: "symbol", source: src, minzoom: mz,
        layout: {
          "text-field": ["get", "label"], "text-font": FONT, "text-size": byZoom([9.5, 10, 10.5, 11.5, 12]),
          "text-transform": "uppercase", "text-letter-spacing": 0.12,
          "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 0.45, "text-justify": "auto",
          "text-allow-overlap": false, "text-padding": 4, "symbol-sort-key": ["get", "sort"]
        },
        paint: Object.assign({ "text-opacity": op }, HALO) };
    } else {
      L = { id: "pts-" + key, type: "symbol", source: src, minzoom: mz,
        layout: {
          "icon-image": ["get", "img"], "icon-size": byZoom(ICON), "icon-anchor": ["get", "anchor"],
          /* Шаг 4: коллизии включены и для сцены — рамки не налезают друг на друга и на подписи;
             кто важнее, решает symbol-sort-key (пики — по высоте, находки — по Вау-рейтингу) */
          "icon-allow-overlap": false, "icon-padding": key === "t1" ? 2 : 4,
          "text-field": ["case", ["==", ["get", "sub"], ""], ["get", "label"],
            ["format", ["get", "label"], {}, "\n", {}, ["get", "sub"], { "font-scale": 0.82 }]],
          "text-font": FONT, "text-size": byZoom(TXT), "text-anchor": "top", "text-offset": textOffset(),
          "text-max-width": 8, "text-line-height": 1.15, "text-padding": 4,
          /* у пиков подпись обязательна: вершина без названия не показывается */
          "text-optional": key !== "pk", "text-allow-overlap": false, "symbol-sort-key": ["get", "sort"]
        },
        paint: Object.assign({ "icon-opacity": op, "text-opacity": op }, HALO) };
      if (key === "t1") L.layout["text-field"] = ["step", ["zoom"], "", T1_LABELS, L.layout["text-field"]];
    }
    map.addLayer(L, beforeOf(key));
    state.layers.push("pts-" + key);
  }
  state.layers = [];
  function loadTier(tier) {
    if (pts.loading[tier] || !pts.all) return pts.loading[tier];
    var t0 = performance.now();
    var mine = pts.all.filter(function (f) { return f.properties.tier === tier; });
    pts.loading[tier] = Promise.all(mine.map(function (f) { return addIcon(f.properties); })).then(function () {
      var by = {};
      mine.forEach(function (f) { (by[f.properties.grp] = by[f.properties.grp] || []).push(f); });
      Object.keys(by).forEach(function (k) { addLayer(k, by[k], tier); });
      pts.groups[tier] = { layers: Object.keys(by).map(function (k) { return k + ":" + by[k].length; }).join(" "),
        ms: Math.round(performance.now() - t0), atZoom: +map.getZoom().toFixed(2) };
    });
    return pts.loading[tier];
  }
  function want() {
    var z = map.getZoom();
    if (z >= Z2 - FADE - PRELOAD) loadTier(2);
    if (z >= Z3 - FADE - PRELOAD) loadTier(3);
  }
  var points = { start: function () {
    Promise.all([ptsP, artP, fontP]).then(function (r) {
      var d = r[0];
      pts.art = Array.isArray(r[1]) ? r[1] : [];
      d.features.forEach(function (f) { pts.raw[f.properties.id] = f; });
      pts.all = d.features.filter(function (f) {
        var p = f.properties;
        return f.geometry && f.geometry.coordinates && !p.label_by; // подпись деревни, совпадающая с иконкой, не дублируется
      }).map(prep);
      /* на старте — только tier 1; tier 2/3 подгружаются, когда пользователь сам приближает карту */
      return loadTier(1).then(function () { map.on("zoom", want); want(); });
    }).catch(fail);
  } };

  /* ---------- камера и кнопки ---------- */
  /* Подгонка камеры по экранным координатам. Штатный fitBounds считает рамку без наклона: в 3D (pitch 50°) на узком экране
     край трека уезжал за экран (на 375 px — Татопани и Дарапани). Здесь камера примеряется синхронно (jumpTo до отрисовки кадра),
     по project() точек уточняются зум и центр, затем исходная камера возвращается и запускается одна плавная анимация. */
  function fitCam(coords, padding, opt) {
    opt = opt || {};
    var W = map.getContainer().clientWidth, H = map.getContainer().clientHeight;
    var pitch = opt.pitch != null ? opt.pitch : map.getPitch(), bearing = opt.bearing != null ? opt.bearing : map.getBearing();
    var aw = Math.max(40, W - padding.left - padding.right), ah = Math.max(40, H - padding.top - padding.bottom);
    var ax = padding.left + aw / 2, ay = padding.top + ah / 2;
    var b = new maplibregl.LngLatBounds(); coords.forEach(function (c) { b.extend(c); });
    var c0 = map.cameraForBounds(b, { padding: padding, bearing: bearing }) || { center: b.getCenter(), zoom: map.getZoom() };
    var saved = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
    var cam = { center: maplibregl.LngLat.convert(c0.center), zoom: Math.min(c0.zoom, opt.maxZoom || 14), pitch: pitch, bearing: bearing };
    for (var i = 0; i < 10; i++) {
      map.jumpTo(cam);
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      coords.forEach(function (c) { var q = map.project(c); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
      var s = Math.min(aw / Math.max(1, x1 - x0), ah / Math.max(1, y1 - y0));
      var dz = Math.log(s) / Math.LN2;
      var nc = map.unproject([W / 2 + (x0 + x1) / 2 - ax, H / 2 + (y0 + y1) / 2 - ay]);
      var nz = Math.max(map.getMinZoom(), Math.min(opt.maxZoom || 14, cam.zoom + dz * 0.9));
      var done = Math.abs(nz - cam.zoom) < 0.01 && Math.abs((x0 + x1) / 2 - ax) < 2 && Math.abs((y0 + y1) / 2 - ay) < 2;
      cam = { center: nc, zoom: nz, pitch: pitch, bearing: bearing };
      if (done) break;
    }
    map.jumpTo(saved);
    if (opt.dry) return cam;
    if (opt.duration) map.easeTo(Object.assign({ duration: opt.duration, essential: true }, cam));
    else map.jumpTo(cam);
    return cam;
  }
  function ringCoords() {
    var out = [];
    state.route.days.forEach(function (d) { d.coords.forEach(function (c, i) { if (i % 6 === 0 || i === d.coords.length - 1) out.push(c); }); });
    return out.concat(state.west || []);
  }
  state.fitCam = fitCam;
  /* Шаг 5. Обзор «Всё Кольцо»: кольцо вытянуто с запада на восток (≈ 70 × 40 км), а экран телефона — вертикальный.
     С севером вверху на 375 px кольцо упирается в ширину и занимает треть высоты. Поэтому в 3D камера примеряет два ракурса —
     обычный (север вверху, BEARING3D) и «с востока» (запад вверху: начало трека у Дарапани внизу, перевал и Муктинатх выше,
     Марфа у верхнего края) — и берёт тот, где кольцо крупнее. На широком экране выигрывает обычный, на телефоне — повёрнутый.
     Наклон на обзоре телефона мягче (OV_PITCH_NARROW), чтобы ближний край листа не раздувался и не вылезал за экран. */
  var OV_BEARINGS = [BEARING3D, -90], OV_PITCH_NARROW = 42, OV_GAIN = 0.25;
  function overviewCam() {
    var coords = ringCoords(), p = fitPad();
    if (!state.is3d) return fitCam(coords, p, { pitch: 0, bearing: 0, maxZoom: 11.5, dry: true });
    var W = map.getContainer().clientWidth, H = map.getContainer().clientHeight, narrow = W < 600, best = null;
    /* повёрнутый ракурс примеряется только на вертикальном экране; десктоп и альбомная ориентация — всегда север вверху */
    (H > W ? OV_BEARINGS : [BEARING3D]).forEach(function (b, i) {
      /* в повёрнутом ракурсе справа — север: подпись Муктинатха уходит вправо от точки, ей нужен запас (375 px → +14, 430 → +24;
         больше на 375 нельзя — подпись уступает рамкам перевала и Шалиграма и пропадает) */
      var pp = narrow && b === -90 ? Object.assign({}, p, { right: p.right + Math.max(0, Math.round(W * 0.18 - 53)) }) : p;
      var cam = fitCam(coords, pp, { pitch: narrow ? OV_PITCH_NARROW : PITCH3D, bearing: b, maxZoom: 11.5, dry: true });
      if (!best || cam.zoom > best.zoom + (i ? OV_GAIN : 0)) best = cam;
    });
    return best;
  }
  function resetCam(animate) {
    if (!state.route) return;
    var cam = overviewCam();
    state.overview = { zoom: +cam.zoom.toFixed(2), bearing: cam.bearing, pitch: cam.pitch };
    if (animate) map.easeTo(Object.assign({ duration: 900, essential: true }, cam));
    else map.jumpTo(cam);
  }
  state.resetCam = resetCam;
  function set3d(on) {
    state.is3d = on;
    var b = document.querySelector("[data-act=dim]");
    b.textContent = on ? T.to2d : T.to3d;
    b.setAttribute("aria-pressed", on ? "false" : "true");
    if (on) {
      map.setMaxPitch(70);
      map.setTerrain({ source: "dem", exaggeration: EXAG });
      map.dragRotate.enable(); map.touchZoomRotate.enableRotation(); map.touchPitch.enable();
      map.easeTo({ pitch: PITCH3D, bearing: map.getBearing() || BEARING3D, duration: 700 });
    } else {
      map.setTerrain(null);
      map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.touchPitch.disable();
      map.easeTo({ pitch: 0, bearing: 0, duration: 600 });
      map.once("moveend", function () { if (!state.is3d) map.setMaxPitch(0); });
    }
  }

  /* ---------- карточка полевого дневника и лента дней ---------- */
  var ZERO = { top: 0, bottom: 0, left: 0, right: 0 };
  var cardEl = document.querySelector(".kcard"), cardBody = cardEl.querySelector(".kcard-body");
  var kartaEl = document.querySelector(".karta");
  function isWide() { return window.innerWidth >= 900; }
  /* сколько места занимает открытая карточка — его камера оставляет свободным */
  function cardPad() {
    if (!state.card) return ZERO;
    if (isWide()) return { top: 0, bottom: 0, left: 0, right: cardEl.offsetWidth + 12 };
    return { top: 0, bottom: Math.max(0, sheetH() - pad().bottom + 16), left: 0, right: 0 };
  }
  function fitPad() { return addPad(pad(), cardPad()); }
  function sheetH() { return Math.round(window.innerHeight * 0.5); }

  function txt(o) { return o ? (o[LANG] || o.ru || "") : ""; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function norm(s) { return String(s).replace(/[\s\u00a0,]/g, ""); }
  function dayList(p) { return (p.days && p.days.length ? p.days : (p.day ? [p.day] : [])); }

  function earthAt(lng, lat, alt) {
    return "https://earth.google.com/web/@" + lat.toFixed(5) + "," + lng.toFixed(5) + "," + Math.round(alt) + "a,3200d,35y," +
      (((map.getBearing() % 360) + 360) % 360).toFixed(1) + "h,60t,0r";
  }

  function fillCard(f) {
    var p = f.properties, c = f.geometry.coordinates;
    cardBody.textContent = "";
    cardBody.scrollTop = 0;
    cardBody.appendChild(el("p", "kc-cat", (T.cat[p.category] || p.category) + (p.night ? " · " + T.night : "")));
    var h = el("h2", "kc-title", txt(p.title) || p.id); h.id = "kcard-title"; cardBody.appendChild(h);
    var sub = txt(p.subtitle);
    if (sub && !(p.elevation_m && norm(sub) === norm(fmtM(p.elevation_m)))) cardBody.appendChild(el("p", "kc-sub", sub));

    /* превью арта: готовый WebP из manifest или техническая заглушка с именем файла (DOM, без canvas) */
    if (p.category !== "village") {
      var fig = el("figure", "kc-art" + (p.category === "peak" ? " is-wide" : ""));
      if (p.icon && pts.art.indexOf(p.icon) >= 0) {
        var img = el("img"); img.src = "art/" + p.icon; img.alt = txt(p.title); img.decoding = "async"; fig.appendChild(img);
      } else {
        fig.classList.add("is-stub"); fig.appendChild(el("span", null, (p.icon || p.id).replace(/\.webp$/, "")));
      }
      cardBody.appendChild(fig);
    }

    var dl = el("dl", "kc-meta");
    function row(k, v, node) { var d = el("div"); d.appendChild(el("dt", null, k)); var dd = el("dd", null, node ? null : v); if (node) dd.appendChild(node); d.appendChild(dd); dl.appendChild(d); }
    if (p.elevation_m) row(T.alt, fmtM(p.elevation_m));
    var dd = dayList(p);
    if (dd.length) {
      var wrap = el("span", "kc-days");
      dd.forEach(function (n) {
        var b = el("button", "kc-day", String(n)); b.type = "button"; b.setAttribute("data-act", "day"); b.setAttribute("data-day", n);
        b.title = T.day + " " + n + " · " + DAYS[n - 1][LANG]; wrap.appendChild(b);
      });
      wrap.appendChild(el("span", "kc-dayname", DAYS[dd[0] - 1] ? DAYS[dd[0] - 1][LANG] + (dd.length > 1 ? " …" : "") : ""));
      row(T.when, null, wrap);
    }
    if (p.legend) row(T.chance, T.legend);
    else if (p.chance) {
      row(T.chance, p.chance + " " + T.of5 + (LANG === "ru" && p.chance_note ? " · " + p.chance_note : ""));
    }
    if (p.season) row(T.season, txt(p.season));
    cardBody.appendChild(dl);

    var note = txt(p.note);
    if (note) cardBody.appendChild(el("p", "kc-note", note));
    var facts = p.facts && (p.facts[LANG] && p.facts[LANG].length ? p.facts[LANG] : p.facts.ru) || [];
    if (facts.length) {
      cardBody.appendChild(el("p", "kc-h", T.facts));
      var ul = el("ul", "kc-facts");
      facts.forEach(function (s) { ul.appendChild(el("li", null, s)); });
      cardBody.appendChild(ul);
    }
    var a = el("a", "kc-earth", T.earth);
    a.href = earthAt(c[0], c[1], p.elevation_m || nearestAlt(c[0], c[1])); a.target = "_blank"; a.rel = "noopener";
    cardBody.appendChild(a);
  }

  function setSel(f) {
    var s = map.getSource("sel");
    if (!s) return;
    var p = f && f.properties, anchor = p && p.category !== "village" ? (p.anchor || (CENTER[p.category] ? "center" : "bottom")) : "bottom";
    s.setData({ type: "FeatureCollection", features: f ? [{ type: "Feature", properties: { anchor: anchor }, geometry: f.geometry }] : [] });
  }
  function openCard(id) {
    var f = pts.raw[id];
    if (!f) return;
    state.card = id;
    fillCard(f);
    cardEl.hidden = false;
    cardEl.classList.remove("is-full");
    cardEl.style.transform = "";
    kartaEl.classList.add("has-card");
    requestAnimationFrame(function () { cardEl.classList.add("is-open"); });
    setSel(f);
    /* плавный flyTo: точка встаёт в центр свободной от карточки части экрана (offset не меняет padding карты) */
    var t = +f.properties.tier, z = map.getZoom();
    var need = t === 3 ? Z3 + 0.3 : t === 2 ? Z2 + 0.3 : 10.8;
    var cp = cardPad();
    map.flyTo({ center: f.geometry.coordinates, zoom: Math.min(13.2, Math.max(z, need)),
      offset: [-cp.right / 2, -cp.bottom / 2], duration: 1100, essential: true });
    state.touched = true;
  }
  function closeCard() {
    if (!state.card) return;
    state.card = null;
    cardEl.classList.remove("is-open", "is-full");
    cardEl.style.transform = "";
    kartaEl.classList.remove("has-card");
    setSel(null);
    setTimeout(function () { if (!state.card) cardEl.hidden = true; }, 320);
  }
  state.openCard = openCard; state.closeCard = closeCard;

  /* bottom sheet: потянуть вверх — на весь экран, вниз — закрыть */
  (function () {
    var grip = cardEl.querySelector(".kcard-grip"), y0 = null, dy = 0;
    grip.addEventListener("pointerdown", function (e) { if (isWide()) return; y0 = e.clientY; dy = 0; grip.setPointerCapture(e.pointerId); cardEl.classList.add("is-drag"); });
    grip.addEventListener("pointermove", function (e) {
      if (y0 === null) return;
      dy = e.clientY - y0;
      var full = cardEl.classList.contains("is-full");
      cardEl.style.transform = "translateY(" + Math.max(full ? 0 : -window.innerHeight * 0.35, dy) + "px)";
    });
    function end() {
      if (y0 === null) return;
      y0 = null; cardEl.classList.remove("is-drag"); cardEl.style.transform = "";
      var full = cardEl.classList.contains("is-full");
      if (dy > 80) { if (full) cardEl.classList.remove("is-full"); else closeCard(); }
      else if (dy < -60) cardEl.classList.add("is-full");
      else if (Math.abs(dy) < 6) cardEl.classList.toggle("is-full");
    }
    grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
  })();

  /* клик по точке: ищем символ в небольшом квадрате вокруг пальца/курсора */
  function hit(pt) {
    var r = 6, ls = state.layers.filter(function (l) { return map.getLayer(l); });
    if (!ls.length) return null;
    var fs = map.queryRenderedFeatures([[pt.x - r, pt.y - r], [pt.x + r, pt.y + r]], { layers: ls });
    return fs.length ? fs[0].properties.id : null;
  }
  map.on("click", function (e) { var id = hit(e.point); if (id) openCard(id); else closeCard(); });
  map.on("mousemove", function (e) { map.getCanvas().style.cursor = hit(e.point) ? "pointer" : ""; });

  /* ---------- лента дней ---------- */
  var daysEl = document.querySelector(".kdays"), rowEl = daysEl.querySelector(".kdays-row"), infoEl = daysEl.querySelector(".kdays-info");
  daysEl.setAttribute("aria-label", T.days);
  function num(n, d) { return LANG === "en" ? n.toFixed(d) : n.toFixed(d).replace(".", ","); }
  function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === "en" ? "," : "\u00a0"); }
  var days = {
    byN: {},
    build: function (R) {
      R.days.forEach(function (d) { days.byN[d.n] = d; });
      DAYS.forEach(function (D, i) {
        var n = i + 1, b = el("button", "kday" + (days.byN[n] ? "" : " is-off"), String(n));
        b.type = "button"; b.setAttribute("data-act", "day"); b.setAttribute("data-day", n);
        b.setAttribute("aria-pressed", "false"); b.title = T.day + " " + n + " · " + D[LANG];
        rowEl.appendChild(b);
      });
      daysEl.hidden = false;
    },
    name: function (id) { var f = pts.raw["v_" + id]; return f ? txt(f.properties.title) : id; },
    select: function (n) {
      if (state.day === n) { days.clear(); return; }
      state.day = n;
      Array.prototype.forEach.call(rowEl.children, function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-day") === n ? "true" : "false"); });
      var sel = rowEl.children[n - 1]; if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      var d = days.byN[n], D = DAYS[n - 1];
      infoEl.textContent = "";
      infoEl.appendChild(el("b", null, T.day + " " + n));
      if (d) {
        map.setFilter("route-day", ["==", ["get", "day"], n]);
        var seq = d.seq.filter(function (s, i) { return i === 0 || s !== d.seq[i - 1]; });
        infoEl.appendChild(el("span", "kd-way", seq.map(days.name).join(" → ")));
        infoEl.appendChild(el("span", "kd-num", num(d.km, 1) + "\u00a0" + T.km + " · +" + fmtInt(d.up) + " / −" + fmtInt(d.dn) + (LANG === "en" ? " m" : "\u00a0м")));
        /* камера дня: рамка отрезка считается без наклона (точно), затем мягкий наклон 40° и зум на полступени меньше,
           чтобы склоны не закрывали тропу; fitCam по экранным точкам на крупном зуме в 3D ненадёжен (точки за склонами) */
        var b = new maplibregl.LngLatBounds(); d.coords.forEach(function (c) { b.extend(c); });
        var cam = map.cameraForBounds(b, { padding: fitPad(), bearing: map.getBearing() });
        if (cam) map.easeTo({ center: cam.center, zoom: Math.min(12.4, cam.zoom - (state.is3d ? 0.5 : 0)),
          pitch: state.is3d ? DAY_PITCH : 0, bearing: map.getBearing(), duration: 1200, essential: true });
      } else {
        map.setFilter("route-day", ["==", ["get", "day"], -1]);
        infoEl.appendChild(el("span", "kd-way", D[LANG]));
        infoEl.appendChild(el("span", "kd-num", D.place ? T.noTrack : T.offMap));
        var f = D.place && pts.raw[D.place];
        if (f) {
          var cp = cardPad();
          map.flyTo({ center: f.geometry.coordinates, zoom: Math.max(map.getZoom(), 11), offset: [-cp.right / 2, -cp.bottom / 2], duration: 1200, essential: true });
        }
      }
      infoEl.hidden = false;
      state.touched = true;
    },
    clear: function () {
      state.day = null;
      if (map.getLayer("route-day")) map.setFilter("route-day", ["==", ["get", "day"], -1]);
      Array.prototype.forEach.call(rowEl.children, function (b) { b.setAttribute("aria-pressed", "false"); });
      infoEl.hidden = true;
    }
  };
  state.days = days;

  /* Google Earth: та же точка, азимут, наклон и примерно та же дальность. */
  function nearestAlt(lng, lat) {
    var best = 1e9, alt = 3000;
    if (state.route) state.route.points.forEach(function (p) {
      var d = (p.lon - lng) * (p.lon - lng) + (p.lat - lat) * (p.lat - lat);
      if (d < best && p.alt) { best = d; alt = p.alt; }
    });
    return alt;
  }
  function earthUrl() {
    var c = map.getCenter(), z = map.getZoom(), h = map.getContainer().clientHeight;
    var mpp = 40075016.686 * Math.cos(c.lat * Math.PI / 180) / (512 * Math.pow(2, z));
    var dist = Math.round((h / 2) / Math.tan(35 / 2 * Math.PI / 180) * mpp);
    var alt = Math.round(nearestAlt(c.lng, c.lat));
    var bearing = ((map.getBearing() % 360) + 360) % 360;
    return "https://earth.google.com/web/@" + c.lat.toFixed(5) + "," + c.lng.toFixed(5) + "," + alt + "a," + dist + "d,35y," +
      bearing.toFixed(1) + "h," + map.getPitch().toFixed(1) + "t,0r";
  }

  function esc(s) { return String(s).replace(/[<>&'"]/g, function (ch) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[ch]; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function kml(R) {
    var ink = INK.replace("#", ""), abgr = "ff" + ink.slice(4, 6) + ink.slice(2, 4) + ink.slice(0, 2);
    var o = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<kml xmlns="http://www.opengis.net/kml/2.2">', "<Document>",
      "<name>" + esc(T.kmlName) + "</name>", "<description>" + esc(T.kmlDesc) + "</description>",
      '<Style id="trk"><LineStyle><color>' + abgr + "</color><width>3</width></LineStyle></Style>",
      '<Style id="pt"><IconStyle><scale>0.8</scale></IconStyle></Style>',
      "<Folder><name>" + esc(LANG === "en" ? "Days" : "Дни") + "</name>"];
    R.days.forEach(function (d) {
      o.push("<Placemark><name>" + esc(T.day + " " + d.n + ": " + d.seq.map(cap).join(" — ")) + "</name>" +
        "<description>" + esc(d.km + " km · +" + d.up + " m / −" + d.dn + " m") + "</description>" +
        "<styleUrl>#trk</styleUrl><LineString><tessellate>1</tessellate><altitudeMode>clampToGround</altitudeMode><coordinates>" +
        d.coords.map(function (c) { return c[0] + "," + c[1] + ",0"; }).join(" ") + "</coordinates></LineString></Placemark>");
    });
    o.push("</Folder>", "<Folder><name>" + esc(LANG === "en" ? "Stops" : "Остановки") + "</name>");
    R.points.forEach(function (p) {
      o.push("<Placemark><name>" + esc(cap(p.id)) + "</name>" + (p.alt ? "<description>" + p.alt + " m</description>" : "") +
        "<styleUrl>#pt</styleUrl><Point><coordinates>" + p.lon + "," + p.lat + ",0</coordinates></Point></Placemark>");
    });
    o.push("</Folder>", "</Document>", "</kml>");
    return o.join("\n");
  }
  function downloadKml() {
    routeP.then(function (R) {
      var blob = new Blob([kml(R)], { type: "application/vnd.google-earth.kml+xml" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "annapurna_circuit_track.kml";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }).catch(fail);
  }
  state.kml = function () { return state.route ? kml(state.route) : null; };
  state.earthUrl = earthUrl;

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button[data-act]");
    if (!b) return;
    switch (b.getAttribute("data-act")) {
      case "zin": map.zoomIn({ duration: 300 }); break;
      case "zout": map.zoomOut({ duration: 300 }); break;
      case "dim": set3d(!state.is3d); break;
      case "reset": days.clear(); resetCam(true); break;
      case "close": closeCard(); break;
      case "day": days.select(+b.getAttribute("data-day")); break;
      case "earth": window.open(earthUrl(), "_blank", "noopener"); break;
      case "kml": downloadKml(); break;
    }
  });
  document.querySelector("[data-act=dim]").setAttribute("aria-pressed", "false");

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCard(); });
  cardEl.querySelector("[data-act=close]").setAttribute("aria-label", T.close);
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { map.resize(); }, 120); });
})();
