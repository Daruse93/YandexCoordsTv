<?php
namespace xPDO\Transport {
    class xPDOTransport { const PACKAGE_ACTION = 'action'; const ACTION_INSTALL = 1; const ACTION_UPGRADE = 2; const ACTION_UNINSTALL = 3; }
}
namespace MODX\Revolution {
    class modX {
        public $settings = [];
        public function getObject($class, $where) { return $this->settings[$where['key']] ?? null; }
        public function newObject($class) { return new modSystemSetting($this); }
    }
    class modSystemSetting {
        public function __construct(private modX $modx) {}
        public $data = [];
        public function fromArray($data, ...$unused) { $this->data = $data; }
        public function save() { $this->modx->settings[$this->data['key']] = $this; return true; }
    }
}
namespace {
    function check($test, $message) { if (!$test) throw new \RuntimeException($message); }
    $modx = new \MODX\Revolution\modX();
    $object = (object)['xpdo' => $modx];
    $options = ['action' => 1];
    $resolver = __DIR__ . '/../_build/resolvers/resolve.settings.php';
    check((include $resolver) === true, 'install');
    check($modx->settings['yandexcoordstv.tiles_enabled']->data['value'] === '0', 'opt-in disabled');
    $modx->settings['yandex_coords_tv_api_key'] = 'existing-old-key';
    $modx->settings['yandexcoordstv.tiles_enabled']->data['value'] = '1';
    $modx->settings['yandexcoordstv.tiles_key']->data['value'] = 'existing-new-key';
    $options = ['action' => 2];
    check((include $resolver) === true, 'upgrade');
    check($modx->settings['yandexcoordstv.tiles_enabled']->data['value'] === '1', 'preserve opt-in');
    check($modx->settings['yandexcoordstv.tiles_key']->data['value'] === 'existing-new-key', 'preserve tiles key');
    check($modx->settings['yandex_coords_tv_api_key'] === 'existing-old-key', 'preserve legacy key');
    $options = ['action' => 3];
    check((include $resolver) === true, 'uninstall');
    check(count($modx->settings) === 3, 'do not delete existing keys');
    echo "Resolver tests passed\n";
}
