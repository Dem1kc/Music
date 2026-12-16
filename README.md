# Songwriter Studio 2.0 — Full Studio

Обновлённая PWA-сборка для GitHub Pages. Приложение остаётся локальным: песни, идеи, рифмы, аудиофайлы и записи хранятся в IndexedDB на устройстве.

## Что добавлено
- Расширенный редактор: статус проекта, BPM, жанр, цветовое поле обложки, добавление и перемещение частей песни вверх/вниз.
- Сохранение снимков версий песни и отметка готовых композиций.
- Студия с банком идей, мастерской рифм, записью голоса, библиотекой битов, архивом и статистикой.
- Запись голоса через микрофон браузера (MediaRecorder). Требуется HTTPS и разрешение микрофона; на iPhone используйте Safari.
- Импорт аудиофайлов в библиотеку битов и встроенное прослушивание.
- Поиск рифм по расширенным офлайн-группам созвучий; можно выбрать несколько вариантов и добавить их в собственную подборку. Это локальный словарь, а не полноценный фонетический анализатор.
- Локальная статистика песен, слов, идей, рифм, битов и записей.
- IndexedDB обновлена до версии 2 с новыми хранилищами; существующие записи версии 1 сохраняются при обновлении базы.

## Обновление GitHub Pages
1. Распакуйте архив.
2. Загрузите содержимое папки `songwriter-studio` в корень репозитория `Music`, заменив старые файлы.
3. Не загружайте ZIP внутрь репозитория.
4. Сделайте Commit changes и дождитесь завершения публикации GitHub Pages.
5. На iPhone откройте сайт в Safari. Если видна старая версия, закройте вкладку и откройте сайт снова.

## Хранение и ограничения
- Все данные хранятся локально в браузере на устройстве. Очистка данных Safari может удалить проекты, записи и биты.
- Экспортируйте важные тексты через редактор и держите резервные копии аудио отдельно.
- Аудиофайлы хранятся в IndexedDB. Для стабильной работы избегайте загрузки очень больших файлов; лимит импорта бита — 35 МБ, записи — 25 МБ.
- Микрофон доступен только на защищённом HTTPS-сайте и после разрешения браузера. Поддержка формата записи зависит от браузера.
- Сохранение версии создаёт снимок текста в архиве. Это не полноценное сравнение diff и не система восстановления версии.
- AI-преподаватель из версии 1.2 сохранён. Для него по-прежнему нужен отдельно настроенный защищённый серверный endpoint; он не обязателен для остальных функций.
- Встроенный подбор рифм работает локально на ограниченном наборе слов и не заменяет AI или специализированный словарь.

## AI-преподаватель
Для реальных AI-разборов нужен отдельный endpoint. Не размещайте API-ключ в `app.js`, HTML или публичном репозитории. См. папку `worker` и инструкции версии 1.2.


## Songwriter Studio 2.0.2 — Rhyme Workshop update

- Expanded offline Russian rhyme bank with curated word families.
- Results are separated into close/exact rhyme candidates, approximate sound matches, and phrase ideas where available.
- Multiple candidates can be selected and appended to the personal rhyme notes.
- Search can also be started by pressing Enter in the source-word field.
- Search is local/offline and heuristic: it is not a complete linguistic dictionary and does not reliably determine lexical stress for every Russian word.


## Songwriter Studio 2.0.3 — Bilingual Rhyme Workshop
- Added Russian / English / auto / both-language search modes.
- Added curated English rhyme families and phrase rhymes.
- Added approximate tail-sound matching for both languages.
- Results remain offline and selectable; selected words can be saved into the user's rhyme collection.
- This is a lightweight offline dictionary/heuristic matcher, not a full phonetic dictionary: stress, pronunciation variants and multi-syllabic phoneme alignment are not guaranteed.
