<a href="https://tompribor.ru/"><img src="docs/tompribor.png" width="238" alt="ТомПрибор · TomPribor"></a>

# Gauge Studio by TomPribor

**[Открыть редактор в браузере](https://dnevnikrusacha-tech.github.io/GaugeStudio/)** · **[Open the live editor](https://dnevnikrusacha-tech.github.io/GaugeStudio/)** · [English guide](#english)

Gauge Studio — редактор эскизов стрелочных манометров. Его разработала компания [ООО ТПК «ТомПрибор»](https://tompribor.ru/), Томск. Задайте пределы шкалы, пересчитайте давление и посмотрите, как будут читаться деления на 3D-модели.

**[Каталог приборов](https://tompribor.ru/catalog/)** · [О компании](https://tompribor.ru/company/) · [Контакты](https://tompribor.ru/contacts/)

Для работы без интернета [скачайте HTML](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.2.0/GaugeStudio.html) и откройте его в браузере. [Пример 3D-модели](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.2.0/GaugeStudio-demo.glb) можно посмотреть отдельно.

[Offline HTML](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.2.0/GaugeStudio.html) · [3D sample](https://github.com/dnevnikrusacha-tech/GaugeStudio/releases/download/v0.2.0/GaugeStudio-demo.glb) · [Исходники и примеры / Source and examples (ZIP)](https://github.com/dnevnikrusacha-tech/GaugeStudio/archive/refs/heads/main.zip)

![Редактор шкалы и объёмная модель](docs/preview.png)

## Начало работы

Перейдите по ссылке вверху страницы или откройте скачанный HTML-файл. Для объёмного вида нужен WebGL 2. Если он недоступен, редактор откроет плоский циферблат.

1. В разделе «Шкала» задайте единицы, минимум и максимум. Введите число интервалов между подписанными отметками и число делений в каждом интервале. Дробные числа можно вводить с запятой или точкой.
2. Выберите вторую шкалу или добавьте цветовые зоны. Зоны можно ставить вплотную. Пересечения редактор отклонит.
3. В разделе «Корпус» выберите диаметр, расположение и обозначение штуцера, отделку. В «Оформлении» измените фон, цвет стрелки и надписи. Новый эскиз открывается с логотипом «ТомПрибора». Его можно убрать, заменить своим PNG или JPEG либо вернуть кнопкой «Логотип „ТомПрибора“».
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
| GLB | Модель с текстурой шкалы и фиксированным положением стрелки. Сведения о разработчике редактора записаны в поле `extras` корневого узла. |
| PDF | Лист согласования с подписью Gauge Studio и ссылкой на сайт «ТомПрибора». Выберите сохранение в PDF в окне печати браузера. |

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

[TomPribor](https://tompribor.ru/) in Tomsk, Russia, develops Gauge Studio, a browser-based pressure gauge editor. [Open the editor](https://dnevnikrusacha-tech.github.io/GaugeStudio/) or download the standalone HTML for offline use. Click **RU** to switch to English. The [instrument catalogue](https://tompribor.ru/catalog/) and [company information](https://tompribor.ru/company/) are available in Russian.

Choose a scale, convert pressure units and rotate the 3D model to check the needle position. Open **Design** to replace the TomPribor logo with a PNG or JPEG, remove it or restore it. Try the JSON files in [examples](examples) using **Project → Open file**. Older projects keep their existing text and logos.

Save JSON to keep editing. Export the dial as SVG or PNG, save a 3D snapshot, download a textured GLB or print a PDF review sheet. WebGL 2 is required for 3D. A flat dial remains available without it. Files are processed locally. The GLB metadata and PDF credit the editor developer. They do not identify the manufacturer of a particular instrument.

The geometry is illustrative. Dimensions, threads, operating limits and compatibility require engineering review. Never use these sketches as manufacturing drawings or process safety settings.

To build, run `npm ci`, `npm test` and `npm run build` with Node.js 26 and npm 11, then open `dist/index.html`.
