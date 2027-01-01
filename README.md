# Gauge Studio

**[Открыть редактор в браузере](https://dnevnikrusacha-tech.github.io/GaugeStudio/)** · **[Open the live editor](https://dnevnikrusacha-tech.github.io/GaugeStudio/)** · [English guide](#english)

Редактор эскизов стрелочных манометров от «ТомПрибора». Настройте шкалу, проверьте читаемость делений на модели и сохраните эскиз для обсуждения с инженером.

Для работы без интернета [скачайте HTML](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.1.0/GaugeStudio.html) и откройте его в браузере. [Пример 3D-модели](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.1.0/GaugeStudio-demo.glb) можно посмотреть отдельно.

[Offline HTML](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.1.0/GaugeStudio.html) · [3D sample](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.1.0/GaugeStudio-demo.glb) · [Исходники и примеры / Source and examples (ZIP)](https://github.com/dnevnikrusacha-tech/GaugeStudio/archive/refs/heads/main.zip)

![Редактор шкалы и объёмная модель](docs/preview.png)

## Начало работы

Перейдите по ссылке вверху страницы или откройте скачанный HTML-файл. Для объёмного вида нужен WebGL 2. Если он недоступен, редактор откроет плоский циферблат.

1. В разделе «Шкала» задайте единицы, минимум и максимум. Введите число интервалов между подписанными отметками и число делений в каждом интервале. Дробные числа можно вводить с запятой или точкой.
2. Выберите вторую шкалу или добавьте цветовые зоны. Зоны можно ставить вплотную. Пересечения редактор отклонит.
3. В разделе «Корпус» выберите диаметр, расположение и обозначение штуцера, отделку. В «Оформлении» измените фон, цвет стрелки и надписи. Логотип в PNG или JPEG заменит верхнюю надпись.
4. Поверните прибор мышью, пальцем или клавишами со стрелками. Home возвращает исходный ракурс. Введите давление, передвиньте ползунок или запустите демонстрацию.
5. Сохраните редактируемый файл через «Проект» или Ctrl+S. Для обмена эскизом откройте «Экспорт».

Попробуйте примеры через «Проект» → «Открыть файл».

* [Двойная шкала](examples/double.json) с основными отметками в МПа и дополнительными в барах.
* [Разрежение и давление](examples/compound.json) со шкалой по обе стороны от нуля.

## Как читать расчёт

Цена деления равна разности между верхним и нижним пределами, разделённой на общее число делений. В демонстрационном примере (1,6 − 0) / (8 × 10) = 0,02 МПа. Переключение единиц сохраняет физическое значение давления и пересчитывает границы зон. При изменении пределов сохраняется относительное положение зон и стрелки. После изменения пределов проверьте новые значения.

Модель использует линейную шкалу с углом 270°. Прямой пересчёт поддерживает Па, кПа, МПа и бар. Вывод дробных чисел округляется. Цвета и диапазоны примеров выбраны для демонстрации интерфейса. Они не задают рабочих или аварийных пределов.

## Форматы

| Файл | Содержимое |
| --- | --- |
| JSON | Настройки, положение стрелки и загруженный логотип. Используйте этот формат, чтобы продолжить редактирование. |
| SVG | Векторная шкала без стрелки. Загруженный логотип остаётся растровым. |
| PNG | Циферблат со стрелкой размером 1600 × 1600 или снимок модели в выбранном ракурсе. |
| GLB | Визуальная модель со встроенной текстурой шкалы и фиксированным положением стрелки. |
| PDF | Лист согласования. Выберите сохранение в PDF в окне печати браузера. |

Редактор хранит последний эскиз в локальном хранилище браузера, если оно доступно. При открытии HTML с диска доступность хранилища зависит от браузера и пути файла. Скачивайте JSON для длительного хранения. Если в проекте есть логотип или текст заказчика, проверьте их перед передачей файлов.

## Ограничения

Типоразмеры, соединения и оформление служат для эскиза. Редактор не проверяет совместимость исполнения, метрологические требования, точность, пригодность для среды или доступность изделия. Штуцер и резьба изображены условно. Печатный лист и 3D-модель нельзя использовать как производственный чертёж. Технические параметры сверяет инженер по документации изготовителя.

## Сборка

Для проверенной конфигурации используйте Node.js 26 и npm 11. Из корня проекта выполните команды по порядку.

```sh
npm ci
npm test
npm run build
```

Откройте `dist/index.html`. Локальный сервер не нужен. Сборка включает код, шрифты и стили в один файл. Для обновления сайта после проверки сборки синхронизируйте `GaugeStudio.html` и `docs/index.html` с этим файлом. GitHub Pages публикует каталог `docs` из ветки `main`.

* `src/model.ts` содержит расчёты и проверку входных данных.
* `src/dial.ts` строит SVG.
* `src/viewer.ts` создаёт модель и экспортирует GLB.
* `src/editor.ts` связывает интерфейс, локальные файлы и печать.
* `tests/model.test.mjs` проверяет расчёты, импорт и формирование SVG.

Тексты лицензий Three.js, Lucide и Onest встроены в HTML.

## English

Gauge Studio is an offline editor for pressure gauge sketches. Open the standalone HTML file and click **RU** to switch to English. Choose a scale, case and dial design. Drag the model to rotate it, then use the pressure control to check the needle position. Try the JSON files in [examples](examples) using **Project → Open file**.

Save JSON to keep editing. Export the dial as SVG or PNG, save a 3D snapshot, download a textured GLB or print a PDF review sheet. WebGL 2 is required for 3D. A flat dial remains available without it. All processing is local.

The geometry is illustrative. Dimensions, threads, operating limits and compatibility require engineering review. Never use these sketches as manufacturing drawings or process safety settings.

To build, run `npm ci`, `npm test` and `npm run build` with Node.js 26 and npm 11, then open `dist/index.html`.
