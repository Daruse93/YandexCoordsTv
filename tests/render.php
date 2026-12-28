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
    class FakeLexicon {
        public $entries = [];
        function load($topic) {
            [$language, $namespace, $name] = explode(':', $topic);
            if ($namespace !== 'yandexcoordstv' || $name !== 'default') throw new \RuntimeException('incorrect lexicon topic');
            $_lang = [];
            require __DIR__ . '/../core/components/yandexcoordstv/lexicon/' . $language . '/default.inc.php';
            $this->entries[$language] = $_lang;
        }
    }
    class FakeModx {
        public $options = [];
        public $lexicon;
        public function __construct() { $this->lexicon = new FakeLexicon(); }
        public function lexicon($key, $params, $lang) { return $this->lexicon->entries[$lang][$key] ?? $key; }
        function getOption($name, $unused = null, $fallback = null) { return $this->options[$name] ?? $fallback; }
    }
    function check($test, $message) { if (!$test) throw new \RuntimeException($message); }
    $class = require __DIR__ . '/../core/components/yandexcoordstv/tv/input-v204pl/yandexcoordstv.class.php';
    $render = new $class();
    $render->modx = new FakeModx();
    $render->modx->options = ['yandexcoordstv.tiles_key' => 'browser-test-key', 'manager_language' => 'en', 'cultureKey' => 'ru_RU'];
    $render->process('44,20');
    check($render->placeholders['coordsValue'] === '44,20', 'existing value');
    check($render->placeholders['coordsTilesKey'] === '', 'no key when disabled');
    check($render->placeholders['coordsTilesState'] === 'disabled', 'disabled key state');
    check($render->placeholders['coordsLang'] === 'ru', 'effective Russian culture overrides manager setting');
    check($render->placeholders['coordsLexicon']['js_hint'] !== 'yandexcoordstv.js_hint', 'Russian lexicon loaded');
    $ruHint = $render->placeholders['coordsLexicon']['js_hint'];
    $render->modx->options['yandexcoordstv.tiles_enabled'] = '1';
    $render->process('"><script>alert(1)</script>');
    check($render->placeholders['coordsTilesKey'] === 'browser-test-key', 'enabled key');
    check($render->placeholders['coordsTilesState'] === 'ready', 'valid configured state');
    $render->modx->options['yandexcoordstv.tiles_key'] = '';
    $render->modx->options['manager_language'] = 'ru';
    $render->modx->options['cultureKey'] = 'en_US';
    $render->process('');
    check($render->placeholders['coordsTilesState'] === 'missing_key', 'missing key state');
    check($render->placeholders['coordsLang'] === 'en', 'effective English culture overrides manager setting');
    check($render->placeholders['coordsLexicon']['js_hint'] === 'Click on the map or drag the marker to choose coordinates.', 'English lexicon loaded');
    check($ruHint !== $render->placeholders['coordsLexicon']['js_hint'], 'different lexicon text');
    check(str_contains(file_get_contents($render->getTemplate() === '/core/components/yandexcoordstv/tv/tpl/yandexcoordstv-v204pl.tpl' ? __DIR__ . '/../core/components/yandexcoordstv/tv/tpl/yandexcoordstv-v204pl.tpl' : ''), '{$coordsValue|escape}'), 'escaped attribute');
    $template = file_get_contents(__DIR__ . '/../core/components/yandexcoordstv/tv/tpl/yandexcoordstv-v204pl.tpl');
    check(!str_contains($template, 'yandexcoordstv__toggle'), 'no map toggle in template');
    check(str_contains($render->placeholders['coordsLexicon']['tile_error_advice'], 'Newly created API keys may take time to activate'), 'English activation advice');
    check(isset($render->modx->lexicon->entries['ru']['yandexcoordstv.tile_error_advice']), 'Russian activation advice exists');
    check(array_keys($render->modx->lexicon->entries['ru']) === array_keys($render->modx->lexicon->entries['en']), 'lexicon key parity');
    foreach ($render->placeholders['coordsLexicon'] as $key => $value) check(str_contains($template, '{$coordsLexicon.' . $key . '|escape}'), 'lexicon key escaped in rendered template ' . $key);
    echo "TV render tests passed\n";
}
