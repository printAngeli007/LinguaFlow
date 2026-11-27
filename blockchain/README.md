# LinguaFlow Blockchain Certificates

This module is a real feature of the English-learning platform: it anchors a cryptographic proof of a course-completion certificate on an EVM blockchain. It is not a voting dApp or a separate coursework application.

## Architecture

- Django checks that the authenticated learner has completed all exercises in a published lesson.
- Django stores the certificate metadata privately in PostgreSQL and calculates an Ethereum Keccak-256 hash of canonical JSON. The payload uses a random learner reference and contains no name, email, or grade.
- React connects to MetaMask with ethers v6. The contract owner wallet submits `issueCertificate(bytes32)` on Sepolia.
- React reads `verifyCertificate(bytes32)` through a read-only Sepolia RPC endpoint.
- The Django confirmation endpoint checks the transaction receipt and the `CertificateIssued` event before marking the certificate as on-chain.

Only the 32-byte hash, issue timestamp, and optional revocation timestamp are on-chain. Personal data and the full certificate remain off-chain.

## Contract

Source: `contracts/CourseCertificate.sol`

- `issueCertificate(bytes32)` — owner-only registration of a unique non-zero certificate hash.
- `verifyCertificate(bytes32)` — returns validity, issue timestamp, and revocation timestamp.
- `revokeCertificate(bytes32)` — owner-only revocation.
- `transferOwnership(address)` — transfers issuer authority.

## Important: Remix VM vs Sepolia

Remix VM is only a temporary local test chain. Its deployed address is not reachable by the hosted LinguaFlow application and disappears when the VM resets. For the actual integration, deploy this same contract to **Ethereum Sepolia** from Remix using MetaMask. The deploying account becomes the contract owner and must be the same MetaMask account used to issue certificates in the website. Sepolia is a public testnet for application development (chain ID `11155111`); use test ETH only, never mainnet funds.

## Backend environment

Add to the backend `.env` (do not commit `.env`):

```env
BLOCKCHAIN_CHAIN_ID=11155111
BLOCKCHAIN_CONTRACT_ADDRESS=0xYOUR_SEPOLIA_CONTRACT_ADDRESS
BLOCKCHAIN_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

The default RPC is a public, rate-limited endpoint suitable for a classroom demo. You can replace it with another Sepolia JSON-RPC endpoint.

## API

- `GET /api/blockchain/config/` — exposes public chain, contract, and read-only RPC settings.
- `GET /api/certificates/` — returns the authenticated learner's certificates.
- `POST /api/certificates/` with `{ "lesson_id": 1 }` — prepares one certificate for a completed lesson and returns its hash.
- `POST /api/certificates/<uuid>/confirm/` — records a transaction only after the backend checks the Sepolia receipt and expected `CertificateIssued` event.

The React navigation contains **Certificates**. It lists completed lessons, lets the learner issue an on-chain certificate, and verifies its status from the contract.

## Test scenarios

See `docs/TEST_CASES.md` for Remix contract tests and full application integration checks.
