# Starred Models

Keep favorite models from several providers in one BB picker. Click ☆ next to a model to save it. Click ★ at the left of the provider row to open the common list. Open any provider tab to browse its models. The picker opens on favorites when saved models are available.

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

Нажми ☆ справа от модели в обычном списке. Повтори для нужных провайдеров. ★ слева от первой иконки провайдера открывает общий список. При следующем открытии меню список появится сразу. Нажми на модель для выбора или на ★ справа, чтобы убрать отметку. Чтобы увидеть все модели, нажми иконку провайдера.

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
