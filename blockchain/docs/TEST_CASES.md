# CourseCertificate test cases

Use Remix VM and two accounts: deployer/issuer (Account 1) and non-owner (Account 2).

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

No real wallet funds or public network deployment are required for these tests.
