/* YandexCoordsTv 2.0 — MODX 3 manager. No geocoding, no external JS. */
(function (global) {
    'use strict';
    const POS = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
    const LIMIT = 85.05112878;
    const DEFAULT = [55.753994, 37.622093];
    const strings = {
        en: { invalid: 'Enter latitude, longitude (e.g. 55.75,37.62).', error: 'Map unavailable. You can still enter coordinates manually.', outside: 'Saved point is outside the map projection; manual input remains available.', hint: 'Click on the map or drag the marker to choose coordinates.' },
        ru: { invalid: 'Введите широту, долготу (например, 55.75,37.62).', error: 'Карта недоступна. Координаты можно ввести вручную.', outside: 'Точка вне проекции карты; доступен ручной ввод.', hint: 'Нажмите на карту или перетащите метку.' }
    };
    const instances = new Map();
    function parse(value) {
        const parts = String(value).trim().split(',').map(x => x.trim());
        if (parts.length !== 2 || !parts.every(x => POS.test(x))) return null;
        const [lat, lon] = parts.map(Number);
        return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? [lat, lon] : null;
    }
    function format(lat, lon) {
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90) return null;
        const normalized = ((lon + 180) % 360 + 360) % 360 - 180;
        return [lat, normalized].map(n => String(Number(n.toFixed(6)))).join(',');
    }
    function tileUrl(key, lang, coords) {
        return 'https://tiles.api-maps.yandex.ru/v1/tiles/?apikey=' + encodeURIComponent(key)
            + '&lang=' + (lang === 'ru' ? 'ru_RU' : 'en_US')
            + '&x=' + coords.x + '&y=' + coords.y + '&z=' + coords.z
            + '&l=map&projection=web_mercator&maptype=map';
    }
    // Throttle tile requests from all widgets in this manager page. Other users/tabs
    // share the account quota; site owners must monitor total RPS in Yandex.
    let queue = [], timer = null;
    function schedule() {
        if (timer !== null || !queue.length) return;
        timer = global.setTimeout(function () {
            timer = null;
            const job = queue.shift();
            if (job && !job.cancelled) job.run();
            schedule();
        }, 40);
    }
    function limitedLayer(L, key, lang, loaded, failed) {
        const Layer = L.GridLayer.extend({
            createTile: function (coords, done) {
                const tile = document.createElement('img');
                tile.alt = '';
                tile.referrerPolicy = 'strict-origin-when-cross-origin';
                const job = {
                    cancelled: false,
                    run: function () {
                        tile.onload = function () { loaded(); done(null, tile); };
                        tile.onerror = function () { failed(); done(new Error('Tile unavailable'), tile); };
                        tile.src = tileUrl(key, lang, coords);
                    }
                };
                tile.yctJob = job;
                queue.push(job);
                schedule();
                return tile;
            }
        });
        return new Layer({ maxZoom: 20, minZoom: 0, updateWhenIdle: true, updateWhenZooming: false, keepBuffer: 0 })
            .on('tileunload', function (event) {
                const job = event.tile.yctJob;
                if (job) {
                    job.cancelled = true;
                    queue = queue.filter(item => item !== job);
                }
                event.tile.onload = event.tile.onerror = null;
            });
    }
    function mount(wrapper) {
        if (instances.has(wrapper)) return;
        const input = wrapper.querySelector('.yandexcoordstv__input');
        const status = wrapper.querySelector('.yandexcoordstv__status');
        const canvas = wrapper.querySelector('.yandexcoordstv__map');
        const runtimeWarning = wrapper.querySelector('.yandexcoordstv__runtime-warning');
        const initWarning = wrapper.querySelector('.yandexcoordstv__init-warning');
        function showWarning(kind) {
            if (runtimeWarning) runtimeWarning.hidden = kind !== 'tiles';
            if (initWarning) initWarning.hidden = kind !== 'init';
        }
        if (!input || !status || !canvas) return;
        const lang = wrapper.dataset.yctLang === 'ru' ? 'ru' : 'en';
        const t = strings[lang];
        const key = wrapper.dataset.yctKey || '';
        // Discard the key attribute after reading. Tiles API keys are explicitly
        // browser-side, restricted to allowed origins in the provider console.
        wrapper.removeAttribute('data-yct-key');
        let field = null, map = null, marker = null, resize = null;
        let mapStarted = false, tilesReady = false, tilesFailed = false;
        function validator(value) {
            if (String(value).trim() === '') return true; // Ext handles allowBlank.
            if (!parse(value)) return t.invalid;
            const regex = wrapper.dataset.yctRegex;
            if (regex) {
                try {
                    if (!new RegExp(regex).test(value)) return wrapper.dataset.yctRegextext || t.invalid;
                } catch (_) {
                    return wrapper.dataset.yctRegextext || t.invalid;
                }
            }
            return true;
        }
        function markDirty() {
            if (global.MODx && typeof global.MODx.fireResourceFormChange === 'function') {
                global.MODx.fireResourceFormChange();
            }
        }
        function setMarker(point) {
            if (!map) return;
            if (!point || Math.abs(point[0]) > LIMIT) {
                if (marker) { marker.remove(); marker = null; }
                if (point) status.textContent = t.outside;
                return;
            }
            if (marker) marker.setLatLng(point);
            else {
                marker = global.L.marker(point, {
                    draggable: true,
                    icon: global.L.icon({
                        iconUrl: wrapper.dataset.yctAssets + 'vendor/leaflet/images/marker-icon.png',
                        iconRetinaUrl: wrapper.dataset.yctAssets + 'vendor/leaflet/images/marker-icon-2x.png',
                        shadowUrl: wrapper.dataset.yctAssets + 'vendor/leaflet/images/marker-shadow.png',
                        iconSize: [25, 41], iconAnchor: [12, 41], shadowSize: [41, 41]
                    })
                }).addTo(map);
                marker.on('dragend', function () { if (tilesReady && !tilesFailed) selectPoint(marker.getLatLng()); else setMarker(parse(input.value)); });
            }
        }
        function selectPoint(latlng) {
            const value = format(latlng.lat, latlng.lng);
            if (value === null) return;
            // Save OUR point immediately, independently of tile/load/API success.
            // Ext field and native input both receive the exact same lat,lon string.
            if (field && typeof field.setValue === 'function') field.setValue(value);
            input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            markDirty();
            setMarker(parse(value));
            if (!tilesFailed) status.textContent = t.hint;
        }
        function sync() {
            if (!map) return;
            const point = parse(input.value);
            setMarker(point);
            if (point && Math.abs(point[0]) <= LIMIT) map.panTo(point);
        }
        function createMap() {
            const L = global.L;
            if (!L) { showWarning('init'); status.textContent = t.error; return; }
            canvas.hidden = false;
            const point = parse(input.value);
            map = L.map(canvas, { attributionControl: true, maxZoom: 20, worldCopyJump: true })
                .setView(point && Math.abs(point[0]) <= LIMIT ? point : DEFAULT, 9);
            map.attributionControl.setPrefix(false);
            const logo = L.DomUtil.create('a', 'yandexcoordstv__logo', canvas);
            logo.href = 'https://yandex.ru/maps/';
            logo.target = '_blank';
            logo.rel = 'noopener noreferrer';
            const image = L.DomUtil.create('img', '', logo);
            image.alt = lang === 'ru' ? 'Яндекс Карты' : 'Yandex Maps';
            image.src = wrapper.dataset.yctAssets + 'vendor/yandex/yndex_logo_' + lang + '.svg';
            L.DomEvent.disableClickPropagation(logo);
            limitedLayer(L, key, lang, function () { tilesReady = true; }, function () {
                tilesFailed = true;
                showWarning('tiles');
                status.textContent = t.error;
            }).addTo(map);
            map.on('click', function (event) {
                // Never persist a point picked on unavailable map tiles.
                if (tilesReady && !tilesFailed) selectPoint(event.latlng);
            });
            status.textContent = t.hint;
            setMarker(point);
        }
        function layoutMap() {
            if (!key) return;
            // MODX resource TVs and MIGX fields can mount inside hidden tabs or
            // windows. Start tiles automatically when the field becomes visible,
            // not when opening an unrelated Manager tab.
            if (global.ResizeObserver && (wrapper.clientWidth === 0 || wrapper.clientHeight === 0)) return;
            if (!mapStarted) {
                mapStarted = true;
                try {
                    createMap();
                } catch (_) {
                    if (map) { map.remove(); map = null; }
                    canvas.hidden = true;
                    showWarning('init');
                    status.textContent = t.error;
                }
            } else if (map) {
                map.invalidateSize({ pan: false });
            }
        }
        input.addEventListener('change', sync);
        input.addEventListener('input', markDirty);
        if (global.Ext && global.MODx && typeof global.MODx.load === 'function') {
            const next = global.Ext.getCmp(input.id);
            // MODX core TV convention (MIGX assigns a distinct ID to each rendered field).
            if (!next) {
                const cfg = {
                    xtype: 'textfield', id: input.id, itemId: input.id, applyTo: input.id,
                    enableKeyEvents: true, msgTarget: 'under', allowBlank: wrapper.dataset.yctBlank === '1',
                    validator: validator,
                    listeners: { keydown: markDirty, change: sync }
                };
                if (wrapper.dataset.yctMin) cfg.minLength = Number(wrapper.dataset.yctMin);
                if (wrapper.dataset.yctMax) cfg.maxLength = Number(wrapper.dataset.yctMax);
                field = global.MODx.load(cfg);
                // Normal resource form only. MIGX collects its Ext fields in its own window.
                if (!wrapper.closest('.x-window')) {
                    const panel = global.Ext.getCmp('modx-panel-resource');
                    if (panel && panel.getForm) panel.getForm().add(field);
                }
                if (typeof global.MODx.makeDroppable === 'function') global.MODx.makeDroppable(field);
            } else {
                field = next;
            }
        }
        instances.set(wrapper, function () {
            if (resize) resize.disconnect();
            if (map) map.remove();
            input.removeEventListener('change', sync);
            input.removeEventListener('input', markDirty);
            if (field && global.Ext && global.Ext.getCmp(input.id) === field && typeof field.destroy === 'function') {
                field.destroy();
            }
        });
        if (key) {
            if (global.ResizeObserver) {
                resize = new global.ResizeObserver(layoutMap);
                resize.observe(wrapper);
                resize.observe(canvas);
            }
            layoutMap();
        }
    }
    function scan() {
        instances.forEach((dispose, wrapper) => {
            if (!wrapper.isConnected) {
                instances.delete(wrapper);
                dispose();
            }
        });
        document.querySelectorAll('.yandexcoordstv__wrapper').forEach(mount);
    }
    function start() {
        scan();
        const observer = new MutationObserver(scan);
        observer.observe(document.body, { childList: true, subtree: true });
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { parse, format, tileUrl, mount, scan };
    } else if (!global.YandexCoordsTvStarted) {
        global.YandexCoordsTvStarted = true;
        if (global.Ext && global.Ext.onReady) global.Ext.onReady(start);
        else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
        else start();
    }
})(typeof window !== 'undefined' ? window : globalThis);
