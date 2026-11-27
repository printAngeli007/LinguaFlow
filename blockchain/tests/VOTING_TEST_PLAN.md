# Voting.sol — test checklist (Remix VM)

Deploy `Voting` from account 0 with constructor argument `1000000000000000`.

1. Add candidate `Alice` with transaction value `0.001 Ether` — succeeds.
2. Add candidate `Bob` with transaction value `0.001 Ether` — succeeds.
3. Add `Alice` again with exact fee — reverts (`Candidate already exists`).
4. Add `Carol` with value `0 Ether` — reverts (`Incorrect candidate fee`).
5. Vote for `Alice` from account 1 — succeeds.
6. Vote again from account 1 — reverts (`This address has already voted`).
7. Vote for an unknown candidate from account 2 — reverts (`Candidate does not exist`).
8. Vote for `Bob` from account 2 — succeeds.
9. Call `getWinner()` from account 0 — returns a tie (`winnerName` empty, `winnerVotes` 1, `isTie` true).
10. Call `getWinner()` from account 1 — reverts (`Only the owner can call this function`).
11. Add a third candidate `Carol` with exact fee, then vote for `Carol` from account 3 and `Alice` from account 4. Call `getWinner()` from account 0 — returns `Alice` and 2 votes.
12. Call `withdrawFees()` from account 0 — succeeds; call from a non-owner — reverts.

Record screenshots of compilation, deployment, successful operations, and rejected operations for the assignment submission.
