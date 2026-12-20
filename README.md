# Starred Models — Model Favorites

Favorites is the first tab (★) in the BB model picker. It brings your favorite models from all available providers into one list.

Click ☆ beside a model to save it without switching models. Open another provider tab to add more. Click ★ at the left of the provider row to see the shared list. The picker opens on Favorites when saved models are available. Click a model to select it or the star beside it to remove it.

![Starred models from three providers](screenshots/favorites.png)

Screenshots show the BB 0.52.0 picker with sample provider data. Plugin tooltips and empty-state messages are in Russian.

## Local build

Use Node 26 and BB 0.52.0. Run the commands below from this folder. If you have an earlier build of the same plugin under another name, disable it first so that only one copy modifies the picker.

```sh
npm ci --legacy-peer-deps --ignore-scripts
node_modules/.bin/tsc
NODE_ENV=production node test.mjs
bb plugin build
bb plugin install . --yes
```

See [the overview](PLUGIN_OVERVIEW.md) for storage details and compatibility limits.

## Избранные модели для BB 0.52

Нажми ☆ справа от модели в обычном списке. Повтори для нужных провайдеров. Первая вкладка ★ объединяет избранные модели всех доступных провайдеров. Если в ней есть модели, меню откроется на этой вкладке. Нажми на модель для выбора или на ★ справа, чтобы убрать отметку. Чтобы увидеть все модели, нажми иконку провайдера.

Выбор другой системы идёт через штатную кнопку провайдера и обработчик выбора BB. В уже начатом треде BB может предложить переход в новый тред. Модели отсутствующих в данном меню провайдеров скрыты.

Отметки хранятся в localStorage окна BB под ключом bb-model-favorites.v1. Очистка данных приложения или смена адреса интерфейса может сбросить их. Синхронизации с другими устройствами нет. Плагин использует contentScripts и читает внутренние свойства меню React. После обновления BB нужно проверить совместимость.

## Сборка и проверка

Из этой папки в Node 26 и BB 0.52.0

```sh
npm ci --legacy-peer-deps --ignore-scripts
node_modules/.bin/tsc
NODE_ENV=production node test.mjs
bb plugin build
bb plugin install . --yes
```

Если плагин уже установлен из этой папки, вместо установки выполни `bb plugin reload starred-models`.

Тест создаёт два тестовых провайдера в React и jsdom. Он проверяет отметки, повторное подключение плагина, выбор через Enter, переключение провайдера и выбор модели одним нажатием, запрет выбора недоступных моделей и удаление элементов при отключении. Для проверки в BB открой меню, отметь модели двух провайдеров, закрой и открой меню, проверь обе строки под ★ и выбор модели второго провайдера в новом пустом треде.
