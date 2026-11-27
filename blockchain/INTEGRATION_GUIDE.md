# LinguaFlow Blockchain Certificates — integration guide

## Flow

1. The learner completes all exercises in a published lesson. `UserProgress.completed` becomes true.
2. The learner opens **Certificates** in React.
3. `POST /api/certificates/` checks the authenticated user owns completed progress for the requested lesson. Django creates one certificate per user/lesson and generates a stable canonical payload.
4. Python `pycryptodome` calculates Ethereum Keccak-256 over UTF-8 canonical JSON. The returned 32-byte hash is passed to `CourseCertificate.issueCertificate`.
5. MetaMask signs the transaction. The issuing wallet must be the contract owner. React waits for transaction confirmation, then records its hash via the authenticated confirm endpoint.
6. The React UI verifies the certificate using the Sepolia JSON-RPC endpoint and `verifyCertificate(bytes32)`.

## Important: use Sepolia, not Remix VM

The already-tested Remix VM deployment is local to that Remix session. It has no persistent public address and the hosted LinguaFlow website cannot access it. Deploy the same Solidity source to Ethereum Sepolia through Remix's **Injected Provider - MetaMask** environment. The account that deploys the contract becomes its owner. Use that same wallet when issuing certificates in the website. Sepolia chain ID: `11155111`. The configured public read RPC is `https://ethereum-sepolia-rpc.publicnode.com`; public endpoints are rate-limited and intended for demos.

## Backend `.env`

```env
BLOCKCHAIN_CHAIN_ID=11155111
BLOCKCHAIN_CONTRACT_ADDRESS=0x...
BLOCKCHAIN_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

Do not put a wallet private key in Django, `.env`, GitHub, or this project. MetaMask signs writes in the browser. Only hashes are stored on-chain; all personal details remain off-chain in PostgreSQL.

## Local/EC2 update

After applying this integration in the project root:

```bash
# Backend
python manage.py migrate

# Frontend
cd frontend && npm install && npm run build
```

For Docker Compose, rebuild after updating files and adding the Sepolia contract address to backend `.env`:

```bash
docker compose up -d --build backend frontend
```

The backend start command also runs migrations. Do not expose PostgreSQL or Django port 8000 publicly.
