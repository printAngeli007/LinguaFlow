# LinguaFlow Mobile (React Native + Expo)

Це мобільний клієнт для наявної платформи LinguaFlow. Він використовує той самий Django REST API, ті самі облікові записи, навчальні дані та серверний AI Tutor.

## Що вже є в MVP

- Вхід у наявний акаунт LinguaFlow з Token Authentication; токен зберігається локально на пристрої.
- Головний екран зі статистикою й переходами до навчання.
- Список уроків і перегляд вмісту уроку.
- Вправи з відправленням відповіді на Django API та відображенням результату.
- Словник із пошуком.
- AI Tutor із вибором CEFR-рівня A1–C1 та історією останніх реплік.
- Екран прогресу.
- Перегляд сертифікатів і статусу Ethereum Sepolia.
- Відображення ролі облікового запису (учень / викладач).

Мобільний MVP поки не має окремого Teacher Studio та не підписує blockchain-транзакції з мобільного гаманця. Для створення/випуску сертифіката наразі використовується вебверсія; застосунок показує збережені сертифікати й статус on-chain.

## Вимоги

- Node.js 22.13 або новіший сумісний реліз 22.x.
- npm.
- Expo Go на Android/iOS для запуску в режимі розробки.
- Запущений LinguaFlow Django API або доступ до розгорнутого AWS API.

Проєкт використовує Expo SDK 58, React Native 0.88 та React 19.3.

## Запуск на Windows

Відкрий PowerShell або CMD у папці `mobile`:

```powershell
Copy-Item .env.example .env
npm install
npx expo install --fix
npx expo start
```

Потім відкрий Expo Go на телефоні та відскануй QR-код. За потреби перевір сумісність пакетів командою `npx expo-doctor`. Для Android Emulator можна виконати:

```powershell
npm run android
```

Якщо Expo Go не підключається до комп'ютера, спробуй:

```powershell
npx expo start --tunnel
```

## Налаштування API

За замовчуванням `.env.example` вказує на поточну AWS beta:

```env
EXPO_PUBLIC_API_URL=http://13.51.70.173/api
```

Можливі варіанти:

| Середовище | API URL |
|---|---|
| AWS beta | `http://13.51.70.173/api` |
| Android Emulator + локальний backend | `http://10.0.2.2:8000/api` |
| Фізичний телефон + backend на тому самому Wi-Fi | `http://IP_ТВОГО_ПК:8000/api` |
| iOS Simulator + локальний backend | `http://localhost:8000/api` |

Щоб змінити адресу, відредагуй `mobile/.env`, збережи файл і перезапусти Expo. Для фізичного телефона й локального backend комп'ютер і телефон мають бути в одній Wi-Fi мережі. Через мобільний інтернет зручно використовувати публічний AWS URL.

Зверни увагу: AWS beta зараз доступна через HTTP. У конфігурації Expo дозволено HTTP для цієї демонстраційної збірки. Для production-релізу необхідно налаштувати HTTPS і вимкнути дозвіл незахищеного HTTP.

## Демо-акаунти

- Учень: `demo` / `LearnEnglish123!`
- Викладач: `teacher` / `TeachEnglish123!`

Для публічної production-версії ці паролі потрібно замінити.

## API, яке використовує застосунок

| Метод | Endpoint | Призначення |
|---|---|---|
| GET | `/api/health/` | Перевірка доступності API |
| POST | `/api/auth/login/` | Вхід і отримання Token |
| GET | `/api/auth/me/` | Поточний користувач і роль |
| GET | `/api/lessons/` | Опубліковані уроки з вправами |
| GET | `/api/vocabulary/` | Словник |
| POST | `/api/exercises/{id}/submit/` | Відправлення відповіді на вправу |
| GET | `/api/progress/` | Прогрес користувача |
| POST | `/api/tutor/chat/` | Повідомлення AI Tutor |
| GET | `/api/blockchain/config/` | Конфігурація Sepolia |
| GET | `/api/certificates/` | Сертифікати користувача |

Для запитів після входу застосунок передає заголовок `Authorization: Token <token>`.

## Типовий порядок перевірки

1. Запусти застосунок і перевір, що на екрані Account API connection повертає `ok`.
2. Увійди як `demo`.
3. Відкрий Lessons, обери урок і надішли відповідь на одну вправу.
4. Перевір, що результат відображається, а Progress оновлюється.
5. Відкрий Vocabulary і перевір пошук.
6. Відкрий AI Tutor і надішли коротке запитання, наприклад `Explain Present Simple`.
7. Відкрий Certificates і перевір конфігурацію Sepolia та наявні записи.
8. Вийди й повтори вхід як `teacher`; застосунок має показати роль Teacher.

## Структура

```text
mobile/
  App.js
  app.json
  babel.config.js
  package.json
  .env.example
  src/
    api.js
    config.js
```

Токен зберігається через AsyncStorage. Секретні ключі, приватні ключі гаманців або паролі сервера в мобільний застосунок не вбудовуються.
