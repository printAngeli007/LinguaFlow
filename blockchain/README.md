# LinguaFlow Blockchain Lab

## Purpose

Blockchain is used as a project feature for **verifiable English-course completion certificates**. It is not a separate voting application and it is not a set of unrelated coursework contracts.

When a learner completes a course, LinguaFlow can create a certificate off-chain, calculate a Keccak-256 hash of its canonical data, and register that hash in the `CourseCertificate` smart contract. Anyone with the certificate can later check that its contents match the proof recorded on-chain.

## What is stored on-chain

Only the certificate hash, issue timestamp, and (if applicable) revocation timestamp are stored on-chain. Do **not** store a learner's name, email, grades, or the full certificate on a public blockchain. The complete certificate and learner data remain in LinguaFlow's Django/PostgreSQL storage.

## Contract

`contracts/CourseCertificate.sol`

Functions:

- `issueCertificate(bytes32 certificateHash)` — only the contract owner (the authorised issuer) can register a certificate hash. A hash can only be issued once.
- `verifyCertificate(bytes32 certificateHash)` — read-only check that returns validity and timestamps.
- `revokeCertificate(bytes32 certificateHash)` — only the owner can revoke a previously issued certificate.
- `transferOwnership(address newOwner)` — transfers issuing authority to another address.

Events:

- `CertificateIssued`
- `CertificateRevoked`
- `OwnershipTransferred`

## Quick educational test in Remix

1. Open https://remix.ethereum.org/.
2. Create a file named `CourseCertificate.sol` and paste the contract source.
3. In Solidity Compiler, select a compiler version `0.8.24` or compatible `0.8.x`, then compile.
4. In Deploy & Run Transactions, choose **Remix VM** and deploy the contract. The deploying account becomes the issuer/owner.
5. Use a 32-byte hash for testing, for example:
   `0x1111111111111111111111111111111111111111111111111111111111111111`
6. Call `issueCertificate` with that hash. Try it from another Remix account; it must fail because that account is not the owner.
7. Call `verifyCertificate` with the same hash; it should return `valid = true` and a non-zero issue timestamp.
8. Try issuing the same hash again; it must fail as a duplicate.
9. Call `revokeCertificate` as the owner and verify again; `valid` should now be `false` and `revokedAt` non-zero.

Remix VM is a local test environment; it does not spend real cryptocurrency and does not publish to a public blockchain.

## Planned LinguaFlow integration

1. Django creates the certificate record after a learner completes a course.
2. Django produces a canonical certificate payload (for example: certificate ID, course ID, completion date, and a non-identifying learner reference) and computes its **Keccak-256** hash.
3. An authorised issuer account calls `issueCertificate(hash)`.
4. LinguaFlow stores the transaction hash and contract/network metadata alongside the off-chain certificate record.
5. The React UI presents a verification page or QR code. The page recomputes the hash from the certificate data and calls `verifyCertificate(hash)`.

The blockchain contract in this module is the first implementation component. The Django issuance flow, wallet/transaction integration, and React verification screen are separate integration steps and should not be described as complete until implemented and tested.
