/* Карта Кольца Аннапурны — Шаг 2 (greybox): рельеф, горизонтали, трек, Google Earth, KML.
   Точки (data/points.json) и карточки дневника — Шаги 3–4, здесь не подключены. */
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
  var PAPER = cssVar("--paper") || "#F5F1E8";
  var INK = cssVar("--ink") || "#1B1A18";
  function inkA(a) {
    var h = INK.replace("#", "");
    return "rgba(" + parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) + "," + a + ")";
  }

  var DEM_URL = new URL("../programma/dem/{z}/{x}/{y}.png", location.href).href.replace(/%7B/g, "{").replace(/%7D/g, "}");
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
    }).catch(fail);
  });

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
