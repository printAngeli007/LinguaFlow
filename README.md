# LinguaFlow — AI-Powered English Learning Platform

Full-stack навчальна платформа: Django REST API, React Web, React Native / Expo, AI Tutor, PostgreSQL, Docker, Kubernetes, AWS Terraform starter та GitHub Actions.

## Запуск через Docker Desktop
1. Скопіюйте `.env.example` у `.env` (`Copy-Item .env.example .env` у PowerShell).
2. У корені проєкту виконайте `docker compose up --build`.
3. Відкрийте:
   - Web: http://localhost:8080
   - API health: http://localhost:8000/api/health/
   - Admin: http://localhost:8000/admin/ (створіть адміністратора командою нижче).

Демо-акаунт: `demo` / `LearnEnglish123!`.

Створити адміністратора для Django Admin:

```bash
docker compose exec backend python manage.py createsuperuser
```

## Локальний backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```
Без `DB_HOST` backend використовує SQLite. У Docker Compose використовується PostgreSQL.

## Frontend
```powershell
cd frontend
npm install
npm run dev
```
Vite: http://localhost:5173, API: http://localhost:8000.

## AI Tutor
Для справжніх AI-відповідей створіть API key у кабінеті AI-провайдера та задайте `OPENAI_API_KEY`, `OPENAI_MODEL` і `OPENAI_BASE_URL` у `.env`. API key для OpenAI API оформлюється окремо від підписки ChatGPT і може вимагати налаштованої оплати API. Після зміни `.env` перебудуйте backend: `docker compose up -d --build backend`.

Без ключа Tutor працює в demo mode: кілька заготовлених граматичних пояснень і прикладів. Це не генеративна модель. З API key Tutor використовує CEFR-інструкції, останні репліки діалогу та контекст опублікованих уроків і словника з PostgreSQL. Це контекстне навчання (retrieval/context injection), не fine-tuning моделі.

## Kubernetes / AWS
Kubernetes manifests: `infra/kubernetes/`. Замініть image names і Secret values перед застосуванням.
AWS Terraform starter: `infra/aws/`. Він готує ECR, приватний зашифрований S3 bucket із versioning, S3 IAM policy, security group та RDS PostgreSQL. Для S3-файлів увімкніть `USE_S3=1`, задайте `AWS_STORAGE_BUCKET_NAME` і надайте застосунку IAM policy. Реальне розгортання ECS/Fargate або App Runner потребує AWS account, credentials та перевірки вартості.

## GitHub
```bash
git init
git add .
git commit -m "Initial LinguaFlow platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/linguaflow-platform.git
git push -u origin main
```

## Межі MVP
Реальні платежі, email та push notifications не реалізовані. Mobile — базовий Expo-клієнт. Production AWS/Kubernetes потребує секретів, TLS, ingress, observability і security review. Не комітьте `.env`, API keys чи Terraform state.


## Mobile app (Expo / React Native)

Node.js 22.13+ is recommended for the selected Expo SDK 58 toolchain. From the `mobile` folder:

```bash
npm install
npx expo start
```

The Android emulator uses `http://10.0.2.2:8000/api`. For a physical phone, replace `API_BASE_URL` in `mobile/App.js` with your computer's LAN IP address. The phone and computer must be on the same network.

## Course mapping

See `docs/COURSE_MAPPING.md` for the mapping from each discipline to concrete code and demonstration evidence.


## Photography
The web interface includes real Unsplash photographs for the dashboard, lesson cards and AI Tutor panel. They load from Unsplash's image CDN and therefore require an internet connection. Full photographer attribution and source links are in `docs/IMAGE_CREDITS.md`.


## Teacher Studio

Увійдіть як `teacher` / `TeachEnglish123!`. Для користувача з групою Django `Teachers` або прапорцем `is_staff` у навігації з'явиться Teacher Studio. Викладач може створювати, редагувати, публікувати та видаляти уроки, додавати вправи й слова словника. Матеріали опублікованих уроків доступні AI Tutor як навчальний контекст.

Управління доступом: у Django Admin можна призначити користувача до групи `Teachers`. Група створюється командою `seed_demo`. Звичайні учні не мають доступу до teacher API.


### Teacher login

- Username: `teacher`
- Password: `TeachEnglish123!`

Після `docker compose up -d --build backend` команда `seed_demo` створює локальний демо-акаунт `teacher` і групу `Teachers`. Увійдіть в UI під цим користувачем — з'явиться `Teacher Studio`. Там доступні створення, редагування, публікація й видалення уроків, а також додавання вправ і слів. Для production видаліть або змініть демо-паролі та створіть реальних користувачів через захищений адміністративний процес.
