<div class="yandexcoordstv__wrapper" data-yct-key="{$coordsTilesKey|escape}" data-yct-assets="{$coordsAssetsUrl|escape}" data-yct-lang="{$coordsLang|escape}"
     data-yct-blank="{if $params.allowBlank|default == 1 || $params.allowBlank|default == 'true'}1{else}0{/if}"
     data-yct-min="{$params.minLength|default|escape}" data-yct-max="{$params.maxLength|default|escape}"
     data-yct-regex="{$params.regex|default|escape}" data-yct-regextext="{$params.regexText|default|escape}">
    <input id="tv{$tv->id|escape}" name="tv{$tv->id|escape}" class="textfield yandexcoordstv__input" type="text"
           value="{$coordsValue|escape}" autocomplete="off" placeholder="55.753994,37.622093" tvtype="{$tv->type|escape}" />
    <div class="yandexcoordstv__actions">
        <button type="button" class="yandexcoordstv__toggle" hidden>{if $coordsLang == 'ru'}Выбрать на карте{else}Pick on map{/if}</button>
        <span class="yandexcoordstv__status" role="status">{if $coordsLang == 'ru'}Широта, долгота. Координаты можно ввести вручную.{else}Latitude, longitude. Manual input is always available.{/if}</span>
    </div>
    <div class="yandexcoordstv__map" hidden></div>
</div>
