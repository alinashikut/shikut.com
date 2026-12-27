/* Карта Кольца Аннапурны — Шаг 3: рельеф (чистая копия DEM в ./dem), горизонтали, трек, Google Earth, KML,
   точки data/points.json — только WebGL symbol-слои, 3 уровня зума. Карточка дневника — Шаг 4. */
(function () {
  "use strict";

  var LANG = /(?:^|[?&])lang=en(?:&|$)/.test(location.search) ? "en" : "ru";
  var T = {
    ru: { title: "Карта Кольца Аннапурны", reset: "Всё Кольцо", earth: "Открыть в Google Earth", kml: "Скачать трек (.kml)",
          zin: "Приблизить", zout: "Отдалить", to2d: "2D", to3d: "3D", map: "Карта Кольца Аннапурны",
          err: "Карта не загрузилась. Обновите страницу или откройте её в другом браузере.",
          day: "День", kmlName: "Кольцо Аннапурны — наш трек", kmlDesc: "Весна 2027 · 30.03–15.04 · shikut.com" },
    en: { title: "Annapurna Circuit map", reset: "Whole circuit", earth: "Open in Google Earth", kml: "Download track (.kml)",
          zin: "Zoom in", zout: "Zoom out", to2d: "2D", to3d: "3D", map: "Annapurna Circuit map",
          err: "The map did not load. Refresh the page or open it in another browser.",
          day: "Day", kmlName: "Annapurna Circuit — our track", kmlDesc: "Spring 2027 · 30 Mar – 15 Apr · shikut.com" }
  }[LANG];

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
  function inkA(a) {
    var h = INK.replace("#", "");
    return "rgba(" + parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) + "," + a + ")";
  }

  var DEM_URL = new URL("./dem/{z}/{x}/{y}.png", location.href).href.replace(/%7B/g, "{").replace(/%7D/g, "}");
  var ROUTE_URL = "../programma/ring_route.json";
  /* Один «лист» карты: тайл z9 375/213. Внутри него у DEM есть все соседи (maplibre-contour читает 3×3),
     поэтому рельеф, тень и горизонтали обрываются по одной и той же границе, а весь трек внутри. */
  var DEM_BOUNDS = [83.6720, 28.3045, 84.3749, 28.9215];
  var EXAG = 1.4, PITCH3D = 50, BEARING3D = -12;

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
      minZoom: 8.3, maxZoom: 14.5, maxPitch: 70,
      maxBounds: [[83.35, 28.05], [84.7, 29.15]],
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
  function pad() {
    var w = map.getContainer().clientWidth, h = map.getContainer().clientHeight;
    return w < 600 ? { top: 70, bottom: 110, left: 24, right: 64 } : { top: Math.round(h * .12), bottom: Math.round(h * .12), left: Math.round(w * .1), right: Math.round(w * .1) };
  }

  var routeP = fetch(ROUTE_URL).then(function (r) { if (!r.ok) throw new Error("ring_route.json " + r.status); return r.json(); });

  map.on("load", function () {
    routeP.then(function (R) {
      state.route = R;
      state.bounds = boundsOf(R);
      map.addSource("route", { type: "geojson", data: routeGeo(R), tolerance: 0.25 });
      /* подложка-«бумага» под пунктиром, чтобы следы читались поверх горизонталей */
      map.addLayer({ id: "route-halo", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": PAPER, "line-opacity": 0.75, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 4, 13, 7] } });
      map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": INK, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.6, 13, 2.6], "line-dasharray": [0.1, 2.2] } });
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
  var ZS = [8.5, Z2, Z3, 14], ICON = [0.62, 0.8, 1, 1.2], TXT = [10.5, 11.5, 12.5, 13];
  function byZoom(vals) { var e = ["interpolate", ["linear"], ["zoom"]]; ZS.forEach(function (z, i) { e.push(z, vals[i]); }); return e; }
  /* подпись под иконкой: у центральной — на половину высоты иконки ниже точки, у нижней — сразу под точкой */
  function textOffset() {
    var e = ["interpolate", ["linear"], ["zoom"]];
    ZS.forEach(function (z, i) {
      var em = Math.round((52 / 2 * ICON[i] / TXT[i] + 0.2) * 100) / 100;
      e.push(z, ["case", ["==", ["get", "anchor"], "center"], ["literal", [0, em]], ["literal", [0, 0.3]]]);
    });
    return e;
  }
  function fadeIn(tier) {
    return tier === 1 ? 1 : ["interpolate", ["linear"], ["zoom"], (tier === 2 ? Z2 : Z3) - FADE, 0, tier === 2 ? Z2 : Z3, 1];
  }
  function minZ(tier) { return tier === 1 ? 0 : (tier === 2 ? Z2 : Z3) - FADE; }

  var pts = { groups: {}, loading: {}, art: [], images: { art: 0, stub: 0 } };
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
  function prep(f) {
    var p = f.properties, cat = p.category;
    return { type: "Feature", geometry: f.geometry, properties: {
      id: p.id, cat: cat, tier: +p.tier, icon: p.icon || "",
      img: cat === "village" ? "" : "ic-" + p.id,
      anchor: p.anchor || (CENTER[cat] ? "center" : "bottom"),
      label: (p.title && (p.title[LANG] || p.title.ru)) || p.id,
      sub: cat === "peak" && p.elevation_m ? fmtM(p.elevation_m) : "",
      /* меньше — важнее: tier, внутри tier — пики, затем находки */
      sort: +p.tier * 10 + (cat === "peak" ? 0 : 1)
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

  /* порядок слоёв снизу вверх; MapLibre расставляет символы сверху вниз, поэтому tier 1 выигрывает коллизии */
  var ORDER = ["t3", "t2", "v2", "v1", "t1"];
  function beforeOf(key) {
    for (var i = ORDER.indexOf(key) + 1; i < ORDER.length; i++) if (map.getLayer("pts-" + ORDER[i])) return "pts-" + ORDER[i];
    return undefined;
  }
  var HALO = { "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 1.6, "text-halo-blur": 0.4 };
  function addLayer(key, feats, tier, village) {
    map.addSource("pts-" + key, { type: "geojson", data: { type: "FeatureCollection", features: feats } });
    var op = fadeIn(tier), L;
    if (village) {
      L = { id: "pts-" + key, type: "symbol", source: "pts-" + key, minzoom: minZ(tier),
        layout: {
          "text-field": ["get", "label"], "text-font": FONT, "text-size": byZoom([10, 10.5, 11.5, 12]),
          "text-transform": "uppercase", "text-letter-spacing": 0.12,
          "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 0.45, "text-justify": "auto",
          "text-allow-overlap": false, "text-padding": 3, "symbol-sort-key": ["get", "sort"]
        },
        paint: Object.assign({ "text-opacity": op }, HALO) };
    } else {
      L = { id: "pts-" + key, type: "symbol", source: "pts-" + key, minzoom: minZ(tier),
        layout: {
          "icon-image": ["get", "img"], "icon-size": byZoom(ICON), "icon-anchor": ["get", "anchor"],
          /* сцена (tier 1) видна всегда; tier 2/3 уступают место тем, кто важнее */
          "icon-allow-overlap": tier === 1, "icon-padding": 2,
          "text-field": ["case", ["==", ["get", "sub"], ""], ["get", "label"],
            ["format", ["get", "label"], {}, "\n", {}, ["get", "sub"], { "font-scale": 0.82 }]],
          "text-font": FONT, "text-size": byZoom(TXT), "text-anchor": "top", "text-offset": textOffset(),
          "text-max-width": 8, "text-line-height": 1.15, "text-padding": 2,
          "text-optional": true, "text-allow-overlap": false, "symbol-sort-key": ["get", "sort"]
        },
        paint: Object.assign({ "icon-opacity": op, "text-opacity": op }, HALO) };
    }
    map.addLayer(L, beforeOf(key));
  }
  function loadTier(tier) {
    if (pts.loading[tier] || !pts.all) return pts.loading[tier];
    var t0 = performance.now();
    var finds = pts.all.filter(function (f) { return f.properties.tier === tier && f.properties.cat !== "village"; });
    var vill = pts.all.filter(function (f) { return f.properties.tier === tier && f.properties.cat === "village"; });
    pts.loading[tier] = Promise.all(finds.map(function (f) { return addIcon(f.properties); })).then(function () {
      if (vill.length) addLayer("v" + tier, vill, tier, true);
      addLayer("t" + tier, finds, tier, false);
      pts.groups[tier] = { icons: finds.length, villages: vill.length, ms: Math.round(performance.now() - t0), atZoom: +map.getZoom().toFixed(2) };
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
      pts.all = d.features.filter(function (f) {
        var p = f.properties;
        return f.geometry && f.geometry.coordinates && !p.label_by; // подпись деревни, совпадающая с иконкой, не дублируется
      }).map(prep);
      /* на старте — только tier 1; tier 2/3 подгружаются, когда пользователь сам приближает карту */
      return loadTier(1).then(function () { map.on("zoom", want); });
    }).catch(fail);
  } };

  /* ---------- камера и кнопки ---------- */
  function resetCam(animate) {
    if (!state.bounds) return;
    map.fitBounds(state.bounds, { padding: pad(), pitch: state.is3d ? PITCH3D : 0, bearing: state.is3d ? BEARING3D : 0, duration: animate ? 900 : 0, maxZoom: 11.5 });
  }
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
      case "reset": resetCam(true); break;
      case "earth": window.open(earthUrl(), "_blank", "noopener"); break;
      case "kml": downloadKml(); break;
    }
  });
  document.querySelector("[data-act=dim]").setAttribute("aria-pressed", "false");

  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { map.resize(); }, 120); });
})();
