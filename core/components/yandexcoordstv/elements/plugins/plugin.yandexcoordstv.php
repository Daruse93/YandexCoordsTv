<?php
$corePath = $modx->getOption('core_path', null, MODX_CORE_PATH) . 'components/yandexcoordstv/';
$assetsUrl = $modx->getOption('assets_url', null, MODX_ASSETS_URL) . 'components/yandexcoordstv/';
switch ($modx->event->name) {
    case 'OnTVInputRenderList':
        $modx->event->output($corePath . 'tv/input-v202/');
        break;
    case 'OnDocFormRender':
    case 'OnManagerPageBeforeRender':
        // Local assets only. Also load in manager CMPs that render TVs through MIGX.
        $modx->regClientCSS($assetsUrl . 'vendor/leaflet/leaflet.css');
        $modx->regClientCSS($assetsUrl . 'css/mgr/default-v203.css?v=2.0.3');
        $modx->regClientStartupScript($assetsUrl . 'vendor/leaflet/leaflet.js');
        $modx->regClientStartupScript($assetsUrl . 'js/mgr/yandexcoordstv-v203.js?v=2.0.3');
        break;
}
