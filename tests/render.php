<?php
namespace MODX\Revolution {
    class modTemplateVarInputRender {
        public $modx;
        public $placeholders = [];
        function setPlaceholder($k, $v) { $this->placeholders[$k] = $v; }
    }
}
namespace {
    define('MODX_CORE_PATH', '/core/');
    define('MODX_ASSETS_URL', '/assets/');
    class FakeModx {
        public $options = [];
        function getOption($name, $unused = null, $fallback = null) { return $this->options[$name] ?? $fallback; }
    }
    function check($test, $message) { if (!$test) throw new \RuntimeException($message); }
    $class = require __DIR__ . '/../core/components/yandexcoordstv/tv/input-v204/yandexcoordstv.class.php';
    $render = new $class();
    $render->modx = new FakeModx();
    $render->modx->options = ['yandexcoordstv.tiles_key' => 'browser-test-key', 'manager_language' => 'ru'];
    $render->process('44,20');
    check($render->placeholders['coordsValue'] === '44,20', 'existing value');
    check($render->placeholders['coordsTilesKey'] === '', 'no key when disabled');
    check($render->placeholders['coordsTilesState'] === 'disabled', 'disabled key state');
    check($render->placeholders['coordsLang'] === 'ru', 'language');
    $render->modx->options['yandexcoordstv.tiles_enabled'] = '1';
    $render->process('"><script>alert(1)</script>');
    check($render->placeholders['coordsTilesKey'] === 'browser-test-key', 'enabled key');
    check($render->placeholders['coordsTilesState'] === 'ready', 'valid configured state');
    $render->modx->options['yandexcoordstv.tiles_key'] = '';
    $render->modx->options['manager_language'] = 'en';
    $render->process('');
    check($render->placeholders['coordsTilesState'] === 'missing_key', 'missing key state');
    check($render->placeholders['coordsLang'] === 'en', 'English language');
    check(str_contains(file_get_contents($render->getTemplate() === '/core/components/yandexcoordstv/tv/tpl/yandexcoordstv-v204.tpl' ? __DIR__ . '/../core/components/yandexcoordstv/tv/tpl/yandexcoordstv-v204.tpl' : ''), '{$coordsValue|escape}'), 'escaped attribute');
    $template = file_get_contents(__DIR__ . '/../core/components/yandexcoordstv/tv/tpl/yandexcoordstv-v204.tpl');
    check(!str_contains($template, 'yandexcoordstv__toggle'), 'no map toggle in template');
    check(str_contains($template, 'Newly created API keys may take time to activate'), 'English activation advice');
    check(str_contains($template, 'дождитесь активации'), 'Russian activation advice');
    echo "TV render tests passed\n";
}
