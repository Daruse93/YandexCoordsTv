<div class="yandexcoordstv__wrapper" data-yct-key="{$coordsTilesKey|escape}" data-yct-assets="{$coordsAssetsUrl|escape}" data-yct-lang="{$coordsLang|escape}"
     data-yct-blank="{if $params.allowBlank|default == 1 || $params.allowBlank|default == 'true'}1{else}0{/if}"
     data-yct-min="{$params.minLength|default|escape}" data-yct-max="{$params.maxLength|default|escape}"
     data-yct-regex="{$params.regex|default|escape}" data-yct-regextext="{$params.regexText|default|escape}">
    {if $coordsTilesState != 'ready'}
        <div class="modx_error yandexcoordstv__warning yandexcoordstv__config-warning" role="status" data-yct-state="{$coordsTilesState|escape}">
            <div class="error_container">
                <p><strong><i class="icon icon-exclamation-triangle" aria-hidden="true"></i>
                    {if $coordsLang == 'ru'}
                        {if $coordsTilesState == 'missing_key'}Карта недоступна: не указан ключ Tiles API.{else}Карта недоступна: Tiles API выключен.{/if}
                    {else}
                        {if $coordsTilesState == 'missing_key'}Map unavailable: Tiles API key is missing.{else}Map unavailable: Tiles API is disabled.{/if}
                    {/if}
                </strong></p>
                {if $coordsLang == 'ru'}
                    <p>Координаты можно ввести вручную. Для выбора на карте получите отдельный ключ <a href="https://yandex.ru/maps-api/products/tiles-api" target="_blank" rel="noopener noreferrer">Tiles API Яндекс Карт</a> на бесплатных условиях сервиса в <a href="https://developer.tech.yandex.ru/" target="_blank" rel="noopener noreferrer">кабинете разработчика</a>. В <a href="?a=system/settings" target="_blank" rel="noopener noreferrer">системных настройках MODX</a> (пространство имён yandexcoordstv) заполните <code>yandexcoordstv.tiles_key</code> и включите <code>yandexcoordstv.tiles_enabled</code>.</p>
                    <p>Проверьте доступные для ключа ограничения и следите за лимитом запросов. Новому ключу Tiles API может потребоваться время на активацию. Старый ключ JavaScript API для Tiles API не подходит. <a href="https://yandex.ru/maps-api/docs/tiles-api/index.html" target="_blank" rel="noopener noreferrer">Условия и документация Tiles API</a>.</p>
                {else}
                    <p>You can enter coordinates manually. To pick a point on the map, obtain a separate <a href="https://yandex.ru/maps-api/products/tiles-api" target="_blank" rel="noopener noreferrer">Yandex Maps Tiles API</a> key under its free-use terms in the <a href="https://developer.tech.yandex.ru/" target="_blank" rel="noopener noreferrer">developer dashboard</a>. In <a href="?a=system/settings" target="_blank" rel="noopener noreferrer">MODX System Settings</a> (namespace yandexcoordstv), enter <code>yandexcoordstv.tiles_key</code> and enable <code>yandexcoordstv.tiles_enabled</code>.</p>
                    <p>Check the key restrictions available for your product and monitor request limits. A newly created Tiles API key may need time to activate. The legacy JavaScript API key is not a Tiles API key. <a href="https://yandex.ru/maps-api/docs/tiles-api/index.html" target="_blank" rel="noopener noreferrer">Tiles API terms and documentation</a>.</p>
                {/if}
            </div>
        </div>
    {/if}
    <div class="modx_error yandexcoordstv__warning yandexcoordstv__runtime-warning" role="alert" hidden>
        <div class="error_container">
            <p><strong><i class="icon icon-exclamation-triangle" aria-hidden="true"></i>
                {if $coordsLang == 'ru'}Не удалось загрузить подложку карты.{else}Map tiles failed to load.{/if}
            </strong></p>
            {if $coordsLang == 'ru'}
                <p>Проверьте API-ключ Tiles API, доступ, ограничения ключа, интернет и лимит запросов. Если API-ключ создан недавно, дождитесь активации и обновите страницу. Ручной ввод координат остаётся доступен. <a href="https://yandex.ru/maps-api/docs/tiles-api/index.html" target="_blank" rel="noopener noreferrer">Документация Tiles API</a>.</p>
            {else}
                <p>Check your Tiles API key, access, key restrictions, network connection and request limits. Newly created API keys may take time to activate; wait for activation and reload this page. Manual coordinate input remains available. <a href="https://yandex.ru/maps-api/docs/tiles-api/index.html" target="_blank" rel="noopener noreferrer">Tiles API documentation</a>.</p>
            {/if}
        </div>
    </div>
    <div class="modx_error yandexcoordstv__warning yandexcoordstv__init-warning" role="alert" hidden>
        <div class="error_container">
            <p><strong><i class="icon icon-exclamation-triangle" aria-hidden="true"></i>
                {if $coordsLang == 'ru'}Не удалось запустить карту.{else}The map could not start.{/if}
            </strong></p>
            <p>{if $coordsLang == 'ru'}Проверьте локальные файлы компонента и обновите страницу. Координаты можно ввести вручную.{else}Check the installed component files and reload the page. You can still enter coordinates manually.{/if}</p>
        </div>
    </div>
    <input id="tv{$tv->id|escape}" name="tv{$tv->id|escape}" class="textfield yandexcoordstv__input" type="text"
           value="{$coordsValue|escape}" autocomplete="off" placeholder="55.753994,37.622093" tvtype="{$tv->type|escape}" />
    <div class="yandexcoordstv__actions">
        <span class="yandexcoordstv__status" role="status">{if $coordsLang == 'ru'}Широта, долгота. Координаты можно ввести вручную.{else}Latitude, longitude. Manual input is always available.{/if}</span>
    </div>
    <div class="yandexcoordstv__map" hidden></div>
</div>
