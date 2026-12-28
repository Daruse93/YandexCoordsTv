<?php
use MODX\Revolution\modSystemSetting;
use MODX\Revolution\modX;
use xPDO\Transport\xPDOTransport;

$modx = $object->xpdo ?? null;
if (!$modx instanceof modX) {
    return false;
}
if (in_array($options[xPDOTransport::PACKAGE_ACTION] ?? null, [xPDOTransport::ACTION_INSTALL, xPDOTransport::ACTION_UPGRADE], true)) {
    // Never change or delete the old JS API key, or existing Tiles settings.
    foreach ([
        'yandexcoordstv.tiles_enabled' => ['xtype' => 'combo-boolean', 'value' => '0'],
        'yandexcoordstv.tiles_key' => ['xtype' => 'textfield', 'value' => ''],
    ] as $key => $defaults) {
        if (!$modx->getObject(modSystemSetting::class, ['key' => $key])) {
            $setting = $modx->newObject(modSystemSetting::class);
            $setting->fromArray($defaults + [
                'key' => $key,
                'namespace' => 'yandexcoordstv',
                'area' => 'api',
            ], '', true, true);
            if (!$setting->save()) {
                return false;
            }
        }
    }
}
return true;
