# locodriver.ru — статический сайт

Содержимое для публикации на домене **locodriver.ru** через **Cloudflare Pages**.

Эта папка — staging area внутри основного репозитория LocoDriver.
В продакшне файлы должны лежать в **отдельном Git-репозитории**, подключённом
к Cloudflare Pages. Шаги ниже.

## Структура

```
website/
├── index.html                              ← главная страница (лендинг)
├── r/
│   └── index.html                          ← redirect-страница для shared-маршрутов
├── .well-known/
│   └── assetlinks.json                     ← Android App Links верификация
├── _headers                                ← конфигурация HTTP-заголовков Cloudflare Pages
└── README.md                               ← этот файл
```

## Что делает сайт

| URL | Что отдаётся | Когда это видит пользователь |
|---|---|---|
| `https://locodriver.ru/` | Главная страница (`index.html`) | При прямом заходе на домен |
| `https://locodriver.ru/r/{id}` | Redirect-страница (`r/index.html`) | Только если App Links не сработали (десктоп, старый Android, нет приложения). На современном Android с настроенным App Link страница НЕ загружается — ОС открывает приложение напрямую. |
| `https://locodriver.ru/.well-known/assetlinks.json` | JSON с SHA-256 ключа подписи | Эту ссылку Android запрашивает один раз при установке приложения, чтобы зарегистрировать App Link. Пользователь её не видит. |

## Деплой на Cloudflare Pages

### Шаг 1. Создать отдельный GitHub-репозиторий

1. Зайти на https://github.com/new
2. Имя: `locodriver-site` (или любое другое)
3. Visibility: **Public** или **Private** — Cloudflare Pages работает с обоими
4. Создать
5. Скопировать **содержимое папки `website/`** из основного репозитория LocoDriver
   в корень нового репозитория `locodriver-site` (без самой папки `website/` — её содержимое должно быть на верхнем уровне нового репо)
6. Закоммитить и запушить

Структура `locodriver-site` должна быть такой:
```
locodriver-site/
├── index.html
├── r/index.html
├── .well-known/assetlinks.json
└── _headers
```

### Шаг 2. Подключить к Cloudflare Pages

1. https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. Авторизоваться через GitHub, выбрать репозиторий `locodriver-site`
3. Build settings:
    - **Project name:** `locodriver-site`
    - **Production branch:** `main`
    - **Framework preset:** `None`
    - **Build command:** оставить пустым
    - **Build output directory:** `/`
4. **Save and Deploy**
5. Через минуту получите URL `https://locodriver-site.pages.dev` — это пока временный домен. Откройте его, проверьте что главная и `/r/test` работают.

### Шаг 3. Привязать собственный домен locodriver.ru

1. В свойствах созданного Pages-проекта → **Custom domains** → **Set up a custom domain**
2. Ввести `locodriver.ru` → Cloudflare автоматически добавит DNS-запись (если домен уже добавлен в Cloudflare DNS) и выпустит HTTPS-сертификат через Let's Encrypt
3. Подождать ~5–10 минут — статус сменится на **Active**
4. Дополнительно в **Custom domains** → добавить ещё `www.locodriver.ru`
   с настройкой redirect → `locodriver.ru` (или просто оставить два домена)

### Шаг 4. Проверить

В браузере должны открываться:

```
https://locodriver.ru/                                  → главная
https://locodriver.ru/r/test                            → пробует открыть приложение, затем PWA на app.locodriver.ru/share/test
https://locodriver.ru/.well-known/assetlinks.json       → JSON с SHA-256
```

**Проверка `assetlinks.json` через Google API:**
```
https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://locodriver.ru&relation=delegate_permission/common.handle_all_urls
```
Откройте этот URL — должен вернуться JSON с одним statement, в котором ваш package_name и SHA-256.

## Связь с приложением

После того как `assetlinks.json` доступен по адресу `https://locodriver.ru/.well-known/assetlinks.json`,
**пересоберите Android-приложение и установите его на устройство**. При первом запуске Android
обратится к этому файлу и зарегистрирует App Link. Проверить, прошла ли верификация:

```bash
adb shell pm get-app-links com.z_company.loco_driver
```

Должно быть `verified` для домена `locodriver.ru`. Если `1024 (legacy_failure)` или `1` — что-то не так:
- проверьте, что `_headers` корректно отдаёт `Content-Type: application/json` для `.well-known/assetlinks.json`
- убедитесь, что SHA-256 в `assetlinks.json` совпадает с реальным ключом подписи установленного APK
- передеплойте сайт после правки

## Когда обновлять файлы здесь

| Когда | Что делать |
|---|---|
| Сменился ключ подписи Android (новый keystore) | Обновить SHA-256 в `.well-known/assetlinks.json` |
| Появилась публикация в Google Play | Добавить второй SHA-256 (из Play Console → App signing) в `sha256_cert_fingerprints` |
| Появился платный Apple Developer Program | Добавить файл `.well-known/apple-app-site-association` (формат описан в Apple docs) |
| Хочется обновить лендинг | Редактируйте `index.html` |
| Появилась новость (релиз, новая функция) | Добавьте `<article class="news-item">` **сверху** списка в `news.html` и обновите выдержку в секции `NEWS` в `index.html` (заголовок, дата, текст, ссылка «Подробнее» на якорь новости) |
| Сменился иконка/название стора | Обновите ссылки в `index.html` и `r/index.html` |

## Структура исходящей и входящей ссылки

**Отправитель** может поделиться одним или несколькими маршрутами:
1. Для каждого маршрута приложение вызывает `POST /v1/share/route`; сервер сохраняет его и возвращает `id`.
2. Для одного маршрута ссылка выглядит как `https://locodriver.ru/r/{id}`. Для группы первый ID находится в пути, остальные передаются через `?routes=id2,id3,...`.
3. Получатель нажимает ссылку в Telegram. Android с верифицированным App Link открывает приложение, а PWA получает все ID в маршруте `/share/{id}?routes=...`.
4. Если нативное приложение не перехватило ссылку, `404.html` пробует `locodriver://share/{id}?routes=...`, затем открывает PWA по `https://app.locodriver.ru/share/{id}?routes=...`.
5. Каждый ID загружается через `GET /v1/share/route/{id}`. Клиент показывает импорт маршрутов и позволяет сохранить их.

Редирект обязан передавать `routes` и в кастомную схему, и в адрес веб-версии. Если параметр потеряется, получатель увидит только первый маршрут.

## iOS

В текущей конфигурации **не используются Universal Links**. Ссылка `locodriver://` может открыть нативное iOS-приложение, если оно установлено и зарегистрировало схему. Если доступна только PWA, внешняя ссылка откроется в браузере или встроенном браузере мессенджера: домашний ярлык PWA не может перехватывать внешние HTTPS-ссылки. Чтобы ссылка запускала iOS-клиент напрямую, потребуется нативное приложение с Universal Links.

Когда будете готовы включить Universal Links, нужен файл `.well-known/apple-app-site-association` (без расширения!) с содержимым:

```json
{
  "applinks": {
    "apps": [],
    "details": [{
      "appID": "TEAM_ID.com.z_company.loco_driver",
      "paths": ["/r/*"]
    }]
  }
}
```

Подставьте Team ID вместо `TEAM_ID`, затем добавьте в Xcode в TARGETS → iosApp → Signing & Capabilities → **Associated Domains** домен `applinks:locodriver.ru`. Передеплойте сайт и пересоберите нативное приложение.
