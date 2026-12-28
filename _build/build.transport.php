<?php
// Run on an isolated installed MODX 3 site: php _build/build.transport.php /path/to/modx
use MODX\Revolution\modX;
use MODX\Revolution\modCategory;
use MODX\Revolution\modPlugin;
use MODX\Revolution\modPluginEvent;
use MODX\Revolution\Transport\modPackageBuilder;
use xPDO\Transport\xPDOTransport;

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit;
}
$root = dirname(__DIR__);
$site = isset($argv[1]) ? realpath($argv[1]) : false;
if (!$site || !is_file($site . '/config.core.php')) {
    fwrite(STDERR, "Usage: php _build/build.transport.php /path/to/installed/modx3\n");
    exit(1);
}
require $site . '/config.core.php';
require MODX_CORE_PATH . 'vendor/autoload.php';
if (!class_exists(modX::class)) {
    throw new RuntimeException('MODX 3 is required.');
}
$modx = modX::getInstance();
$modx->initialize('mgr');
$modx->setLogLevel(modX::LOG_LEVEL_INFO);
$modx->setLogTarget('ECHO');
$builder = new modPackageBuilder($modx);
$builder->createPackage('yandexcoordstv', '2.0.4', 'pl');
$builder->registerNamespace('yandexcoordstv', false, true, '{core_path}components/yandexcoordstv/', '{assets_path}components/yandexcoordstv/');

$category = $modx->newObject(modCategory::class);
$category->set('category', 'yandexcoordstv');
$plugin = $modx->newObject(modPlugin::class);
$code = file_get_contents($root . '/core/components/yandexcoordstv/elements/plugins/plugin.yandexcoordstv.php');
$plugin->fromArray([
    'name' => 'YandexCoordsTv',
    'description' => 'Coordinate picker for MODX 3',
    'plugincode' => preg_replace('/^<\?php\s*/', '', $code),
    'static' => false,
]);
$events = [];
foreach (['OnTVInputRenderList', 'OnDocFormRender', 'OnManagerPageBeforeRender'] as $name) {
    $event = $modx->newObject(modPluginEvent::class);
    $event->fromArray(['event' => $name, 'priority' => 0, 'propertyset' => 0], '', true, true);
    $events[] = $event;
}
$plugin->addMany($events);
$plugins = [$plugin];
$category->addMany($plugins);
$vehicle = $builder->createVehicle($category, [
    xPDOTransport::UNIQUE_KEY => 'category',
    xPDOTransport::PRESERVE_KEYS => false,
    xPDOTransport::UPDATE_OBJECT => true,
    xPDOTransport::RELATED_OBJECTS => true,
    xPDOTransport::RELATED_OBJECT_ATTRIBUTES => [
        'Plugins' => [
            xPDOTransport::UNIQUE_KEY => 'name',
            xPDOTransport::PRESERVE_KEYS => false,
            xPDOTransport::UPDATE_OBJECT => true,
            xPDOTransport::RELATED_OBJECTS => true,
            xPDOTransport::RELATED_OBJECT_ATTRIBUTES => [
                'PluginEvents' => [
                    xPDOTransport::UNIQUE_KEY => ['pluginid', 'event'],
                    xPDOTransport::PRESERVE_KEYS => true,
                    xPDOTransport::UPDATE_OBJECT => true,
                ],
            ],
        ],
    ],
]);
foreach (['assets', 'core'] as $part) {
    if (!$vehicle->resolve('file', [
        'source' => $root . '/' . $part . '/components/yandexcoordstv',
        'target' => $part === 'assets' ? "return MODX_ASSETS_PATH . 'components/';" : "return MODX_CORE_PATH . 'components/';",
    ])) {
        throw new RuntimeException("Could not package $part.");
    }
}
if (!$vehicle->resolve('php', ['source' => __DIR__ . '/resolvers/resolve.settings.php'])) {
    throw new RuntimeException('Could not package settings resolver.');
}
$builder->putVehicle($vehicle);
$docs = $root . '/core/components/yandexcoordstv/docs/';
$builder->setPackageAttributes([
    'license' => file_get_contents($docs . 'license.txt'),
    'readme' => file_get_contents($docs . 'readme.txt'),
    'changelog' => file_get_contents($docs . 'changelog.txt'),
    'requires' => ['modx' => '>=3.0.6', 'php' => '>=8.1.0'],
]);
$builder->pack();
$zip = MODX_CORE_PATH . 'packages/' . $builder->getSignature() . '.transport.zip';
if (!is_file($zip)) {
    throw new RuntimeException('Transport ZIP was not created.');
}
echo $zip . PHP_EOL;
