# LinguaFlow — English Learning Platform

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

## AI Tutor (локальна модель Ollama)

AI Tutor працює з локальною генеративною моделлю через [Ollama](https://ollama.com/). Для поточної конфігурації проєкту використовується `qwen3:1.7b`. OpenAI API key або платна підписка для роботи локального AI не потрібні.

### 1. Встановіть Ollama та завантажте модель

Встановіть Ollama для Windows, а потім у CMD виконайте:

```cmd
ollama pull qwen3:1.7b
```

Якщо команда `ollama` не розпізнається, використайте повний шлях:

```cmd
"%LOCALAPPDATA%\Programs\Ollama\ollama.exe" pull qwen3:1.7b
```

### 2. Дозвольте Docker звертатися до Ollama на Windows

Оскільки Backend працює в Docker, Ollama має слухати не лише `localhost`, а адресу `0.0.0.0:11434`. Закрийте Ollama з системного трея, відкрийте CMD і запустіть сервер:

```cmd
set "OLLAMA_HOST=0.0.0.0:11434"
"%LOCALAPPDATA%\Programs\Ollama\ollama.exe" serve
```

Залиште це вікно відкритим, поки користуєтеся AI Tutor. У Windows Firewall дозвольте доступ до порту `11434` лише в потрібному приватному мережевому профілі. Не налаштовуйте переадресацію цього порту на роутері та не відкривайте Ollama в публічний інтернет.

### 3. Налаштуйте `.env`

Додайте або оновіть у кореневому `.env` такі змінні, не видаляючи наявні налаштування Django та PostgreSQL:

```env
OLLAMA_ENABLED=1
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen3:1.7b
OLLAMA_NUM_CTX=2048
OLLAMA_TIMEOUT=180
```

`host.docker.internal` — адреса хост-комп'ютера, за якою контейнер Backend звертається до Ollama на Windows.

### 4. Перезапустіть Backend

Після зміни `.env` у корені проєкту виконайте:

```cmd
docker compose up -d --build backend frontend
```

Перевірити доступність Ollama з контейнера Backend можна командою:

```cmd
docker exec linguaflow-backend python -c "import urllib.request; print(urllib.request.urlopen('http://host.docker.internal:11434/api/tags', timeout=10).read().decode())"
```

У відповіді має бути модель `qwen3:1.7b`.

### Як AI Tutor використовує навчальні матеріали

AI Tutor отримує інструкції відповідно до рівня CEFR, останні репліки діалогу та контекст опублікованих уроків і словника з PostgreSQL. Це retrieval/context injection — передавання релевантного контексту моделі під час запиту, а не fine-tuning або перенавчання моделі.

Якщо `OLLAMA_ENABLED=0`, застосунок використовує demo mode із заготовленими відповідями. Це не генеративна модель. Якщо Ollama увімкнена, але недоступна, перевірте, чи працює `ollama serve`, чи слухає сервер `0.0.0.0:11434`, та чи доступна адреса `host.docker.internal:11434` із контейнера Backend.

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
## Blockchain Certificate Verification

LinguaFlow includes a certificate verification feature backed by the `CourseCertificate` Solidity contract. A learner can request a certificate only after completing all exercises in a published lesson. Django stores the certificate details privately in PostgreSQL and calculates a canonical Ethereum Keccak-256 hash. Only that 32-byte hash is registered on-chain; names, emails, scores, and full certificate data stay off-chain.

The React **Certificates** page uses MetaMask and ethers v6 to issue a certificate from the contract owner wallet and verify a certificate hash against Ethereum Sepolia. Django verifies the transaction receipt and `CertificateIssued` event before recording the transaction metadata.

### Enable Ethereum Sepolia

Add these public settings to the backend `.env` (do not commit `.env`):

```env
BLOCKCHAIN_CHAIN_ID=11155111
BLOCKCHAIN_CONTRACT_ADDRESS=0xYOUR_SEPOLIA_CONTRACT_ADDRESS
BLOCKCHAIN_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

Deploy `blockchain/contracts/CourseCertificate.sol` to **Ethereum Sepolia** from Remix using MetaMask. The deploying MetaMask account becomes the contract owner and must be used to issue certificates in the website. Sepolia uses test ETH only; do not use Ethereum mainnet or real funds. A contract deployed in Remix VM is local to that VM and cannot be reached from the hosted site.

The authenticated Django endpoints are `GET/POST /api/certificates/` and `POST /api/certificates/<uuid>/confirm/`. `GET /api/blockchain/config/` exposes the public network, contract address, and read-only RPC URL to the frontend.
