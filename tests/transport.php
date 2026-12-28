<?php
// Run solely against a fresh disposable MODX instance. Never run in production.
use MODX\Revolution\modX;
use MODX\Revolution\modPlugin;
use MODX\Revolution\modPluginEvent;
use MODX\Revolution\modSystemSetting;
use MODX\Revolution\modTemplateVar;
use MODX\Revolution\modTemplateVarResource;
use MODX\Revolution\modTemplateVarTemplate;
use MODX\Revolution\modResource;
use MODX\Revolution\modNamespace;
use MODX\Revolution\modLexiconEntry;
use MODX\Revolution\Transport\modTransportPackage;
use MODX\Revolution\Processors\Workspace\Packages\ScanLocal;
function check($test, $message) {
    if (!$test) throw new RuntimeException($message);
    echo "OK: $message\n";
}
$site = realpath($argv[1] ?? '');
$scenario = $argv[2] ?? '';
if (!$site || !in_array($scenario, ['clean', 'upgrade'], true) || !preg_match('~modx-3\.(?:0\.6|1\.1|2\.[45])-pl$~', $site)) {
    throw new RuntimeException('Disposable CI-only path required');
}
require $site . '/config.core.php';
require MODX_CORE_PATH . 'vendor/autoload.php';
$modx = modX::getInstance();
$modx->initialize('mgr');
$modx->setLogLevel(modX::LOG_LEVEL_INFO);
$modx->setLogTarget('ECHO');
function setting($modx, $key, $value) {
    $setting = $modx->newObject(modSystemSetting::class);
    $setting->fromArray(['key' => $key, 'value' => $value, 'namespace' => 'yandexcoordstv', 'area' => 'api'], '', true, true);
    check($setting->save(), "seed or update setting $key");
}
function packageRecord($modx, $signature, $major) {
    $p = $modx->newObject(modTransportPackage::class);
    $p->fromArray([
        'signature' => $signature, 'package_name' => 'yandexcoordstv', 'version_major' => $major,
        'version_minor' => 0, 'version_patch' => $major === 1 ? 2 : 4, 'release' => $major === 1 ? 'beta' : 'pl',
        'source' => $signature . '.transport.zip', 'state' => 1, 'workspace' => 1, 'created' => date('Y-m-d H:i:s'),
    ], '', true, true);
    check($p->save(), "register $signature");
    return $p;
}
function seedTV($modx, $name, $value) {
    $tv = $modx->newObject(modTemplateVar::class);
    $tv->fromArray(['name' => $name, 'caption' => $name, 'type' => 'yandexcoordstv', 'display' => 'default', 'default_text' => '']);
    check($tv->save(), "create TV $name");
    $resource = $modx->newObject(modResource::class);
    $resource->fromArray(['pagetitle' => 'CI coordinates ' . $name, 'alias' => 'ci-coordinates-' . $name, 'context_key' => 'web', 'parent' => 0, 'template' => 1, 'published' => 0]);
    check($resource->save(), "create unpublished resource $name");
    $binding = $modx->newObject(modTemplateVarTemplate::class);
    $binding->fromArray(['tmplvarid' => $tv->get('id'), 'templateid' => 1], '', true, true);
    check($binding->save(), "bind TV to test template");
    $row = $modx->newObject(modTemplateVarResource::class);
    $row->fromArray(['tmplvarid' => $tv->get('id'), 'contentid' => $resource->get('id'), 'value' => $value], '', true, true);
    check($row->save(), "store test TV value");
    return [$tv->get('id'), $resource->get('id')];
}
$oldId = null;
if ($scenario === 'upgrade') {
    // Historical on-disk files intentionally retained; the new event must use a
    // different directory and template path, bypassing old compiled caches.
    $legacyPath = MODX_CORE_PATH . 'components/yandexcoordstv/tv/';
    mkdir($legacyPath . 'input', 0777, true);
    mkdir($legacyPath . 'tpl', 0777, true);
    copy($argv[4], $legacyPath . 'input/yandexcoordstv.class.php');
    copy($argv[5], $legacyPath . 'tpl/yandexcoordstv.tpl');
    // Reproduce legacy package DB state from actual old plugin source. This is a
    // fixture, not a claim to have installed the original 2019 transport ZIP.
    $old = packageRecord($modx, 'yandexcoordstv-1.0.2-beta', 1);
    $old->set('installed', date('Y-m-d H:i:s'));
    check($old->save(), 'legacy package marked installed');
    $plugin = $modx->newObject(modPlugin::class);
    $plugin->fromArray(['name' => 'YandexCoordsTv', 'plugincode' => preg_replace('/^<\?php\s*/', '', file_get_contents($argv[3])), 'disabled' => 0]);
    check($plugin->save(), 'legacy plugin created');
    $oldId = $plugin->get('id');
    foreach (['OnTVInputRenderList', 'OnDocFormRender'] as $name) {
        $event = $modx->newObject(modPluginEvent::class);
        $event->fromArray(['pluginid' => $oldId, 'event' => $name, 'priority' => 0, 'propertyset' => 0], '', true, true);
        check($event->save(), "legacy plugin event $name");
    }
    setting($modx, 'yandex_coords_tv_api_key', 'legacy-test-key');
    setting($modx, 'yandexcoordstv.tiles_enabled', '1');
    setting($modx, 'yandexcoordstv.tiles_key', 'test-tile-key');
    [$tvId, $resourceId] = seedTV($modx, 'coordsLegacy', '44.790387,20.475094');
}
$signature = 'yandexcoordstv-2.0.4-pl';
$p = $modx->getObject(modTransportPackage::class, ['signature' => $signature]) ?: packageRecord($modx, $signature, 2);
check($p->install(), 'MODX package install returned success');
$modx->getCacheManager()->refresh();
$plugin = $modx->getObject(modPlugin::class, ['name' => 'YandexCoordsTv']);
check($plugin && str_contains($plugin->get('plugincode'), 'vendor/leaflet/leaflet.js'), 'new plugin source installed');
check((int)$modx->getCount(modPlugin::class, ['name' => 'YandexCoordsTv']) === 1, 'one plugin only');
if ($oldId) check($plugin->get('id') == $oldId, 'legacy plugin ID preserved');
foreach (['OnTVInputRenderList', 'OnDocFormRender', 'OnManagerPageBeforeRender'] as $name) {
    check((int)$modx->getCount(modPluginEvent::class, ['pluginid' => $plugin->get('id'), 'event' => $name]) === 1, "one event $name");
}
check((bool)$modx->getObject(modNamespace::class, 'yandexcoordstv'), 'namespace installed');
// An actual database lexicon override must survive native lookup in the manager.
$override = $modx->newObject(modLexiconEntry::class);
$override->fromArray(['namespace'=>'yandexcoordstv', 'topic'=>'default', 'language'=>'en', 'name'=>'yandexcoordstv.js_hint', 'value'=>'Click on the map or drag the marker to choose coordinates. [CI override]']);
check($override->save(), 'native MODX English lexicon override persisted');
$modx->lexicon->clearCache();

