'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const widget = require('../assets/components/yandexcoordstv/js/mgr/yandexcoordstv-v204pl.js');

test('parse existing text; reject invalid values and injected code', () => {
    assert.deepEqual(widget.parse(' 55.753994, 37.622093 '), [55.753994, 37.622093]);
    assert.deepEqual(widget.parse('-44.5,+20.3'), [-44.5, 20.3]);
    assert.deepEqual(widget.parse('90,-180'), [90, -180]);
    for (const value of ['', 'a,b', '90.1,0', '0,181', '1,2,3', '0x10,20', '1e2,3', '1, 2);alert(1)']) assert.equal(widget.parse(value), null);
});
test('format accurate own point and normalize longitude copied around world', () => {
    assert.equal(widget.format(44.7903874, 380.4750942), '44.790387,20.475094');
    assert.equal(widget.format(0, 0), '0,0');
    assert.equal(widget.format(91, 10), null);
    assert.equal(widget.format(10, NaN), null);
});
test('official tiles endpoint, encoded key, proper spherical projection and locale', () => {
    const url = new URL(widget.tileUrl('abc"&injected=1', 'ru', {x: 1, y: 2, z: 3}));
    assert.equal(url.origin, 'https://tiles.api-maps.yandex.ru');
    assert.equal(url.pathname, '/v1/tiles/');
    assert.equal(url.searchParams.get('apikey'), 'abc"&injected=1');
    assert.equal(url.searchParams.has('injected'), false);
    assert.equal(url.searchParams.get('projection'), 'web_mercator');
    assert.equal(url.searchParams.get('lang'), 'ru_RU');
    assert.equal(url.searchParams.get('l'), 'map');
    assert.equal(url.searchParams.get('z'), '3');
});

