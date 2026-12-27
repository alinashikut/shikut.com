/* Карта Кольца Аннапурны — Шаг 7b (находки при наклоне и приближении не прячутся; «Вид с тропы»: взгляд не выше горизонта,
   стена в кадре за счёт угла обзора, детальный DEM z12–13 у трёх видовых точек, глаз 3–6 м над землёй); Шаг 7 «Живая карта» (мягкий край листа вместо обреза, лес, реки, граница Непала, подписи района,
   раскрытие деталей по зуму, наклейки сцены не мигают, Млечный Путь и серп месяца — в небе); Шаг 6 (3 уровня погружения: обзор-гравюра с севером вверху; 3D-макет — наклейки пиков тают при наклоне и
   приближении, тёплый hillshade, туман, красная нитка трека; «Вид с тропы» — камера на 2 м над рельефом, осмотр 360°); Шаг 5 (камера обзора на телефоне, мелкие значки на обзоре, без рамок-заглушек в ленте дней); Шаг 4: рельеф (чистая копия DEM в ./dem), горизонтали, трек, Google Earth, KML,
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
          night: "ночуем", trail: "Посмотреть с тропы", back: "На карту", trailHint: "Ведите пальцем или мышью — оглядитесь",
          trailOf: "Вид с тропы", cat: { peak: "Вершина", village: "Деревня", waterfall: "Водопад", landmark: "Место", bird: "Птица",
            flora: "Растение", fauna: "Зверь", stone: "Камень", phenomenon: "Явление" } },
    en: { title: "Annapurna Circuit map", reset: "Whole circuit", earth: "Open in Google Earth", kml: "Download track (.kml)",
          zin: "Zoom in", zout: "Zoom out", to2d: "2D", to3d: "3D", map: "Annapurna Circuit map",
          err: "The map did not load. Refresh the page or open it in another browser.",
          day: "Day", kmlName: "Annapurna Circuit — our track", kmlDesc: "Spring 2027 · 30 Mar – 15 Apr · shikut.com",
          close: "Close", days: "Trek days", alt: "Altitude", when: "Day", chance: "Chance", season: "When", facts: "Notes",
          of5: "of 5", legend: "a legend — no odds, only stories", km: "km", noTrack: "no walking section", offMap: "Kathmandu — off the map",
          night: "overnight", trail: "See it from the trail", back: "Back to map", trailHint: "Drag to look around",
          trailOf: "Trail view", cat: { peak: "Peak", village: "Village", waterfall: "Waterfall", landmark: "Place", bird: "Bird",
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
  /* Шаг 7b: детальный рельеф для «Вида с тропы». Источник demhi (maxzoom 13) — только на время режима, через протокол kdem://:
     вокруг трёх видовых точек — настоящие тайлы z12–13 (dem/hires.json, сборщик Аннапурна/Система/рабочие/karta_step7b/build_dem_hi.py),
     остальное — z11, растянутый билинейно в метрах (без запросов несуществующих тайлов). z ≤ 11 — те же файлы, что у обычной карты. */
  var DEM_BASE = new URL("./dem/", location.href).href, DEM_HI = {}, demCache = {};
  var demHiP = fetch(DEM_BASE + "hires.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
    .then(function (a) { a.forEach(function (k) { DEM_HI[k] = 1; }); });
  function demBytes(k) { return fetch(DEM_BASE + k + ".png").then(function (r) { if (!r.ok) throw new Error("dem " + r.status + " " + k); return r.arrayBuffer(); }); }
  function demHeights(k) {
    return demCache[k] || (demCache[k] = demBytes(k).then(function (buf) { return createImageBitmap(new Blob([buf], { type: "image/png" })); })
      .then(function (bmp) {
        var c = document.createElement("canvas"); c.width = c.height = 256;
        var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
        var d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
        for (var i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
        return h;
      }));
  }
  function demUpsample(z, x, y) {
    /* ближайший предок: детальный z12, иначе z11 */
    var pz = z - 1;
    while (pz > 11 && !DEM_HI[pz + "/" + (x >> (z - pz)) + "/" + (y >> (z - pz))]) pz--;
    var s = 1 << (z - pz), px = x >> (z - pz), py = y >> (z - pz), ox = x - px * s, oy = y - py * s;
    return demHeights(pz + "/" + px + "/" + py).then(function (H) {
      var c = document.createElement("canvas"); c.width = c.height = 256;
      var g = c.getContext("2d"), img = g.createImageData(256, 256), d = img.data;
      for (var j = 0; j < 256; j++) {
        var v = Math.min(255, Math.max(0, (oy * 256 + j + 0.5) / s - 0.5)), j0 = Math.floor(v), j1 = Math.min(255, j0 + 1), fy = v - j0;
        for (var i = 0; i < 256; i++) {
          var u = Math.min(255, Math.max(0, (ox * 256 + i + 0.5) / s - 0.5)), i0 = Math.floor(u), i1 = Math.min(255, i0 + 1), fx = u - i0;
          var e = (H[j0 * 256 + i0] * (1 - fx) + H[j0 * 256 + i1] * fx) * (1 - fy) + (H[j1 * 256 + i0] * (1 - fx) + H[j1 * 256 + i1] * fx) * fy;
          var w = Math.min(65535.996, Math.max(0, e + 32768)), r = Math.floor(w / 256), gg = Math.floor(w - r * 256), o = (j * 256 + i) * 4;
          d[o] = r; d[o + 1] = gg; d[o + 2] = Math.floor((w - r * 256 - gg) * 256); d[o + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b.arrayBuffer()) : rej(new Error("dem toBlob")); }, "image/png"); });
    });
  }
  /* высота рельефа (м, без exaggeration) по самому детальному тайлу в точке — z13/z12 из dem/hires.json; вне них null.
     Нужна «Виду с тропы»: queryTerrainElevation отвечает по тайлу зума центра (z11–12), а ближний план рисуется
     по z13 — на гребне разница в десятки метров, и глаз оказывался под рельефом. Билинейно, как сетка MapLibre. */
  function demAt(ll) {
    return demHiP.then(function () {
      for (var z = 13; z >= 12; z--) {
        var n = 1 << z, fx = (ll[0] + 180) / 360 * n, la = ll[1] * D2R,
          fy = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n, x = Math.floor(fx), y = Math.floor(fy);
        if (!DEM_HI[z + "/" + x + "/" + y]) continue;
        return demHeights(z + "/" + x + "/" + y).then(function (H) {
          var u = Math.min(254.999, (fx - x) * 256), v = Math.min(254.999, (fy - y) * 256), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
          return (H[j * 256 + i] * (1 - a) + H[j * 256 + i + 1] * a) * (1 - b) + (H[(j + 1) * 256 + i] * (1 - a) + H[(j + 1) * 256 + i + 1] * a) * b;
        });
      }
      return null;
    });
  }
  maplibregl.addProtocol("kdem", function (params) {
    var m = /kdem:\/\/(\d+)\/(\d+)\/(\d+)/.exec(params.url), z = +m[1], x = +m[2], y = +m[3], k = z + "/" + x + "/" + y;
    return demHiP.then(function () { return z <= 11 || DEM_HI[k] ? demBytes(k) : demUpsample(z, x, y); })
      .then(function (data) { return { data: data }; });
  });
  /* Один «лист» карты: тайл z9 375/213. Внутри него у DEM есть все соседи (maplibre-contour читает 3×3),
     поэтому рельеф, тень и горизонтали обрываются по одной и той же границе, а весь трек внутри. */
  var DEM_BOUNDS = [83.6720, 28.3045, 84.3749, 28.9215];
  /* Шаг 7: вокруг листа — кольцо соседних тайлов (≈ 34 км). Рельеф в нём к краю «тонет» в ноль, а маска data/edge.png
     (цвет бумаги, прозрачность растёт наружу) растворяет тень, горизонтали и лес — у карты нет видимого обреза.
     Сборщик: Аннапурна/Система/рабочие/karta_step7/build_live.py */
  var RING_BOUNDS = [83.3204, 27.9945, 84.7265, 29.2288]; // чуть внутри тайлов кольца — без запросов за его край
  var RING_IMG = [[RING_BOUNDS[0], RING_BOUNDS[3]], [RING_BOUNDS[2], RING_BOUNDS[3]], [RING_BOUNDS[2], RING_BOUNDS[1]], [RING_BOUNDS[0], RING_BOUNDS[1]]];
  var RIVER = "#56798A"; // реки — приглушённая синяя тушь
  /* Шаг 6: наклон обзора 40° (десктоп) — на границе, с которой наклейки пиков начинают таять (SCENE_PITCH); на телефоне ещё ниже */
  /* Шаг 7: MAX_PITCH 85 — можно запрокинуть взгляд к небу (Млечный Путь, серп месяца) */
  var EXAG = 1.4, PITCH3D = 40, BEARING3D = -12, DAY_PITCH = 40, MAX_PITCH = 85;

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

  var SKY_MAP = { "sky-color": "#F7F3EA", "horizon-color": "#EADFCB", "fog-color": "#EFE7D7", "sky-horizon-blend": 0.6,
    "horizon-fog-blend": 0.55, "fog-ground-blend": 0.35, "atmosphere-blend": 0 };
  /* в «Виде с тропы» небо светлее и выше, туман гуще — даль как акварельная размывка */
  var SKY_TRAIL = { "sky-color": "#F3EEE3", "horizon-color": "#E6D9C1", "fog-color": "#ECE3D2", "sky-horizon-blend": 0.8,
    "horizon-fog-blend": 0.7, "fog-ground-blend": 0.15, "atmosphere-blend": 0 };
  var style = {
    version: 8,
    /* SDF-глифы шрифта сайта Jost 500, собраны локально (Аннапурна/Система/рабочие/karta_step3/make_glyphs.py) */
    glyphs: new URL("./glyphs/{fontstack}/{range}.pbf", location.href).href.replace(/%7B/g, "{").replace(/%7D/g, "}"),
    sources: {
      dem: { type: "raster-dem", tiles: [DEM_URL], tileSize: 256, encoding: "terrarium", minzoom: 9, maxzoom: 11, bounds: RING_BOUNDS },
      hs: { type: "raster-dem", tiles: [DEM_URL], tileSize: 256, encoding: "terrarium", minzoom: 9, maxzoom: 11, bounds: RING_BOUNDS },
      demhi: { type: "raster-dem", tiles: ["kdem://{z}/{x}/{y}"], tileSize: 256, encoding: "terrarium", minzoom: 9, maxzoom: 13, bounds: RING_BOUNDS },
      forest: { type: "image", url: "data/forest.webp", coordinates: RING_IMG },
      edge: { type: "image", url: "data/edge.png", coordinates: RING_IMG },
      rivers: { type: "geojson", data: "data/rivers.geojson" },
      border: { type: "geojson", data: "data/border.geojson" },
      paths: { type: "geojson", data: "data/paths.geojson" },
      places: { type: "geojson", data: "data/places.geojson" },
      labels: { type: "geojson", data: "data/labels.geojson" }
    },
    layers: [
      { id: "paper", type: "background", paint: { "background-color": PAPER } },
      /* Шаг 7: лес — мягкий тон ниже ~3 500 м (без сухого Мустанга и Тибета); на обзоре едва заметен, к z 10.5 — полный */
      { id: "forest", type: "raster", source: "forest", paint: { "raster-opacity": ["interpolate", ["linear"], ["zoom"], 8.5, 0.4, 10.5, 1],
          "raster-fade-duration": 0, "raster-resampling": "linear" } },
      /* мягкий объём: палитра карандашного режима карты programma, без «пластикового» контраста */
      /* Шаг 6: тёплый свет — тени сепией в тон бумаги, свет с северо-запада, на крупном зуме объём чуть сильнее (нырок в ущелье) */
      { id: "hill", type: "hillshade", source: "hs", paint: {
          "hillshade-exaggeration": ["interpolate", ["linear"], ["zoom"], 9, 0.4, 12, 0.55, 14, 0.62],
          "hillshade-shadow-color": "#A8977A",
          "hillshade-highlight-color": "#FFFCF4",
          "hillshade-accent-color": "#C9BC9F",
          "hillshade-illumination-direction": 315 } }
    ],
    terrain: { source: "dem", exaggeration: EXAG },
    /* Шаг 6: тёплая дымка у горизонта — даль уходит в бумагу, при наклоне появляется глубина */
    sky: SKY_MAP
  };
  if (contourUrl) {
    /* overzoom 0: горизонтали z9 строятся из DEM z9 (тайлов DEM ниже z9 нет). Векторный источник в MapLibre 5 — только 512px,
       поэтому на обзоре телефона (z≈8.4) горизонталей нет: они появляются с z9, объём до этого даёт hillshade + 3D. */
    style.sources.contours = { type: "vector", tiles: [contourUrl], minzoom: 9, maxzoom: 15, bounds: RING_BOUNDS };
    style.layers.push({ id: "cont", type: "line", source: "contours", "source-layer": "contours",
      layout: { "line-join": "round" },
      paint: {
        "line-color": ["match", ["get", "level"], 1, inkA(0.55), inkA(0.26)],
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, ["match", ["get", "level"], 1, 0.7, 0.35], 13, ["match", ["get", "level"], 1, 1.1, 0.6]]
      } });
  }
  /* ---------- Шаг 7: «живые» слои над рельефом ---------- */
  function zr(a) { var e = ["interpolate", ["linear"], ["zoom"]]; for (var i = 0; i < a.length; i++) e.push(a[i]); return e; }
  var NAME = ["get", LANG];
  style.layers.push(
    /* мягкий край: тень, горизонтали и лес растворяются в бумаге */
    { id: "edge", type: "raster", source: "edge", paint: { "raster-opacity": 1, "raster-fade-duration": 0, "raster-resampling": "linear" } },
    /* тропы OSM вокруг трека — раскрываются с z 11.4 */
    { id: "paths", type: "line", source: "paths", minzoom: 11.2, layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": inkA(0.5), "line-width": zr([11.4, 0.5, 14, 1.1]), "line-dasharray": [2.4, 1.8], "line-opacity": zr([11.2, 0, 11.8, 1]) } },
    /* реки: Марсъянди и Кали-Гандаки видны с обзора; главные притоки — с z 9.6, остальные — с z 11 */
    { id: "rivers", type: "line", source: "rivers", layout: { "line-join": "round", "line-cap": "round", "line-sort-key": ["-", 0, ["get", "rank"]] },
      paint: { "line-color": RIVER,
        "line-width": zr([8.5, ["match", ["get", "rank"], 1, 1.1, 2, 0.35, 0.2], 11, ["match", ["get", "rank"], 1, 1.9, 2, 1, 0.6],
          14, ["match", ["get", "rank"], 1, 3.4, 2, 1.8, 1.1]]),
        "line-opacity": zr([9.4, ["match", ["get", "rank"], 1, 0.9, 2, 0, 0], 10.2, ["match", ["get", "rank"], 1, 0.9, 2, 0.75, 0],
          10.8, ["match", ["get", "rank"], 1, 0.9, 2, 0.8, 0], 11.6, ["match", ["get", "rank"], 1, 0.9, 2, 0.8, 0.7]]) } },
    /* граница Непала: штрих-пунктир тушью поверх бумажной подложки */
    { id: "border-halo", type: "line", source: "border", layout: { "line-join": "round" },
      paint: { "line-color": PAPER, "line-width": zr([8, 3, 12, 5]), "line-opacity": 0.7 } },
    { id: "border", type: "line", source: "border", layout: { "line-join": "round" },
      paint: { "line-color": inkA(0.7), "line-width": zr([8, 1.1, 12, 1.6]), "line-dasharray": [5, 2, 1, 2] } }
  );

  /* подписи «живого» слоя: районы и страна (на обзоре), долины (средний зум), реки, мелкие деревни OSM (крупный зум).
     Подписи районов не участвуют в коллизиях (allow/ignore) — они крупные и бледные, лежат «под» находками и не мигают. */
  function addLiveLabels(before) {
    var H = { "text-halo-color": PAPER, "text-halo-width": 1.4, "text-halo-blur": 0.4 };
    map.addLayer({ id: "river-lbl", type: "symbol", source: "rivers", filter: ["<=", ["get", "rank"], 2],
      layout: { "symbol-placement": "line", "text-field": NAME, "text-font": FONT, "symbol-spacing": 420, "text-max-angle": 28,
        "text-size": zr([9.5, 10, 13, 12.5]), "text-letter-spacing": 0.14, "text-padding": 2, "text-keep-upright": true,
        "symbol-sort-key": ["get", "rank"] },
      paint: Object.assign({ "text-color": RIVER, "text-opacity": zr([9.2, ["match", ["get", "rank"], 1, 0, 0], 9.6, ["match", ["get", "rank"], 1, 1, 0],
        11, ["match", ["get", "rank"], 1, 1, 0], 11.5, 1]) }, H) }, before);
    map.addLayer({ id: "places-dot", type: "circle", source: "places", minzoom: 11.6,
      paint: { "circle-radius": zr([11.6, 1, 13, 2]), "circle-color": inkA(0.7), "circle-opacity": zr([11.6, 0, 12.1, 1]), "circle-pitch-alignment": "map" } }, before);
    map.addLayer({ id: "places-lbl", type: "symbol", source: "places", minzoom: 11.6,
      layout: { "text-field": NAME, "text-font": FONT, "text-size": zr([11.6, 9.5, 14, 11.5]), "text-anchor": "left", "text-offset": [0.5, 0],
        "text-padding": 2, "text-letter-spacing": 0.04 },
      paint: Object.assign({ "text-color": inkA(0.72), "text-opacity": zr([11.6, 0, 12.1, 1]) }, H) }, before);
    var LBL = { "text-allow-overlap": true, "text-ignore-placement": true, "text-font": FONT, "text-field": NAME, "text-max-width": 30, "text-pitch-alignment": "viewport" };
    map.addLayer({ id: "region-lbl", type: "symbol", source: "labels", filter: ["!=", ["get", "kind"], "valley"],
      layout: Object.assign({}, LBL, { "text-transform": "uppercase",
        "text-size": ["match", ["get", "kind"], "country", 15, 12.5],
        "text-letter-spacing": ["match", ["get", "kind"], "country", 0.7, 0.45] }),
      paint: Object.assign({ "text-color": ["match", ["get", "kind"], "country", inkA(0.6), inkA(0.5)],
        "text-opacity": zr([10.6, 1, 11.4, 0]) }, H) }, before);
    /* подписи долин уступают находкам и подписям деревень (не лезут на них), сами место не занимают */
    map.addLayer({ id: "valley-lbl", type: "symbol", source: "labels", filter: ["==", ["get", "kind"], "valley"],
      layout: Object.assign({}, LBL, { "text-size": 12, "text-letter-spacing": 0.12, "text-allow-overlap": false }),
      paint: Object.assign({ "text-color": RIVER, "text-opacity": zr([9.6, 0, 10.2, 0.95, 12.4, 0.95, 13, 0]) }, H) }, before);
  }

  var map;
  try {
    map = new maplibregl.Map({
      container: "map",
      style: style,
      bounds: [[83.75, 28.45], [84.42, 28.88]],
      fitBoundsOptions: { padding: 30 },
      pitch: PITCH3D, bearing: BEARING3D,
      minZoom: 8.0, maxZoom: 14.5, maxPitch: MAX_PITCH,
      /* Шаг 4: рамка шире — на портретном 375×812 старая рамка не пускала камеру ниже z 8.83, и запад трека обрезался */
      maxBounds: [[82.6, 27.5], [85.4, 29.7]],
      renderWorldCopies: false,
      attributionControl: { compact: true, customAttribution: (LANG === "en" ? "Terrain" : "Рельеф") + ": Terrarium (Mapzen/AWS) · " + (LANG === "en" ? "rivers, border, paths" : "реки, граница, тропы") + ": © OpenStreetMap · Natural Earth" },
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      /* Шаг 7: короткое растворение — если символ всё же уступает место, он тает, а не «моргает» */
      fadeDuration: 220
    });
  } catch (e) { fail(e); return; }
  state.map = map;

  map.on("error", function (e) { if (e && e.error) console.warn("[karta]", e.error.message || e.error); });
  /* Шаг 7: после easeTo/flyTo MapLibre 5.24 оставляет высоту центра той, что была на старте анимации (на телефоне с обзора — 0 м,
     рельеф там ещё не загружен). Камера тогда висит «внутри» гор: на телефоне при наклоне вместо карты — полосы и пустая бумага.
     По окончании движения высота центра пересчитывается (jumpTo на тот же центр), если разошлась с рельефом больше чем на 300 м
     (MapLibre и queryTerrainElevation берут высоту с разных зумов DEM — расхождение до ~100 м нормально). Один раз на остановку. */
  var elevGuard = false;
  function fixElevation() {
    if (elevGuard) { elevGuard = false; return; }
    if (state.trail || !state.is3d || !map.getTerrain()) return;
    var g = map.queryTerrainElevation(map.getCenter()), tr = map.transform;
    if (g == null || tr.elevation == null || Math.abs(tr.elevation - g) < 300) return;
    state.elevFix = (state.elevFix || 0) + 1;
    elevGuard = true;
    map.jumpTo({ center: map.getCenter() });
  }
  map.on("moveend", function () { setTimeout(fixElevation, 0); });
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
        paint: { "line-color": PAPER, "line-opacity": 0.75, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 3.6, 12, 6.5, 14, 9] } });
      map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
        /* Шаг 6: на обзоре — тушь (гравюра), в 3D-макете — красная нитка #C8161E по рельефу */
        paint: { "line-color": ["interpolate", ["linear"], ["zoom"], 10.6, INK, 11.4, ACCENT],
          /* Шаг 7: нитка заметно толще при приближении — раскрытие деталей */
          "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.5, 11, 2.2, 13, 3.6, 14.5, 4.8], "line-dasharray": [0.1, 2.2] } });
      /* выбранный день — тот же пунктир-следы, но акцентом и чуть толще */
      map.addLayer({ id: "route-day", type: "line", source: "route", filter: ["==", ["get", "day"], -1],
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": ACCENT, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 2.6, 13, 4.4, 15, 5], "line-dasharray": [0.1, 1.6] } });
      /* выбранная точка: тонкое кольцо акцентом под иконкой (геометрия, не иллюстрация). Вокруг центральной виньетки —
         по её краю, у пиков/мест/деревень — маленькое кольцо в основании */
      map.addSource("sel", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      var selR = ["interpolate", ["linear"], ["zoom"]];
      ZS.forEach(function (z, i) { selR.push(z, ["case", ["==", ["get", "anchor"], "center"], Math.round(52 / 2 * ICON[i] + 5), 5]); }); // ZS/ICON — ступени иконок (ниже)
      addLiveLabels("route-halo");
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
    if (p.category === "peak") return t === 1 ? "pk" : "pk" + t; // Шаг 6: пики любого tier — свои слои (их наклейки тают в 3D)
    if (t === 1) return (WOW[p.id] || 9) <= 6 ? "t1" : "t1b";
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
      /* Шаг 7: подпись деревни — с постоянной стороны (без перебора вариантов, чтобы не прыгала); у восточного края листа — слева */
      la: f.geometry.coordinates[0] > 84.3 ? "right" : "left",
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
  var ORDER = ["t3", "t2", "pk3", "pk2", "v2", "v1", "t1b", "pk", "t1"];
  function beforeOf(key) {
    for (var i = ORDER.indexOf(key) + 1; i < ORDER.length; i++) if (map.getLayer("pts-" + ORDER[i])) return "pts-" + ORDER[i];
    return undefined;
  }
  /* ---------- Шаг 6, уровень 2: наклейки пиков тают в 3D-макете ----------
     Плоская картинка пика хороша на обзоре (гравюра), но при наклоне и вращении висит в воздухе. Поэтому icon-opacity слоёв
     pk/pk2/pk3 умножается на k: k = 1 при наклоне ≤ 40°, k = 0 к 52°; на крупном зуме (z 11.2 → 12) наклейки тают уже с наклона 22–32°.
     Подписи пиков остаются. В 2D наклеек не трогаем. Выражение pitch в paint MapLibre не поддерживает — k считается в JS
     на событии move с шагом 0.02 (setPaintProperty только при заметной разнице, без перекладки символов). */
  var SCENE_PITCH = [40, 52], SCENE_ZOOM = [11.2, 12], SCENE_ZOOM_PITCH = [22, 32];
  function ramp(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }
  var scene = { base: {}, k: -1,
    factor: function () {
      if (!state.is3d) return 1;
      var p = map.getPitch(), z = map.getZoom();
      var hide = Math.max(ramp(p, SCENE_PITCH[0], SCENE_PITCH[1]), ramp(z, SCENE_ZOOM[0], SCENE_ZOOM[1]) * ramp(p, SCENE_ZOOM_PITCH[0], SCENE_ZOOM_PITCH[1]));
      return Math.round((1 - hide) * 50) / 50;
    },
    update: function () {
      var k = scene.factor();
      finds.update(k);
      if (k === scene.k) return;
      scene.k = k; state.sceneK = k;
      Object.keys(scene.base).forEach(function (id) {
        if (!map.getLayer(id)) return;
        var t = scene.base[id], z = t === 2 ? Z2 : Z3;
        map.setPaintProperty(id, "icon-opacity", t === 1 ? k : ["interpolate", ["linear"], ["zoom"], z - FADE, 0, z, k]);
      });
    } };
  map.on("move", scene.update);
  state.scene = scene;
  /* ---------- Шаг 7b: находки при наклоне и приближении не прячутся ----------
     Наклейки пиков при наклоне тают (icon-opacity → 0), но их рамки оставались в расчёте коллизий и выталкивали находки
     (замер 430 px у Мананга, z 11 / наклон 65°: из 11 находок в кадре было видно 3). Режим «близко» — наклейки пиков растаяли
     хотя бы начали таять (k ≤ 0.85 в 3D, наклон от ≈ 42°) или зум ближнего уровня (z ≥ Z3 − FADE): рамки пиков не занимают место (icon-ignore-placement),
     находки tier 2/3 и второстепенные tier 1 ставятся всегда (icon-allow-overlap) и остаются кликабельными; уступать
     может только подпись. На обзоре коллизии прежние. Гистерезис — чтобы на границе режим не дёргался.
     В «Виде с тропы» все слои точек по-прежнему скрыты (trail.layers). */
  var FIND_KEYS = ["t1b", "t2", "t3"], PEAK_KEYS = ["pk", "pk2", "pk3"];
  var finds = { on: false,
    want: function (k) {
      var z = map.getZoom(), tilted = state.is3d && k <= (finds.on ? 0.95 : 0.85);
      return tilted || z >= Z3 - FADE - (finds.on ? 0.15 : 0);
    },
    apply: function (key) {
      var id = "pts-" + key;
      if (!map.getLayer(id)) return;
      if (FIND_KEYS.indexOf(key) >= 0) map.setLayoutProperty(id, "icon-allow-overlap", finds.on);
      else if (PEAK_KEYS.indexOf(key) >= 0) map.setLayoutProperty(id, "icon-ignore-placement", finds.on);
    },
    update: function (k) {
      var on = finds.want(k);
      if (on === finds.on) return;
      finds.on = state.findsOn = on;
      FIND_KEYS.concat(PEAK_KEYS).forEach(finds.apply);
    } };

  /* ---------- Шаг 7: небо — Млечный Путь и серп месяца ----------
     Звёзды «на бесконечности»: их место на экране зависит только от направления взгляда (азимут и наклон камеры),
     а не от того, где камера. Поэтому они не symbol-слой на склоне (там Млечный Путь «уходил в гору»), а лёгкий слой
     над холстом: x — по разнице азимутов, y — в полосе неба над линией горизонта. Видны, когда карту запрокинули к небу
     (полоса неба ≥ 70 px), и в «Виде с тропы». Клик — карточка находки. Без готового арта — техническая заглушка с именем файла. */
  var SKY = {
    milkyway: { az: 178, at: 0.45, size: 0.95, max: 360 },  // на юг — над стеной Аннапурн, если смотреть из долины Мананга
    crescent: { az: 204, at: 0.3, size: 0.32, max: 120 }    // юго-юго-запад — серп над Гангапурной; на десктопе оба видны одним взглядом
  };
  var LIVE = ["river-lbl", "places-dot", "places-lbl", "region-lbl", "valley-lbl"];
  var skyEl = document.querySelector(".ksky");
  var sky = { els: {},
    build: function () {
      Object.keys(SKY).forEach(function (id) {
        var f = pts.raw[id]; if (!f) return;
        var p = f.properties, b = el("button", "ksky-o" + (id === "crescent" ? " is-moon" : ""));
        b.type = "button"; b.setAttribute("data-act", "sky"); b.setAttribute("data-id", id);
        b.setAttribute("aria-label", txt(p.title) || id); b.title = txt(p.title) || id;
        if (p.icon && pts.art.indexOf(p.icon) >= 0) { var im = el("img"); im.src = "art/" + p.icon; im.alt = ""; im.decoding = "async"; b.appendChild(im); }
        else { b.classList.add("is-stub"); b.appendChild(el("span", null, (p.icon || id).replace(/\.webp$/, ""))); }
        skyEl.appendChild(b); sky.els[id] = b;
      });
      sky.update();
    },
    update: function () {
      var ids = Object.keys(sky.els); if (!ids.length) return;
      var W = map.getContainer().clientWidth, H = map.getContainer().clientHeight;
      var fov = (map.transform && map.transform.fovInRadians) || 0.6435, f = 0.5 * H / Math.tan(fov / 2);
      var pitch = map.getPitch(), brg = map.getBearing();
      /* линия горизонта: центр экрана смотрит на (pitch − 90)° от горизонта */
      var hy = pitch >= 179 ? H : H / 2 - Math.tan((90 - pitch) * D2R) * f;
      var band = Math.max(0, Math.min(H, hy));
      var vis = state.is3d ? ramp(band, 40, 110) : 0;
      state.skyBand = Math.round(band);
      skyEl.style.opacity = vis.toFixed(2);
      skyEl.hidden = vis <= 0;
      if (vis <= 0) return;
      ids.forEach(function (id) {
        var c = SKY[id], e = sky.els[id];
        var da = ((c.az - brg) % 360 + 540) % 360 - 180;
        if (Math.abs(da) > 70) { e.hidden = true; return; }
        var sz = Math.min(c.max, Math.max(56, band * c.size)), x = W / 2 + Math.tan(da * D2R) * f, y = band * c.at;
        e.hidden = false;
        e.style.width = Math.round(sz) + "px"; e.style.height = Math.round(sz * (id === "milkyway" ? 0.7 : 1)) + "px";
        e.style.transform = "translate(" + Math.round(x - sz / 2) + "px," + Math.round(y - sz / 2) + "px)";
      });
    } };
  map.on("move", function () { sky.update(); });
  map.on("resize", function () { sky.update(); });
  state.sky = sky;

  var HALO = { "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 1.6, "text-halo-blur": 0.4 };
  function addLayer(key, feats, tier) {
    var src = "pts-" + key;
    map.addSource(src, { type: "geojson", data: { type: "FeatureCollection", features: feats } });
    var op = key === "t1b" ? fadeFrom(Z1B) : fadeIn(tier), L;
    var mz = key === "t1b" ? Z1B - FADE : minZ(tier);
    if (key.charAt(0) === "v") {
      /* Шаг 7: точка деревни проявляется при приближении (с z 10.4) — раскрытие деталей */
      map.addLayer({ id: "dot-" + key, type: "circle", source: src, minzoom: Math.max(mz, 10.2),
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 10.2, 1.5, 13, 3], "circle-color": INK, "circle-stroke-color": PAPER,
          "circle-stroke-width": 1, "circle-opacity": ["interpolate", ["linear"], ["zoom"], 10.2, 0, 10.8, 0.85], "circle-stroke-opacity": ["interpolate", ["linear"], ["zoom"], 10.2, 0, 10.8, 0.85],
          "circle-pitch-alignment": "map" } }, beforeOf(key));
      L = { id: "pts-" + key, type: "symbol", source: src, minzoom: mz,
        layout: {
          "text-field": ["get", "label"], "text-font": FONT, "text-size": byZoom([9.5, 10, 10.5, 11.5, 12]),
          "text-transform": "uppercase", "text-letter-spacing": 0.12,
          "text-anchor": ["get", "la"], "text-offset": ["case", ["==", ["get", "la"], "right"], ["literal", [-0.55, 0]], ["literal", [0.55, 0]]],
          "text-allow-overlap": false, "text-padding": 2, "symbol-sort-key": ["get", "sort"]
        },
        paint: Object.assign({ "text-opacity": op }, HALO) };
    } else {
      L = { id: "pts-" + key, type: "symbol", source: src, minzoom: mz,
        layout: {
          "icon-image": ["get", "img"], "icon-size": byZoom(ICON), "icon-anchor": ["get", "anchor"],
          /* Шаг 4: коллизии включены и для сцены — рамки не налезают друг на друга и на подписи;
             кто важнее, решает symbol-sort-key (пики — по высоте, находки — по Вау-рейтингу) */
          /* Шаг 7: картинки сцены (ключевые находки и пики tier 1) больше не участвуют в перекладке коллизий — при быстром
             движении карты они не исчезают и не «прыгают»; уступить место может только их подпись. Остальные (tier 2/3, t1b)
             по-прежнему уступают важным, но с меньшими полями, чтобы реже переключаться на границе. */
          "icon-allow-overlap": key === "t1" || key === "pk", "icon-padding": key === "t1" || key === "pk" ? 0 : 2,
          "text-field": ["case", ["==", ["get", "sub"], ""], ["get", "label"],
            ["format", ["get", "label"], {}, "\n", {}, ["get", "sub"], { "font-scale": 0.82 }]],
          "text-font": FONT, "text-size": byZoom(TXT), "text-anchor": "top", "text-offset": textOffset(),
          "text-max-width": 8, "text-line-height": 1.15, "text-padding": 2,
          /* у пиков 2/3 tier подпись обязательна: вершина без названия не показывается; у пиков сцены картинка стоит всегда */
          "text-optional": key !== "pk2" && key !== "pk3", "text-allow-overlap": false, "symbol-sort-key": ["get", "sort"]
        },
        paint: Object.assign({ "icon-opacity": op, "text-opacity": op }, HALO) };
      if (key === "t1") L.layout["text-field"] = ["step", ["zoom"], "", T1_LABELS, L.layout["text-field"]];
    }
    map.addLayer(L, beforeOf(key));
    state.layers.push("pts-" + key);
    if (finds.on) finds.apply(key);
    if (key.slice(0, 2) === "pk") { scene.base["pts-" + key] = tier; scene.k = -1; scene.update(); }
    if (state.trail) map.setLayoutProperty("pts-" + key, "visibility", "none");
    if (key.charAt(0) === "v") { state.dots.push("dot-" + key); if (state.trail) map.setLayoutProperty("dot-" + key, "visibility", "none"); }
  }
  state.layers = []; state.dots = [];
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
        /* подпись деревни, совпадающая с иконкой, не дублируется; Млечный Путь и серп месяца — не на склоне, а в небе (sky) */
        return f.geometry && f.geometry.coordinates && !p.label_by && !SKY[p.id];
      }).map(prep);
      /* на старте — только tier 1; tier 2/3 подгружаются, когда пользователь сам приближает карту */
      sky.build();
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
  /* Шаг 6, уровень 1: обзор — плоский скетчбук. На телефоне снова север вверху (поворот −90° Шага 5 убран) и наклон ниже (30°),
     чтобы ближний край листа рельефа не раздувался и снизу не было полос-«юбок» тайлов; на десктопе — bearing −12°, наклон 40°. */
  var OV_PITCH_NARROW = 20, OV_SIDE_NARROW = 6;
  function overviewCam() {
    var coords = ringCoords(), p = fitPad();
    if (!state.is3d) return fitCam(coords, p, { pitch: 0, bearing: 0, maxZoom: 11.5, dry: true });
    var narrow = map.getContainer().clientWidth < 600;
    /* телефон: кольцо (≈ 70 км с запада на восток) почти равно ширине листа рельефа, поэтому поля по бокам минимальные —
       лист идёт от края до края экрана, а не висит плашкой посреди бумаги */
    if (narrow && !state.card) p = Object.assign({}, p, { left: OV_SIDE_NARROW, right: OV_SIDE_NARROW });
    return fitCam(coords, p, { pitch: narrow ? OV_PITCH_NARROW : PITCH3D, bearing: narrow ? 0 : BEARING3D, maxZoom: 11.5, dry: true });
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
      map.setMaxPitch(MAX_PITCH);
      map.setTerrain({ source: "dem", exaggeration: EXAG });
      map.dragRotate.enable(); map.touchZoomRotate.enableRotation(); map.touchPitch.enable();
      map.easeTo({ pitch: PITCH3D, bearing: map.getBearing() || BEARING3D, duration: 700 });
      scene.k = -1; scene.update();
    } else {
      map.setTerrain(null);
      map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.touchPitch.disable();
      map.easeTo({ pitch: 0, bearing: 0, duration: 600 });
      map.once("moveend", function () { if (!state.is3d) map.setMaxPitch(0); });
      scene.k = -1; scene.update();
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
  function sheetH() { return Math.round(window.innerHeight * 0.42); }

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
    if (TRAIL[p.id]) {
      var tb = el("button", "kc-trail", T.trail); tb.type = "button"; tb.setAttribute("data-act", "trail");
      cardBody.appendChild(tb);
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
  function openCard(id, still) {
    var f = pts.raw[id];
    if (!f) return;
    state.card = id;
    fillCard(f);
    cardEl.hidden = false;
    cardEl.classList.remove("is-full");
    cardEl.style.transform = "";
    kartaEl.classList.add("has-card");
    /* Шаг 7: после «← На карту» фокус кнопки прокручивал шторку — заголовок срезался; начинаем всегда с верха */
    requestAnimationFrame(function () { cardEl.classList.add("is-open"); cardBody.scrollTop = 0; });
    setSel(f);
    if (still) return;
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
      ribbonEdges();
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
  /* Шаг 6: лента дней на узком экране не влезает — по краям, где есть что прокрутить, мягкое затухание */
  function ribbonEdges() {
    var max = rowEl.scrollWidth - rowEl.clientWidth;
    rowEl.classList.toggle("fade-l", rowEl.scrollLeft > 2);
    rowEl.classList.toggle("fade-r", max > 2 && rowEl.scrollLeft < max - 2);
  }
  rowEl.addEventListener("scroll", ribbonEdges, { passive: true });


  /* ---------- Шаг 6, уровень 3: «Вид с тропы» ----------
     Камера встаёт на высоту человеческого роста над рельефом и смотрит по заданному азимуту. MapLibre ставит камеру через
     «центральную точку»: глаз = центр − D вдоль взгляда. Поэтому центр выносится на D (18 км) вперёд по азимуту,
     его высота (elevation) считается так, чтобы глаз оказался на EYE_H над землёй, а зум — из расстояния D
     (centerClampedToGround: false). Подобрано на WebKit: при D 0.5–8 км (зум 13.5–17) сетка рельефа у глаза грубее DEM и глаз
     оказывается под склоном; при центре за краем листа рельефа (D 30 км на Торонг-Ла) не рисуются ближние тайлы —
     в обоих случаях снизу экрана плоские «стены» и полосы. Поэтому D 18 км и сокращается до 11 км, если центр уходит за лист.
     Осмотр 360°: штатные жесты карты выключены, свой drag меняет азимут и наклон вокруг неподвижного глаза.
     Наклейки и подписи на время режима скрыты — скетч точки остаётся в карточке-оверлее. */
  var TRAIL = {
    view: { look: "peak_gangapurna", fwd: 300 }, // Мананг / Брага: стена Гангапурны и Аннапурн; 7b: глаз на 300 м вперёд — у деревни кадр закрывал склон
    thorong_pass: { look: "peak_dhaulagiri" }, // с перевала Торонг-Ла на запад — долина Муктинатха, Дхаулагири
    paungda_danda: { along: 4000 }             // ущелье Марсъянди у скалы Паунда-Данда: вдоль тропы вверх по реке, к Писангу
  };
  /* Шаг 7b: EYE_R меньше (было 15/30 м) — под режимом детальный DEM z12–13, сетка рельефа мельче; TRAIL_LOOK_MAX — стартовый наклон
     не выше горизонта, а крупную стену вписывает угол обзора (TRAIL_FOV_MAX), а не взгляд вверх */
  var TRAIL_LOOK_MAX = 90, TRAIL_FOV_MAX = 56, TRAIL_TOP = 0.78;
  var EYE_H = 2, EYE_R = [6, 12], TRAIL_D = 18000, TRAIL_DMIN = 11000, TRAIL_PMIN = 80, TRAIL_PMAX = 110, TRAIL_FOV = 0.6435;
  var R2D = 180 / Math.PI, D2R = Math.PI / 180;
  function bearingTo(a, b) {
    var y = Math.sin((b[0] - a[0]) * D2R) * Math.cos(b[1] * D2R);
    var x = Math.cos(a[1] * D2R) * Math.sin(b[1] * D2R) - Math.sin(a[1] * D2R) * Math.cos(b[1] * D2R) * Math.cos((b[0] - a[0]) * D2R);
    return (Math.atan2(y, x) * R2D + 360) % 360;
  }
  function distM(a, b) { var x = (b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * D2R), y = b[1] - a[1]; return Math.sqrt(x * x + y * y) * 111320; }
  function moveM(a, brg, m) { return [a[0] + m * Math.sin(brg * D2R) / (111320 * Math.cos(a[1] * D2R)), a[1] + m * Math.cos(brg * D2R) / 111320]; }
  /* ближайшая точка трека и азимут на точку трека в `ahead` метрах дальше по ходу дня */
  function alongRoute(p, ahead) {
    var best = null;
    state.route.days.forEach(function (d) { d.coords.forEach(function (c, i) { var m = distM(p, c); if (!best || m < best.m) best = { m: m, d: d, i: i }; }); });
    var cs = best.d.coords, acc = 0, j = best.i;
    while (j < cs.length - 1 && acc < ahead) { acc += distM(cs[j], cs[j + 1]); j++; }
    return { eye: cs[best.i].slice(), bearing: bearingTo(cs[best.i], cs[j]) };
  }
  var trailEl = document.querySelector(".ktrail");
  var trail = {
    D: TRAIL_D,
    /* камера по положению глаза: eye [lng, lat], alt — высота глаза в метрах рельефа карты (с учётом exaggeration) */
    cam: function (t) {
      var H = map.getContainer().clientHeight, fov = (map.transform && map.transform.fovInRadians) || TRAIL_FOV;
      /* в меркаторских единицах, как считает сам MapLibre: метры → единицы по масштабу широты глаза */
      var D = trail.D, M = maplibregl.MercatorCoordinate, E = M.fromLngLat(t.eye), u = E.meterInMercatorCoordinateUnits(), C;
      for (;;) {
        var hz = D * Math.sin(t.pitch * D2R) * u;
        C = new M(E.x + Math.sin(t.bearing * D2R) * hz, E.y - Math.cos(t.bearing * D2R) * hz).toLngLat();
        /* центр за краем листа рельефа → ближние тайлы не рисуются (полосы снизу); тогда центр ближе, но не ближе TRAIL_DMIN */
        if (D <= TRAIL_DMIN || (C.lng > DEM_BOUNDS[0] && C.lng < DEM_BOUNDS[2] && C.lat > DEM_BOUNDS[1] && C.lat < DEM_BOUNDS[3])) break;
        D = Math.max(TRAIL_DMIN, D * 0.85);
      }
      /* зум: расстояние камера–центр в пикселях = D в метрах × пикселей на метр мира (worldSize = 512·2^z) */
      var zoom = Math.log(0.5 * H / Math.tan(fov / 2) / (D * u * 512)) / Math.LN2;
      return { center: [C.lng, C.lat], zoom: zoom, pitch: t.pitch, bearing: t.bearing, roll: 0, elevation: t.alt - D * Math.cos(t.pitch * D2R) };
    },
    /* высота глаза: максимум рельефа в радиусе EYE_R + рост. Сетка 3D-рельефа грубее DEM (ячейка ~70 м), и на седловине или склоне
       глаз «точно на 2 м» оказывается под сеткой — снизу экрана полосы. Поэтому берётся максимум по окрестности: фактическая
       высота глаза над точкой — от 2 м на ровном до нескольких десятков метров на склоне (state.trail.over). */
    eyeAlt: function (eye) {
      var g = map.queryTerrainElevation(eye) || 0;
      for (var a = 0; a < 360; a += 30) EYE_R.forEach(function (m) { var h = map.queryTerrainElevation(moveM(eye, a, m)); if (h != null && h > g) g = h; });
      return g + EYE_H * EXAG;
    },
    /* Шаг 7b: то же по детальному DEM (z12–13), если он есть в точке; иначе — по рельефу карты.
       Отдаёт { alt — высота глаза с exaggeration, ground — земля в точке, м } */
    eyeAltHi: function (eye) {
      var pts = [eye];
      for (var a = 0; a < 360; a += 30) EYE_R.forEach(function (m) { pts.push(moveM(eye, a, m)); });
      return Promise.all(pts.map(demAt)).then(function (hs) {
        if (hs[0] == null) { var g0 = map.queryTerrainElevation(eye) || 0; return { alt: trail.eyeAlt(eye), ground: g0 / EXAG }; }
        return { alt: (Math.max.apply(null, hs) + EYE_H) * EXAG, ground: hs[0] };
      }).catch(function (er) {
        console.warn("[karta] dem hi", er);
        return { alt: trail.eyeAlt(eye), ground: (map.queryTerrainElevation(eye) || 0) / EXAG };
      });
    },
    handlers: ["dragPan", "dragRotate", "scrollZoom", "boxZoom", "doubleClickZoom", "touchZoomRotate", "touchPitch", "keyboard"],
    interact: function (on) { trail.handlers.forEach(function (h) { if (map[h]) map[h][on ? "enable" : "disable"](); }); },
    layers: function (vis) {
      state.layers.concat(state.dots, LIVE, ["sel"]).forEach(function (l) { if (map.getLayer(l)) map.setLayoutProperty(l, "visibility", vis); });
    },
    fill: function (f) {
      var p = f.properties, fig = trailEl.querySelector(".ktrail-art");
      fig.textContent = "";
      if (p.icon && pts.art.indexOf(p.icon) >= 0) { var img = el("img"); img.src = "art/" + p.icon; img.alt = ""; fig.appendChild(img); fig.hidden = false; }
      else fig.hidden = true;
      trailEl.querySelector(".ktrail-k").textContent = T.trailOf;
      trailEl.querySelector(".ktrail-t").textContent = txt(p.title) || p.id;
      trailEl.querySelector(".ktrail-h").textContent = T.trailHint;
      trailEl.querySelector("[data-act=trail-back]").textContent = "← " + T.back;
    },
    enter: function (id) {
      var cfg = TRAIL[id], f = pts.raw[id];
      if (!cfg || !f || state.trail || !state.route) return;
      var was2d = !state.is3d;
      if (was2d) set3d(true);
      var eye = f.geometry.coordinates.slice(), brg;
      if (cfg.look) brg = bearingTo(eye, pts.raw[cfg.look].geometry.coordinates);
      else { var a = alongRoute(eye, cfg.along); eye = a.eye; brg = a.bearing; }
      if (cfg.fwd) eye = moveM(eye, brg, cfg.fwd); // Шаг 7b: шаг вперёд по взгляду — с открытого места, без склона впритык
      var t = state.trail = { id: id, eye: eye, bearing: brg, pitch: 84, ready: false, look: cfg.look, was2d: was2d,
        saved: { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() } };
      closeCard();
      trail.fill(f);
      kartaEl.classList.add("is-trail");
      trailEl.hidden = false;
      trail.interact(false);
      trail.layers("none");
      t.fov0 = map.transform.fov;
      map.setTerrain({ source: "demhi", exaggeration: EXAG }); // Шаг 7b: детальный рельеф только на время режима
      map.setSky(SKY_TRAIL);
      if (map.getLayer("cont")) map.setPaintProperty("cont", "line-opacity", 0.5); // вблизи горизонтали тоньше — как карандаш, не штрихи
      /* 1) подлёт: обычной камерой к месту, лицом по азимуту */
      map.flyTo({ center: eye, zoom: 13, pitch: 62, bearing: brg, duration: 2000, essential: true });
      map.once("moveend", function () { trail.whenLoaded(t, 2500, function () {
        if (state.trail !== t) return;
        /* 2) спуск на тропу: высота глаза и наклон — по детальному рельефу под камерой */
        trail.eyeAltHi(eye).then(function (E) {
        if (state.trail !== t) return;
        t.alt = E.alt;
        t.over = Math.round(t.alt / EXAG - E.ground); // метров над землёй в точке, без exaggeration
        if (t.look) {
          var L = pts.raw[t.look], top = (L.properties.elevation_m || 0) * EXAG, dm = distM(eye, L.geometry.coordinates);
          /* Шаг 7b: взгляд не выше горизонта (≤ 90°, было до 104° — у Гангапурны 102°, под ногами пусто, стена выше кадра).
             Вершина — на TRAIL_TOP верхней половины кадра; если не помещается, кадр расширяется по вертикали до TRAIL_FOV_MAX°:
             у Гангапурны стена целиком и долина под ней, у Торонг-Ла и Дхаулагири угол обзора прежний. */
          var ang = Math.atan2(top - t.alt, dm) * R2D;
          t.pitch = Math.max(78, Math.min(TRAIL_LOOK_MAX, 90 + ang - 9));
          var need = ang - (t.pitch - 90);
          t.fov = Math.max(t.fov0, Math.min(TRAIL_FOV_MAX, 2 * Math.atan(Math.tan(need * D2R) / TRAIL_TOP) * R2D));
        }
        var from = trail.now();
        t.bounds = map.getMaxBounds();
        map.setMaxBounds(null); // центр камеры вынесен на 30 км — рамка карты не должна его сдвигать
        map.setCenterClampedToGround(false);
        map.setMaxZoom(20); map.setMaxPitch(TRAIL_PMAX);
        var ready = function () { if (state.trail === t) { t.ready = true; trail.apply(); } };
        if (from) trail.fly(from, t, 2400, ready); else ready();
        });
      }); });
    },
    /* дождаться тайлов рельефа под камерой (не дольше ms) */
    whenLoaded: function (t, ms, fn) {
      var t0 = performance.now();
      (function wait() {
        if (state.trail !== t) return;
        if (map.areTilesLoaded() || performance.now() - t0 > ms) fn(); else setTimeout(wait, 100);
      })();
    },
    /* текущее положение глаза камеры (внутренний transform MapLibre 5; без него анимация спуска пропускается) */
    now: function () {
      var tr = map.transform;
      if (!tr || !tr.getCameraLngLat || !tr.getCameraAltitude) return null;
      var ll = tr.getCameraLngLat();
      return { eye: [ll.lng, ll.lat], alt: tr.getCameraAltitude(), bearing: map.getBearing(), pitch: map.getPitch(), fov: tr.fov };
    },
    /* перелёт глаза a → b: каждый кадр — jumpTo по trail.cam. Штатный easeTo между такими камерами (центр уезжает на 30 км,
       наклон > 90°) в MapLibre 5.24 на узком экране падает в отрисовке — поэтому анимация своя. */
    fly: function (a, b, ms, done) {
      var t0 = performance.now(), token = trail.token = {};
      var db = ((b.bearing - a.bearing) % 360 + 540) % 360 - 180;
      function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
      (function step() {
        if (trail.token !== token) return;
        var x = Math.min(1, (performance.now() - t0) / ms), e = ease(x);
        try {
          if (a.fov && b.fov) map.setVerticalFieldOfView(a.fov + (b.fov - a.fov) * e);
          map.jumpTo(trail.cam({ eye: [a.eye[0] + (b.eye[0] - a.eye[0]) * e, a.eye[1] + (b.eye[1] - a.eye[1]) * e],
            alt: a.alt + (b.alt - a.alt) * e, bearing: a.bearing + db * e, pitch: a.pitch + (b.pitch - a.pitch) * e }));
        } catch (er) { console.warn("[karta] trail", er); x = 1; }
        if (x < 1) requestAnimationFrame(step); else if (done) done();
      })();
    },
    apply: function () {
      var t = state.trail;
      if (!t || !t.ready) return;
      if (t.fov && map.transform.fov !== t.fov) map.setVerticalFieldOfView(t.fov);
      map.jumpTo(trail.cam(t));
    },
    turn: function (db, dp) {
      var t = state.trail;
      if (!t || !t.ready) return;
      t.bearing = ((t.bearing + db) % 360 + 360) % 360;
      t.pitch = Math.max(TRAIL_PMIN, Math.min(TRAIL_PMAX - 1, t.pitch + dp));
      if (!trail.raf) trail.raf = requestAnimationFrame(function () { trail.raf = 0; trail.apply(); });
      trailEl.classList.add("is-looked");
    },
    key: function (e) {
      var k = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key];
      if (e.key === "Escape") { trail.exit(); e.preventDefault(); }
      else if (k) { trail.turn(k[0], k[1]); e.preventDefault(); }
    },
    exit: function () {
      var t = state.trail;
      if (!t) return;
      state.trail = null;
      trail.token = null;
      map.stop();
      trailEl.hidden = true;
      trailEl.classList.remove("is-looked");
      kartaEl.classList.remove("is-trail");
      /* подъём: глаз отходит назад и вверх — туда, где стояла бы обычная камера (центр под глазом, z 13, наклон 62°),
         затем центр снова «на земле», прежние ограничения и полёт к камере, с которой открыли вид */
      var H = map.getContainer().clientHeight, fov = (map.transform && map.transform.fovInRadians) || TRAIL_FOV;
      var g = map.queryTerrainElevation(t.eye) || 0, brg = map.getBearing();
      var d13 = 0.5 * H / Math.tan(fov / 2) * 40075016.686 * Math.cos(t.eye[1] * D2R) / (512 * Math.pow(2, 13));
      var up = { eye: moveM(t.eye, brg + 180, d13 * Math.sin(62 * D2R)), alt: g + d13 * Math.cos(62 * D2R), bearing: brg, pitch: 62, fov: t.fov0 };
      var from = trail.now();
      function back() {
        if (state.trail) return;
        if (t.fov0) map.setVerticalFieldOfView(t.fov0);
        map.setTerrain({ source: "dem", exaggeration: EXAG });
        map.setCenterClampedToGround(true);
        map.jumpTo({ center: t.eye, zoom: 13, pitch: 62, bearing: brg, roll: 0 });
        map.setMaxPitch(MAX_PITCH); map.setMaxZoom(14.5);
        if (t.bounds) map.setMaxBounds(t.bounds);
        map.setSky(SKY_MAP);
        if (map.getLayer("cont")) map.setPaintProperty("cont", "line-opacity", 1);
        trail.layers("visible");
        trail.interact(true);
        map.flyTo(Object.assign({ duration: 1600, essential: true }, t.saved));
        if (t.was2d) map.once("moveend", function () { if (!state.trail) set3d(false); });
        openCard(t.id, true);
      }
      if (from && t.ready) trail.fly(from, up, 1100, back); else { trail.token = null; back(); }
    }
  };
  state.trailApi = trail;
  (function () {
    var box = map.getCanvasContainer(), g = null;
    box.addEventListener("pointerdown", function (e) {
      if (!state.trail || !state.trail.ready) return;
      g = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try { box.setPointerCapture(e.pointerId); } catch (er) { /* старые WebKit */ }
      e.preventDefault();
    });
    box.addEventListener("pointermove", function (e) {
      if (!g || e.pointerId !== g.id) return;
      /* «тянем мир»: палец вправо — взгляд влево; градусы на пиксель — по вертикальному углу обзора */
      var k = TRAIL_FOV * R2D / map.getContainer().clientHeight;
      trail.turn(-(e.clientX - g.x) * k, (e.clientY - g.y) * k);
      g.x = e.clientX; g.y = e.clientY;
    });
    function up(e) { if (g && e.pointerId === g.id) g = null; }
    box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    box.addEventListener("wheel", function (e) { if (state.trail) e.preventDefault(); }, { passive: false });
  })();

  /* ---------- Шаг 7: где это — мини-карта Непала ----------
     Контур Непала (Natural Earth 50m, упрощённый), красный прямоугольник — лист этой карты, точка — Катманду.
     Видна на обзоре, тает при приближении (z 10.2 → 10.8); клик — «Всё Кольцо». */
  var insetEl = document.querySelector(".kinset");
  fetch("data/nepal_inset.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    var x0 = 80, x1 = 88.3, y0 = 26.3, y1 = 30.5, W = 150, k = W / (x1 - x0), Hh = Math.round((y1 - y0) * k * 1.12);
    function px(c) { return [((c[0] - x0) * k).toFixed(1), ((y1 - c[1]) * k * 1.12).toFixed(1)]; }
    var path = d.nepal.map(function (c, i) { var q = px(c); return (i ? "L" : "M") + q[0] + " " + q[1]; }).join("") + "Z";
    var a = px([d.sheet[0], d.sheet[3]]), b = px([d.sheet[2], d.sheet[1]]), kt = px(d.kathmandu);
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + Hh); svg.setAttribute("width", W); svg.setAttribute("height", Hh);
    svg.innerHTML = '<path d="' + path + '" fill="none" stroke="' + INK + '" stroke-width="1" stroke-linejoin="round"/>' +
      '<rect x="' + a[0] + '" y="' + a[1] + '" width="' + (b[0] - a[0]).toFixed(1) + '" height="' + (b[1] - a[1]).toFixed(1) + '" fill="' + ACCENT + '" fill-opacity=".85"/>' +
      '<circle cx="' + kt[0] + '" cy="' + kt[1] + '" r="2" fill="' + INK + '"/>';
    var btn = el("button", "kinset-b"); btn.type = "button"; btn.setAttribute("data-act", "inset");
    btn.setAttribute("aria-label", LANG === "en" ? "Nepal — where this map is" : "Непал — где эта карта");
    btn.appendChild(svg);
    btn.appendChild(el("span", "kinset-t", LANG === "en" ? "Nepal" : "Непал"));
    btn.appendChild(el("span", "kinset-k", LANG === "en" ? "Kathmandu" : "Катманду"));
    btn.querySelector(".kinset-k").style.left = (+kt[0] - 46) + "px";
    btn.querySelector(".kinset-k").style.top = (+kt[1] + 3) + "px";
    insetEl.appendChild(btn);
    insetUpd();
  }).catch(function () {});
  function insetUpd() {
    var v = state.trail ? 0 : 1 - ramp(map.getZoom(), 10.2, 10.8);
    insetEl.style.opacity = v.toFixed(2); insetEl.hidden = v <= 0;
  }
  map.on("zoom", insetUpd);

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
      case "trail": if (state.card) trail.enter(state.card); break;
      case "trail-back": trail.exit(); break;
      case "sky": openCard(b.getAttribute("data-id"), true); break;
      case "inset": days.clear(); closeCard(); resetCam(true); break;
    }
  });
  document.querySelector("[data-act=dim]").setAttribute("aria-pressed", "false");

  document.addEventListener("keydown", function (e) {
    if (state.trail) { trail.key(e); return; }
    if (e.key === "Escape") closeCard();
  });
  cardEl.querySelector("[data-act=close]").setAttribute("aria-label", T.close);
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { map.resize(); ribbonEdges(); trail.apply(); }, 120); });
})();