$enabled = $modx->getObject(modSystemSetting::class, 'yandexcoordstv.tiles_enabled');
$key = $modx->getObject(modSystemSetting::class, 'yandexcoordstv.tiles_key');
check((bool)$enabled && (bool)$key, 'settings installed');
if ($scenario === 'clean') {
    check($enabled->get('value') === '0' && $key->get('value') === '', 'manual by default');
    [$tvId, $resourceId] = seedTV($modx, 'coordsClean', '44.790387,20.475094');
} else {
    check($enabled->get('value') === '1' && $key->get('value') === 'test-tile-key', 'existing Tiles configuration preserved');
    check($modx->getObject(modSystemSetting::class, 'yandex_coords_tv_api_key')->get('value') === 'legacy-test-key', 'legacy API key preserved');
}
check(is_file(MODX_CORE_PATH . 'components/yandexcoordstv/tv/input-v204pl/yandexcoordstv.class.php'), 'renderer installed');
check(is_file(MODX_ASSETS_PATH . 'components/yandexcoordstv/vendor/leaflet/leaflet.js'), 'local Leaflet installed');
check(is_file(MODX_ASSETS_PATH . 'components/yandexcoordstv/js/mgr/yandexcoordstv-v204pl.js'), 'fingerprinted JS installed');
check(is_file(MODX_ASSETS_PATH . 'components/yandexcoordstv/css/mgr/default-v204pl.css'), 'fingerprinted CSS installed');
check(is_file(MODX_CORE_PATH . 'components/yandexcoordstv/tv/tpl/yandexcoordstv-v204pl.tpl'), 'fingerprinted template installed');
$tv = $modx->getObject(modTemplateVar::class, $tvId);
$row = $modx->getObject(modTemplateVarResource::class, ['tmplvarid' => $tvId, 'contentid' => $resourceId]);
check($tv->get('type') === 'yandexcoordstv', 'TV type preserved');
check($row->get('value') === '44.790387,20.475094', 'stored TV value preserved');
echo "Resource ID for UI smoke: $resourceId\n";
file_put_contents($site . '/ci-resource-id.txt', (string)$resourceId);
