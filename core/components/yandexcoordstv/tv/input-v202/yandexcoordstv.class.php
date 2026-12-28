<?php

use MODX\Revolution\modTemplateVarInputRender;

if (!class_exists('YandexCoordsTv202InputRender', false)) {
class YandexCoordsTv202InputRender extends modTemplateVarInputRender
{
    public function getTemplate()
    {
        return $this->modx->getOption('core_path', null, MODX_CORE_PATH) . 'components/yandexcoordstv/tv/tpl/yandexcoordstv-v202.tpl';
    }

    public function process($value, array $params = [])
    {
        $key = trim((string)$this->modx->getOption('yandexcoordstv.tiles_key', null, ''));
        $enabled = filter_var($this->modx->getOption('yandexcoordstv.tiles_enabled', null, false), FILTER_VALIDATE_BOOLEAN);
        $language = (string)$this->modx->getOption('manager_language', null, 'en');
        $this->setPlaceholder('coordsValue', (string)$value);
        $this->setPlaceholder('coordsTilesKey', $enabled ? $key : '');
        $this->setPlaceholder('coordsTilesState', $key === '' ? 'missing_key' : ($enabled ? 'ready' : 'disabled'));
        $this->setPlaceholder('coordsAssetsUrl', $this->modx->getOption('assets_url', null, MODX_ASSETS_URL) . 'components/yandexcoordstv/');
        $this->setPlaceholder('coordsLang', $language === 'ru' ? 'ru' : 'en');
    }
}
}
return 'YandexCoordsTv202InputRender';
