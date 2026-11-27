# CourseCertificate test cases

## A. Solidity contract test in Remix VM

Use Remix VM with two accounts: deployer/issuer (Account 1) and non-owner (Account 2). This tests contract logic only; Remix VM is not the live network used by the website.

| # | Action | Expected result |
|---|---|---|
| 1 | Deploy from Account 1 | Account 1 is `owner` |
| 2 | Account 1 issues a non-zero hash | Transaction succeeds; `CertificateIssued` emitted |
| 3 | Verify the issued hash | `valid = true`, `issuedAt > 0`, `revokedAt = 0` |
| 4 | Account 2 tries to issue another hash | Reverts: owner only |
| 5 | Account 1 tries to issue the same hash again | Reverts: duplicate certificate |
| 6 | Account 1 tries to issue zero hash | Reverts: zero hash is not allowed |
| 7 | Account 1 revokes an issued hash | Transaction succeeds; `CertificateRevoked` emitted |
| 8 | Verify the revoked hash | `valid = false`, `revokedAt > 0` |
| 9 | Account 1 tries to revoke it again | Reverts: already revoked |
| 10 | Account 2 tries to revoke a certificate | Reverts: owner only |
| 11 | Account 1 transfers ownership to Account 2 | `owner` becomes Account 2 |

## B. LinguaFlow application integration

| # | Action | Expected result |
|---|---|---|
| 1 | Request a certificate before completing all lesson exercises | Django returns HTTP 400 |
| 2 | Complete every exercise in a published lesson and open Certificates | The completed lesson appears |
| 3 | Request a certificate | Django returns a stable 32-byte Keccak hash; no learner PII is included in the payload |
| 4 | Connect MetaMask on Sepolia with the contract owner account and issue | MetaMask asks to sign; Sepolia transaction succeeds |
| 5 | Confirm the transaction in Django | Backend verifies the receipt and `CertificateIssued` event, then stores the transaction hash |
| 6 | Click Verify on-chain | The contract returns `valid = true` |
| 7 | Try to issue from a non-owner wallet | Contract rejects the transaction |
| 8 | Revoke with the owner account in Remix/contract tool and verify from the app | The UI reports that the certificate is revoked/invalid |

No mainnet ETH or real-money transactions are needed. Use Sepolia test ETH only for the public integration test.
