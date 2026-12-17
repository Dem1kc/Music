# Songwriter Studio 3.0 — Full Studio + Offline Edition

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
5. На iPhone откройте сайт в Safari. Если видна старая версия, закройте вкладку и откройте сайт снова. Кэш Service Worker обновлён для версии 2.1.

## Хранение и ограничения
- Все данные хранятся локально в браузере на устройстве. Очистка данных Safari может удалить проекты, записи и биты.
- Экспортируйте важные тексты через редактор и держите резервные копии аудио отдельно.
- Аудиофайлы хранятся в IndexedDB. Для стабильной работы избегайте загрузки очень больших файлов; лимит импорта бита — 35 МБ, записи — 25 МБ.
- Микрофон доступен только на защищённом HTTPS-сайте и после разрешения браузера. Поддержка формата записи зависит от браузера.
- Сохранение версии создаёт снимок текста в архиве. Это не полноценное сравнение diff и не система восстановления версии.
- Добавлен Songwriter Mentor: локальный разбор текста и ответы по учебной базе без сервера и API-ключа.
- Встроенный подбор рифм работает локально на ограниченном наборе слов и не заменяет AI или специализированный словарь.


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


## Songwriter Studio 3.0 — Offline Edition

- Added Songwriter Mentor that runs entirely in the browser on the device.
- No server endpoint, API key, account, or network request is used for mentor analysis.
- Includes local text checks for line count, approximate line length, repeated words, approximate ending patterns, and guided writing advice.
- Lesson answers can be reviewed locally; recent mentor reviews are stored in localStorage.
- Important limitation: this is a rule-based offline mentor, not a generative AI model. It cannot reliably judge melody, actual vocal flow, nuanced meaning, or generate open-ended original text.
- All mentor checks are heuristic and should be treated as suggestions, not definitive linguistic analysis.


## Версия 3.0 — Offline Edition

- Удалены внешние Google Fonts: интерфейс использует системные шрифты.
- Service Worker кэширует локальные файлы приложения и не делает сетевых запросов при работе интерфейса.
- Добавлен «Паспорт автора» для локального хранения жанров, тем, настроения и фирменных слов/образов.
- Добавлен экспорт и импорт резервной копии: песни, идеи, рифмы, версии, аудиозаписи, биты, прогресс обучения и история наставника. Аудиофайлы включаются в JSON-копию, поэтому размер файла может быть большим.
- Сохранена прежняя IndexedDB `songwriter-studio-db` и версия схемы 2, чтобы не потерять существующие проекты.

### Важно об автономности
GitHub Pages требует интернет для первой загрузки и публикации обновлений. После открытия приложения онлайн Service Worker сохраняет локальные файлы, и дальнейшая работа приложения возможна без сети. Доступ к микрофону зависит от разрешений Safari и защищённого HTTPS-контекста. Резервные копии рекомендуется периодически сохранять отдельно: очистка данных Safari может удалить локальные проекты.


## Songwriter Studio 3.0.1 — Editor & Mentor update

- В редактор каждой части песни добавлена локальная кнопка «Рифмы к последнему слову».
- Варианты разделяются на сильные, приблизительные и фразовые; нажатие вставляет выбранный вариант в позицию курсора в тексте.
- Наставник показывает примерное число слогов в каждой строке и предупреждает о заметной разнице длины строк. Подсчёт по гласным приблизительный и не заменяет проверку под бит.
- Уточнена подпись анализа: это офлайн-наставник, а не AI-сервис.
- Обновлена версия кэша Service Worker, чтобы Safari загрузил новые файлы.
- База IndexedDB и имена хранилищ не менялись.
