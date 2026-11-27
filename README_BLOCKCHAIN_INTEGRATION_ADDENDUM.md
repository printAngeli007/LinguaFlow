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