function element(initial = {}) {
    return Object.assign({
        value: '', hidden: true, listeners: {}, textContent: '',
        addEventListener(name, callback) { this.listeners[name] = callback; },
        removeEventListener(name) { delete this.listeners[name]; },
        dispatchEvent(event) { if (this.listeners[event.type]) this.listeners[event.type](event); }
    }, initial);
}
function wrapper(id, key, value) {
    const input = element({ id, value }), status = element(), map = element(), runtimeWarning = element(), initWarning = element();
    return {
        isConnected: true, input, status, map, runtimeWarning, initWarning, clientWidth: 600, clientHeight: 50,
        dataset: {yctLang: 'en', yctKey: key, yctAssets: '/assets/', yctBlank: '1', yctInvalid: 'invalid coordinate', yctError: 'Map unavailable', yctOutside: 'outside', yctHint: 'pick point', yctYandex: 'Yandex Maps', yctZoomin: 'Zoom in', yctZoomout: 'Zoom out', yctMarker: 'Marker'},
        querySelector(selector) {
            return {'.yandexcoordstv__input': input, '.yandexcoordstv__status': status, '.yandexcoordstv__map': map, '.yandexcoordstv__runtime-warning': runtimeWarning, '.yandexcoordstv__init-warning': initWarning}[selector];
        },
        removeAttribute() {},
        closest() { return null; }
    };
}
test('auto-visible maps, manual-only, hidden TV, independent Ext sync and tile-error fallback', async () => {
    let dirty = 0;
    const fields = {}, maps = [], markers = [], formFields = [], layers = [], observers = [];
    global.ResizeObserver = class { constructor(callback) { this.callback = callback; observers.push(this); } observe() {} disconnect() {} };
    global.Ext = { getCmp(id) { return id === 'modx-panel-resource' ? {getForm: () => ({add: f => formFields.push(f)})} : fields[id]; } };
    global.MODx = {
        load(config) {
            const field = { value: '', config, setValue(v) { this.value = v; }, destroy() { delete fields[config.id]; } };
            fields[config.id] = field;
            return field;
        },
        fireResourceFormChange() { dirty++; }
    };
    global.L = {
        map() {
            const map = {
                events: {}, attributionControl: {setPrefix() {}},
                setView(point) { this.center = point; return this; },
                on(event, fn) { this.events[event] = fn; },
                panTo(point) { this.center = point; }, invalidateSize() {}, remove() {}
            };
            maps.push(map); return map;
        },
        control: { zoom() { return { addTo() {} }; } },
        marker(point) {
            const marker = {
                point, events: {}, addTo() { return this; }, on(e, f) { this.events[e] = f; },
                getLatLng() { return {lat: this.point[0], lng: this.point[1]}; }, setLatLng(p) { this.point = p; }, remove() {}
            };
            markers.push(marker); return marker;
        },
        icon(options) { return options; },
        DomUtil: {create() { return {}; }},
        DomEvent: {disableClickPropagation() {}},
        GridLayer: {extend(spec) {
            return class {
                constructor() { Object.assign(this, spec); layers.push(this); }
                on() { return this; }
                addTo() { return this; }
            };
        }}
    };
    global.document = {createElement() { return {}; }};
    const manual = wrapper('tv1', '', '');
    const a = wrapper('tv2', 'key', '44.1,20.2');
    const b = wrapper('tv3', 'key', '');
    b.clientWidth = 0; b.clientHeight = 0;
    for (const w of [manual, a, b]) widget.mount(w);
    assert.equal(formFields.length, 3);
    assert.equal(manual.map.hidden, true);
    assert.equal(observers.length, 2);
    assert.equal(fields.tv1.config.validator('0,0'), true);
    assert.notEqual(fields.tv1.config.validator('99,0'), true);
    assert.equal(maps.length, 1, 'visible enabled TV opens automatically; hidden TV waits');
    assert.equal(a.map.hidden, false);
    assert.equal(b.map.hidden, true);
    b.clientWidth = 600; b.clientHeight = 50; observers[1].callback();
    assert.equal(maps.length, 2, 'hidden TV opens automatically once visible');
    assert.equal(b.map.hidden, false);
    observers[1].callback();
    assert.equal(maps.length, 2, 'resize does not duplicate the map');
    assert.deepEqual(maps[0].center, [44.1,20.2]);
    maps[0].events.click({latlng: {lat: 44.5, lng: 20.6}});
    assert.equal(a.input.value, '44.1,20.2', 'no point selection before a tile is available');
    const loaded = [layers[0], layers[1]].map(layer=>layer.createTile({x:1,y:2,z:3},()=>{}));
    await new Promise(resolve=>setTimeout(resolve, 120));
    for (const tile of loaded) tile.onload();
    maps[0].events.click({latlng: {lat: 44.5, lng: 20.6}});
    assert.equal(a.input.value, '44.5,20.6');
    assert.equal(fields.tv2.value, '44.5,20.6');
    assert.equal(b.input.value, '');
    maps[1].events.click({latlng: {lat: 10, lng: 11}});
    assert.equal(b.input.value, '10,11');
    markers[1].point = [12, 13];
    markers[1].events.dragend();
    assert.equal(fields.tv3.value, '12,13');
    assert.equal(a.input.value, '44.5,20.6');
    assert.ok(dirty > 0);
    // Second TV remains functional when the first tile request reports an error.
    const tile = layers[0].createTile({x: 1,y: 2,z: 3}, () => {});
    await new Promise(resolve => setTimeout(resolve, 80));
    tile.onerror();
    assert.match(a.status.textContent,/unavailable/);
    assert.equal(a.runtimeWarning.hidden,false);
    assert.equal(a.initWarning.hidden,true);
    maps[0].events.click({latlng:{lat:1,lng:2}});
    assert.equal(a.input.value, '44.5,20.6');
    a.input.value = '5,6';
    a.input.dispatchEvent(new Event('change'));
    assert.deepEqual(maps[0].center,[5,6]);
    assert.equal(b.runtimeWarning.hidden,true);
    delete global.ResizeObserver;
});
