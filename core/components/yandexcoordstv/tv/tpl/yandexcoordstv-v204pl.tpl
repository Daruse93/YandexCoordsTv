<div class="yandexcoordstv__wrapper" data-yct-key="{$coordsTilesKey|escape}" data-yct-assets="{$coordsAssetsUrl|escape}" data-yct-lang="{$coordsLang|escape}"
    data-yct-invalid="{$coordsLexicon.js_invalid|escape}" data-yct-error="{$coordsLexicon.js_error|escape}" data-yct-outside="{$coordsLexicon.js_outside|escape}" data-yct-hint="{$coordsLexicon.js_hint|escape}" data-yct-yandex="{$coordsLexicon.js_yandex|escape}" data-yct-zoomin="{$coordsLexicon.js_zoomIn|escape}" data-yct-zoomout="{$coordsLexicon.js_zoomOut|escape}" data-yct-marker="{$coordsLexicon.js_marker|escape}"
     data-yct-blank="{if $params.allowBlank|default == 1 || $params.allowBlank|default == 'true'}1{else}0{/if}"
     data-yct-min="{$params.minLength|default|escape}" data-yct-max="{$params.maxLength|default|escape}"
     data-yct-regex="{$params.regex|default|escape}" data-yct-regextext="{$params.regexText|default|escape}">
    {if $coordsTilesState != 'ready'}
        <div class="modx_error yandexcoordstv__warning yandexcoordstv__config-warning" role="status" data-yct-state="{$coordsTilesState|escape}">
            <div class="error_container">
                <p><strong><i class="icon icon-exclamation-triangle" aria-hidden="true"></i>
                    {if $coordsTilesState == 'missing_key'}{$coordsLexicon.missing_key|escape}{else}{$coordsLexicon.disabled|escape}{/if}
                </strong></p>

                    <p>{$coordsLexicon.config_intro|escape}<a href="https://yandex.ru/maps-api/products/tiles-api" target="_blank" rel="noopener noreferrer">{$coordsLexicon.tiles_link|escape}</a>{$coordsLexicon.config_free_terms|escape}<a href="https://developer.tech.yandex.ru/" target="_blank" rel="noopener noreferrer">{$coordsLexicon.developer_link|escape}</a>{$coordsLexicon.config_in_settings_prefix|escape}<a href="?a=system/settings" target="_blank" rel="noopener noreferrer">{$coordsLexicon.settings_link|escape}</a>{$coordsLexicon.config_key_prefix|escape}<code>{$coordsLexicon.config_key_name|escape}</code>{$coordsLexicon.config_enable_prefix|escape}<code>{$coordsLexicon.config_intro0|escape}</code>{$coordsLexicon.config_intro2|escape}</p>
                    <p>{$coordsLexicon.config_intro6|escape}<a href="https://yandex.ru/maps-api/docs/tiles-api/index.html" target="_blank" rel="noopener noreferrer">{$coordsLexicon.config_intro8|escape}</a>{$coordsLexicon.config_advice_end|escape}</p>

            </div>
        </div>
    {/if}
    <div class="modx_error yandexcoordstv__warning yandexcoordstv__runtime-warning" role="alert" hidden>
        <div class="error_container">
            <p><strong><i class="icon icon-exclamation-triangle" aria-hidden="true"></i>
                {$coordsLexicon.tile_error_title|escape}
            </strong></p>

                <p>{$coordsLexicon.tile_error_advice|escape}<a href="https://yandex.ru/maps-api/docs/tiles-api/index.html" target="_blank" rel="noopener noreferrer">{$coordsLexicon.docs_link|escape}</a>{$coordsLexicon.tile_error_end|escape}</p>

        </div>
    </div>
    <div class="modx_error yandexcoordstv__warning yandexcoordstv__init-warning" role="alert" hidden>
        <div class="error_container">
            <p><strong><i class="icon icon-exclamation-triangle" aria-hidden="true"></i>
                {$coordsLexicon.init_error_title|escape}
            </strong></p>
            <p>{$coordsLexicon.init_error_advice|escape}</p>
        </div>
    </div>
    <input id="tv{$tv->id|escape}" name="tv{$tv->id|escape}" class="textfield yandexcoordstv__input" type="text"
           value="{$coordsValue|escape}" autocomplete="off" placeholder="55.753994,37.622093" tvtype="{$tv->type|escape}" />
    <div class="yandexcoordstv__actions">
        <span class="yandexcoordstv__status" role="status">{$coordsLexicon.manual_hint|escape}</span>
    </div>
    <div class="yandexcoordstv__map" hidden></div>
</div>
