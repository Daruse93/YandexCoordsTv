<?php
$corePath = $modx->getOption('core_path', null, MODX_CORE_PATH) . 'components/yandexcoordstv/';
$assetsUrl = $modx->getOption('assets_url', null, MODX_ASSETS_URL) . 'components/yandexcoordstv/';
switch ($modx->event->name) {
    case 'OnTVInputRenderList':
        $modx->event->output($corePath . 'tv/input-v204pl/');
        break;
    case 'OnDocFormRender':
    case 'OnManagerPageBeforeRender':
        // Local assets only. Also load in manager CMPs that render TVs through MIGX.
        $modx->regClientCSS($assetsUrl . 'vendor/leaflet/leaflet.css');
        $modx->regClientCSS($assetsUrl . 'css/mgr/default-v204pl.css?v=2.0.4');
        $modx->regClientStartupScript($assetsUrl . 'vendor/leaflet/leaflet.js');
        $modx->regClientStartupScript($assetsUrl . 'js/mgr/yandexcoordstv-v204pl.js?v=2.0.4');
        break;
}
