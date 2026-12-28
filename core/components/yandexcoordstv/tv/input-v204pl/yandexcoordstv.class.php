<?php

use MODX\Revolution\modTemplateVarInputRender;

if (!class_exists('YandexCoordsTv204plInputRender', false)) {
class YandexCoordsTv204plInputRender extends modTemplateVarInputRender
{
    public function getTemplate()
    {
        return $this->modx->getOption('core_path', null, MODX_CORE_PATH) . 'components/yandexcoordstv/tv/tpl/yandexcoordstv-v204pl.tpl';
    }

    public function process($value, array $params = [])
    {
        $key = trim((string)$this->modx->getOption('yandexcoordstv.tiles_key', null, ''));
        $enabled = filter_var($this->modx->getOption('yandexcoordstv.tiles_enabled', null, false), FILTER_VALIDATE_BOOLEAN);
        // Match MODX Manager's effective HTML culture, including per-session override.
        $culture = (string)$this->modx->getOption('cultureKey', null, $this->modx->getOption('manager_language', null, 'en'));
        $language = preg_match('/^ru(?:[-_]|$)/i', $culture) ? 'ru' : 'en';
        $this->modx->lexicon->load($language . ':yandexcoordstv:default');
        $lexicon = [];
        foreach (['missing_key', 'disabled', 'config_intro', 'tiles_link', 'config_free_terms', 'developer_link', 'config_in_settings_prefix', 'settings_link', 'config_key_prefix', 'config_key_name', 'config_enable_prefix', 'config_intro0', 'config_intro2', 'config_intro6', 'config_intro8', 'config_advice_end', 'tile_error_title', 'tile_error_advice', 'docs_link', 'tile_error_end', 'init_error_title', 'init_error_advice', 'manual_hint', 'js_invalid', 'js_error', 'js_outside', 'js_hint', 'js_yandex', 'js_zoomIn', 'js_zoomOut', 'js_marker'] as $name) {
            $lexicon[$name] = $this->modx->lexicon('yandexcoordstv.' . $name, [], $language);
        }
        $this->setPlaceholder('coordsLexicon', $lexicon);
        $this->setPlaceholder('coordsValue', (string)$value);
        $this->setPlaceholder('coordsTilesKey', $enabled ? $key : '');
        $this->setPlaceholder('coordsTilesState', $key === '' ? 'missing_key' : ($enabled ? 'ready' : 'disabled'));
        $this->setPlaceholder('coordsAssetsUrl', $this->modx->getOption('assets_url', null, MODX_ASSETS_URL) . 'components/yandexcoordstv/');
        $this->setPlaceholder('coordsLang', $language);
    }
}
}
return 'YandexCoordsTv204plInputRender';
