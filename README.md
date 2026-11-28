# LinguaFlow — English Learning Platform

LinguaFlow is a web platform for learning English. It combines a React frontend, a Django REST API, PostgreSQL, an AI Tutor, Docker-based deployment on AWS, and a Solidity smart contract for course-completion certificate verification.

## Project links

- **Web demo:** http://13.51.70.173
- **GitHub:** https://github.com/printAngeli007/LinguaFlow
- **Current submitted commit:** `eaf9a72`

## Main functionality

- Learner workspace with English lessons, vocabulary, exercises, and progress tracking.
- Teacher tools for managing learning content.
- AI Tutor. In the current AWS beta version, basic tutor requests have been checked. The Qwen3:1.7b model was also used during local development.
- Course-completion certificates with a blockchain-backed authenticity check on Ethereum Sepolia.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Python 3.12, Django, Django REST Framework, Gunicorn |
| Database | PostgreSQL 16 |
| AI Tutor | Python service; Qwen3:1.7b used in local development; AWS beta mode |
| Web server | Nginx |
| Containers | Docker, Docker Compose |
| Cloud hosting | AWS EC2, Ubuntu 24.04 |
| Smart contract | Solidity, Ethereum Sepolia |
| Infrastructure templates | Terraform, Kubernetes manifests |
| Version control | Git, GitHub |

## Architecture

```text
Browser
   |
   v
React frontend (Nginx)
   |  /api, /admin, /media
   v
Django REST API (Gunicorn)
   |
   +----------> PostgreSQL
   |
   +----------> Certificate workflow
                    |
                    v
              Ethereum Sepolia
              CourseCertificate.sol
```

The current AWS demonstration is deployed on one EC2 instance using Docker Compose. Nginx serves the frontend and proxies API, admin, and media requests to Django. PostgreSQL is available to the application through the private Docker network and persists in a named Docker volume.

## Run locally with Docker

1. Copy `.env.example` to `.env` and fill in the required local values. Do not overwrite an existing working `.env`.

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS / Linux**
   ```bash
   cp .env.example .env
   ```

2. Start the app from the project root:
   ```bash
   docker compose up --build -d
   ```

3. Open:
   - Web app: http://localhost:8080
   - API health: http://localhost:8000/api/health/
   - Django Admin: http://localhost:8000/admin/

Create an administrator account when needed:

```bash
docker compose exec backend python manage.py createsuperuser
```

The Compose setup uses a persistent PostgreSQL volume named `postgres_data`. Do not run `docker compose down -v` unless you intentionally want to delete the database volume and its contents.

## AI Tutor

The AI Tutor is integrated into the learning platform. Basic requests were checked in the AWS beta version. During local development, the backend was also connected to Ollama with the `qwen3:1.7b` model.

For local Ollama development, install Ollama and download the model:

```bash
ollama pull qwen3:1.7b
```

For a Dockerized backend on Windows, the local `.env` can contain:

```env
OLLAMA_ENABLED=1
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen3:1.7b
OLLAMA_NUM_CTX=2048
OLLAMA_TIMEOUT=180
```

Run Ollama on the host computer and make sure the backend container can reach it. Do not expose the Ollama API to the public internet.

## Blockchain — course certificate verification

The blockchain feature is designed for verifying the authenticity of LinguaFlow course-completion certificates. It is not a voting application.

The workflow is:

1. Django checks that the learner has completed the exercises in a published lesson.
2. Django stores the certificate details in PostgreSQL and calculates a canonical Ethereum Keccak-256 hash.
3. The React Certificates page connects to MetaMask using ethers v6.
4. The contract owner submits the certificate hash to `CourseCertificate.sol` on Ethereum Sepolia.
5. Django checks the Sepolia transaction receipt and the `CertificateIssued` event before marking the certificate as registered on-chain.
6. The certificate hash can be checked against the smart contract. Personal details and the full certificate are kept off-chain; only the hash and relevant timestamps are stored on-chain.

### Sepolia configuration

Add these variables to the existing backend `.env` file. The contract address below is the deployed LinguaFlow `CourseCertificate` address on Sepolia:

```env
BLOCKCHAIN_CHAIN_ID=11155111
BLOCKCHAIN_CONTRACT_ADDRESS=0xed2bbc34fD8654adfFe8096af0d5b4E996E1a37F
BLOCKCHAIN_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

Do not replace the whole `.env` file. Add or update only these three entries, while preserving the Django secret key, PostgreSQL credentials, and other existing settings. Keep `.env` out of GitHub. The chain ID, contract address, and public RPC URL are configuration values; private keys, seed phrases, and account credentials must never be stored in the project README or committed to Git.

After changing the backend environment, rebuild/restart the application:

```bash
docker compose up -d --build backend frontend
```

The MetaMask account that deployed the contract is the contract owner and is required for issuing certificates. Use Sepolia test ETH only; do not use Ethereum mainnet funds.

### Blockchain API endpoints

- `GET /api/blockchain/config/` — returns the configured public chain ID, contract address, RPC URL, and configuration status.
- `GET /api/certificates/` — returns the authenticated learner's certificates.
- `POST /api/certificates/` — prepares a certificate for a completed published lesson. The request includes `lesson_id`.
- `POST /api/certificates/<uuid>/confirm/` — confirms an issuance transaction after the backend validates its Sepolia receipt and expected event.

Smart contract source and test scenarios are in `blockchain/contracts/CourseCertificate.sol` and `blockchain/docs/TEST_CASES.md`.

## AWS deployment

The live educational demo is hosted on AWS EC2 (Ubuntu 24.04) and runs through Docker Compose:

- Public web traffic reaches Nginx on port 80.
- Nginx proxies `/api/`, `/admin/`, and `/media/` to Django within the Docker network.
- PostgreSQL is not exposed publicly; its data persists in the Docker volume.
- The server `.env` is maintained directly on EC2 and is not part of the Git repository.

The current demo uses an EC2 public IP and HTTP. A custom domain, HTTPS certificate automation, high availability, centralized monitoring, and automated backups are outside this educational deployment setup. Restrict SSH (port 22) to a trusted IP address. Do not expose PostgreSQL (5432), Django (8000), or Ollama (11434) directly to the internet.

To update the deployed application after pulling the latest source on EC2:

```bash
docker compose build backend
docker compose build frontend
docker compose up -d backend frontend
```

## Infrastructure templates

Terraform starter files are in `infra/aws/`; Kubernetes manifests are in `infra/kubernetes/`. These are educational infrastructure templates. The current public demo is deployed on EC2 with Docker Compose, not on EKS or ECS/Fargate. Review resource names, secrets, security rules, and potential AWS costs before using the templates.

## Mobile application

LinguaFlow also includes a mobile application developed with React Native and Expo. The mobile client is maintained in the `mobile/` directory of the same repository and uses the existing Django REST API.

The mobile application is designed to provide access to the main learning features of the platform:

- User authentication
- Learning dashboard and lessons
- Vocabulary
- AI Tutor
- Learning progress
- Course certificates

The mobile application shares the backend and database with the web version, so learning data is managed through the same API.

The mobile client is developed as a separate application and is not included in the current AWS web deployment.

## Security notes

Never commit or share:

- `.env` files containing Django or database secrets;
- AWS PEM/SSH private keys;
- MetaMask private keys or seed phrases;
- API tokens, passwords, or other credentials.

Provide demonstration login details to the instructor separately and privately.
