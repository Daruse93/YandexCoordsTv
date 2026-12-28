const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
    const scenario = process.argv[2], output = process.argv[3];
    const resourceId = fs.readFileSync(path.join(process.env.MODX_SITE, 'ci-resource-id.txt'), 'utf8');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let tileRequests = 0, failTiles = false;
    const mockTiles = route => {
        tileRequests++;
        if (failTiles) return route.fulfill({ status: 403, body: 'mock denied' });
        return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e9eadb" stroke="#bbb"/><path d="M0 128H256M128 0V256" stroke="#fff" stroke-width="10"/><text x="12" y="20" font-size="12" fill="#777">MOCK TILE</text></svg>' });
    };
    await page.route('**://tiles.api-maps.yandex.ru/**', mockTiles);
    const managerUrl = 'http://127.0.0.1:8080/manager/';
    try {
        await page.goto(managerUrl);
        await page.locator('#modx-login-username').fill('ci-admin');
        await page.locator('#modx-login-password').fill('DisposableCiPassword987!');
        await page.locator('#modx-login-btn').click();
        await page.waitForFunction(() => !!window.MODx && !!window.Ext);
        const url = managerUrl + '?a=resource/update&id=' + resourceId;
        async function openTV() {
            await page.goto(url);
            await page.waitForFunction(() => !!window.Ext && !!Ext.getCmp('modx-panel-resource'));
            await page.getByText('Template Variables', { exact: true }).first().click();
            await page.locator('.yandexcoordstv__wrapper').first().waitFor({ state: 'visible' });
            await page.waitForFunction(() => {
                const field = document.querySelector('.yandexcoordstv__input');
                return field && !!Ext.getCmp(field.id);
            });
        }
        await openTV();
        const wrapper = page.locator('.yandexcoordstv__wrapper').first();
        const field = wrapper.locator('.yandexcoordstv__input');
        assert.equal(await field.inputValue(), '44.790387,20.475094');
        assert.equal(await wrapper.getAttribute('data-yct-lang'), 'en');
        assert.match(await wrapper.getAttribute('data-yct-hint'), /Click on the map.*\[CI override\]/, 'native database lexicon override renders');
        if (scenario === 'clean') {
            assert.equal(await wrapper.locator('.yandexcoordstv__toggle').count(), 0);
            assert.equal(await wrapper.locator('.yandexcoordstv__map').isVisible(), false);
            assert.equal(tileRequests, 0, 'manual mode makes no tile requests');
            const warning = wrapper.locator('.yandexcoordstv__config-warning');
            assert.equal(await warning.isVisible(), true, 'missing key warning visible');
            assert.equal(await warning.getAttribute('data-yct-state'), 'missing_key');
            assert.equal(await warning.locator('a[href="https://developer.tech.yandex.ru/"]').count(), 1);
            assert.equal(await warning.locator('a[href="?a=system/settings"]').count(), 1);
            const appearance = await warning.locator('.error_container').evaluate(el => {
                const css = getComputedStyle(el);
                return {border:css.borderTopColor, background:css.backgroundColor};
            });
            assert.equal(appearance.border, 'rgb(207, 17, 36)', 'native red MODX warning border');
            assert.equal(appearance.background, 'rgb(255, 153, 153)', 'native MODX warning background');
            await page.screenshot({path: path.join(output, 'manual-desktop.png')});
        } else {
            assert.equal(await wrapper.locator('.yandexcoordstv__config-warning').count(), 0, 'no false configuration warning');
            assert.equal(await wrapper.locator('.yandexcoordstv__runtime-warning').isVisible(), false);
            assert.equal(await wrapper.locator('.yandexcoordstv__toggle').count(), 0, 'no extra map toggler');
            await wrapper.locator('.yandexcoordstv__map').waitFor({ state: 'visible' });
            await page.waitForFunction(() => [...document.querySelectorAll('.leaflet-tile')].some(t => t.classList.contains('leaflet-tile-loaded')));
            const map = wrapper.locator('.yandexcoordstv__map');
            const bounds = await map.boundingBox();
            await map.click({ position: {x: Math.floor(bounds.width / 3), y: Math.floor(bounds.height / 3)} });
            const value = await field.inputValue();
            assert.notEqual(value, '44.790387,20.475094', 'map click updates field');
            assert.match(value, /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/);
            assert.equal(await page.evaluate(id => Ext.getCmp(id).getValue(), await field.getAttribute('id')), value);
            const marker = map.locator('.leaflet-marker-icon');
            await marker.waitFor({state:'visible'});
            // Clicking changes the field, which pans the map to the point. Wait
            // for the marker to stop moving before a real drag, and let the
            // locator ensure it is within the viewport and receives pointer input.
            await page.waitForFunction(() => {
                const mapEl = document.querySelector('.yandexcoordstv__map');
                return mapEl && !mapEl.querySelector('.leaflet-pan-anim');
            });
            await marker.dragTo(map, {sourcePosition:{x:12,y:16},targetPosition:{x:Math.floor(bounds.width/2)+55,y:Math.floor(bounds.height/2)+35}});
            await page.waitForFunction(({id,value})=>document.getElementById(id).value!==value,{id:await field.getAttribute('id'),value});
            const dragged = await field.inputValue();
            assert.equal(await page.evaluate(id => Ext.getCmp(id).getValue(), await field.getAttribute('id')), dragged, 'drag syncs Ext field');
            await page.screenshot({path:path.join(output, 'mock-map-desktop.png')});
            failTiles = true;
            await map.locator('.leaflet-control-zoom-in').click();
            await wrapper.locator('.yandexcoordstv__status').filter({hasText:'Map unavailable'}).waitFor();
            assert.equal(await wrapper.locator('.yandexcoordstv__runtime-warning').isVisible(), true, 'tile failure shown separately');
            assert.equal(await wrapper.locator('.yandexcoordstv__init-warning').isVisible(), false);
            assert.match(await wrapper.locator('.yandexcoordstv__runtime-warning').innerText(), /newly created API keys may take time to activate/i);
            const failedValue = await field.inputValue();
            await map.click({position:{x:Math.floor(bounds.width/3),y:Math.floor(bounds.height/3)}});
            assert.equal(await field.inputValue(), failedValue, 'unavailable tiles do not allow map selection');
            await page.screenshot({path:path.join(output, 'mock-map-error.png')});
        }
        await field.fill('45.123456,21.654321');
        await field.blur();
        await page.locator('#modx-abtn-save').click();
        await page.waitForFunction(() => {
            const panel = Ext.getCmp('modx-panel-resource');
            return panel && panel.warnUnsavedChanges === false;
        });
        await openTV();
        assert.equal(await page.locator('.yandexcoordstv__input').first().inputValue(), '45.123456,21.654321', 'saved through actual manager and reopened');
        if (scenario !== 'clean') {
            await page.locator('.yandexcoordstv__runtime-warning').first().waitFor({state:'visible'});
            assert.equal(await page.locator('.yandexcoordstv__input').first().isEditable(), true, 'manual input on initial invalid key');
        }
        await page.setViewportSize({width: 390,height: 844});
        await page.locator('.yandexcoordstv__wrapper').first().scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,scenario+'-mobile.png')});
        const d=await page.locator('.yandexcoordstv__wrapper').first().evaluate(el=>({width:el.getBoundingClientRect().width,parent:el.parentElement.getBoundingClientRect().width}));
        assert.ok(d.width<=d.parent+1,'TV does not exceed its container');
        // Login with the actual MODX language selector in an isolated browser context.
        // The manager explicitly overrides cultureKey from its session; a URL query alone
        // cannot change the effective manager language.
        const ruPage = await browser.newPage({viewport:{width:1366,height:900}});
        ruPage.on('pageerror', e => errors.push(e.message));
        await ruPage.route('**://tiles.api-maps.yandex.ru/**', mockTiles);
        await ruPage.goto(managerUrl);
        await ruPage.locator('#modx-login-language-select').selectOption('ru');
        await ruPage.locator('#modx-login-username').fill('ci-admin');
        await ruPage.locator('#modx-login-password').fill('DisposableCiPassword987!');
        await ruPage.locator('#modx-login-btn').click();
        await ruPage.waitForFunction(() => !!window.MODx && !!window.Ext);
        await ruPage.goto(url);
        await ruPage.waitForFunction(() => !!window.Ext && !!Ext.getCmp('modx-panel-resource'));
        await ruPage.getByText(/^(?:Template Variables|\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u043e\u043b\u044f \(TV\))$/).first().click();
        await ruPage.locator('.yandexcoordstv__wrapper').first().waitFor({state:'visible'});
        assert.equal(await ruPage.locator('html').getAttribute('lang'), 'ru', 'effective Manager language');
        assert.equal(await ruPage.locator('.yandexcoordstv__wrapper').first().getAttribute('data-yct-lang'), 'ru', 'TV uses effective Manager language');
        assert.match(await ruPage.locator('.yandexcoordstv__wrapper').first().getAttribute('data-yct-hint'), /\u041d\u0430\u0436\u043c\u0438\u0442\u0435/);
        if (scenario==='clean') assert.match(await ruPage.locator('.yandexcoordstv__config-warning').first().innerText(), /\u041a\u0430\u0440\u0442\u0430 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430/);
        await ruPage.screenshot({path:path.join(output,scenario+'-ru.png')});
        await ruPage.close();
        assert.deepEqual(errors,[],'no unhandled JS errors');
        console.log('Manager open/edit/save/reopen and width passed; tile requests intercepted:',tileRequests);
    } catch(e) {
        await page.screenshot({path:path.join(output,scenario+'-failure.png')}).catch(()=>{});
        throw e;
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
