# SPEC — 3D арт-карта Кольца Аннапурны
> Сохранено из задачи Алины 27.12.2026 (Шаг 1). Источник правды для следующих шагов.

### 1. Расположение и стек
- **Папка проекта (в `shikut.com_repo`):** `nepal/issledovaniya/karta/`
- **ЗАПРЕЩЕНО трогать:** `nepal/issledovaniya/programma/index.html` и `nepal/en/issledovaniya/programma/index.html` (их параллельно правит другой исполнитель).
- **Переиспользуемые файлы (только чтение):**
  - Трек: `../programma/ring_route.json`
  - Рельеф DEM: `../programma/dem/{z}/{x}/{y}.png` (новые тайлы z12–13 НЕ добавлять, чтобы не раздувать `.git`)
  - Локальные шрифты: `/fonts/jost-*.woff2` (UI), `../../fonts/` (`PT Mono`, `Lora`, `Caveat`)
- **Стек:** Чистый статический HTML + CSS + Vanilla JS (без npm, без сборщика, без TypeScript).
- **Библиотеки:** `MapLibre GL JS 5.24.0` (cdnjs) + `maplibre-contour 0.1.1` (jsDelivr).
- **Языки (RU/EN):** Одна страница `karta/index.html`, язык через `?lang=en` (по умолчанию `ru`). Все тексты точек — в `data/points.json` в формате `{ "ru": "...", "en": "..." }`.

### 2. ЖЁСТКИЙ ЗАПРЕТ НА ГРАФИКУ КОДОМ (Критическое правило)
Всю художественную графику, иллюстрации и текстуры создаёт дизайнер отдельно (в Gemini) и передаёт готовыми растровыми WebP-файлами.
- **КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО:** рисовать кодом (`<svg>`, `<canvas>`, CSS-фигуры) горы, деревья, водопады, птиц, травы, камни, ступы, флажки, компасы и любой декор; использовать эмодзи или плоские UI-иконки вместо иллюстраций; подключать спутниковые подложки (`sat_00…sat_11`).
- **РАЗРЕШЕНО:** геометрия трека (пунктир по `ring_route.json`), векторные горизонтали `maplibre-contour`, мягкий WebGL `hillshade`, 1px технические кнопки (`+`, `–`, `3D/2D`, `×`). До загрузки финальных WebP использовать только нейтральные технические заглушки (пунктирная рамка с текстом `id` файла).

### 3. Визуальный стиль (Style Bible)
- **Основа карты:** тёплая бумага `#F5F1E8` + мягкий `hillshade` + тонкие графитовые горизонтали `#1B1A18` + оверлей текстуры бумаги (`mix-blend-mode: multiply`, `pointer-events: none`).
- **Трек:** пунктир-следы `#1B1A18`, выбранный день подсвечивается терракотой `#B84A2E`.
- **Карточка полевого дневника:** боковая панель справа на десктопе (до 360px) и выезжающая bottom sheet на мобильном; фон `#F9F6EF` с еле заметной сеткой в точку (dot-grid).

### 4. Производительность и 3 уровня зума (Semantic Zoom)
- **Никаких DOM-маркеров (`new maplibregl.Marker()`):** все 30–80 иллюстраций рендерятся строго через WebGL `symbol`-слои (`map.loadImage` / `map.addImage`).
- **Без перекрытий:** нативные коллизии MapLibre (`text-allow-overlap: false`, `text-optional: true`, `text-halo-color: "#F5F1E8"`).
- **Точки привязки:** `peak`, `landmark`, `waterfall` → `icon-anchor: "bottom"`; `bird`, `flora`, `stone`, `phenomenon` → `icon-anchor: "center"`.
- **Уровни зума:**
  1. Макро (`z 8.5–10.6`): силуэт кольца, главные пики (`peak`), 6–8 ключевых деревень (`village`).
  2. Мезо (`z 10.6–12.2`): водопады, ступы/монастыри, перевалы, дни трека.
  3. Микро (`z 12.2+`): птицы, травы/цветы, камни, локальные явления (с ленивой подгрузкой WebP).

### 5. Google Earth и экспорт трека
- Кнопка «Открыть в Google Earth» с динамической ссылкой по текущим координатам камеры (`https://earth.google.com/web/@{lat},{lng},{alt}a,{dist}d,35y,{bearing}h,{pitch}t,0r`).
- Кнопка «Скачать трек (.kml)» через стандартный браузерный `Blob` (убрать зависимость от `window.claude.use("downloads")`).

### 6. Схема данных (`nepal/issledovaniya/karta/data/points.json`)
GeoJSON `FeatureCollection`, где у каждой точки в `properties`:
`id`, `category` (`peak` | `village` | `waterfall` | `landmark` | `bird` | `flora` | `stone` | `phenomenon`), `tier` (`1` | `2` | `3`), `anchor` (`"bottom"` | `"center"`), `icon` (имя `.webp`), `iconScale`, `elevation_m`, `day`, `chance`, `season` (`{ru, en}`), `title` (`{ru, en}`), `subtitle` (`{ru, en}`), `note` (`{ru, en}`), `facts` (`{ru: [], en: []}`).

### 7. Конвейер графики (на одном из следующих шагов)
Скрипт `process_art.py` (Python 3.9 + Pillow + numpy + cv2 + cwebp) будем хранить ВНЕ git-репозитория (`Spatial Experience/Система/рабочие/karta_art/`), чтобы не раздувать `.git`.
