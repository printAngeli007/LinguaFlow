// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Voting
/// @notice A simple paid candidate-registration and one-address-one-vote contract.
contract Voting {
    struct Candidate {
        string name;
        uint256 voteCount;
    }

    address public immutable owner;
    uint256 public immutable candidateFee;

    Candidate[] private candidates;
    mapping(bytes32 => uint256) private candidateIndexPlusOne;
    mapping(address => bool) public hasVoted;

    uint256 public totalVotes;

    event CandidateAdded(string name, uint256 feePaid);
    event VoteCast(address indexed voter, string candidate);
    event FeesWithdrawn(address indexed owner, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can call this function");
        _;
    }

    /// @param candidateFeeWei Registration fee for each candidate, in wei.
    /// Example: 0.001 ether = 1000000000000000 wei.
    constructor(uint256 candidateFeeWei) {
        require(candidateFeeWei > 0, "Candidate fee must be greater than zero");
        owner = msg.sender;
        candidateFee = candidateFeeWei;
    }

    /// @notice Adds a candidate. The caller must pay the exact registration fee.
    function addCandidate(string calldata name) external payable {
        require(bytes(name).length > 0, "Candidate name cannot be empty");
        require(msg.value == candidateFee, "Incorrect candidate fee");

        bytes32 candidateKey = keccak256(bytes(name));
        require(candidateIndexPlusOne[candidateKey] == 0, "Candidate already exists");

        candidates.push(Candidate({name: name, voteCount: 0}));
        candidateIndexPlusOne[candidateKey] = candidates.length;

        emit CandidateAdded(name, msg.value);
    }

    /// @notice Casts one vote for an existing candidate. Each address can vote once.
    function vote(string calldata candidate) external {
        require(!hasVoted[msg.sender], "This address has already voted");

        bytes32 candidateKey = keccak256(bytes(candidate));
        uint256 indexPlusOne = candidateIndexPlusOne[candidateKey];
        require(indexPlusOne != 0, "Candidate does not exist");

        hasVoted[msg.sender] = true;
        uint256 candidateIndex = indexPlusOne - 1;
        candidates[candidateIndex].voteCount += 1;
        totalVotes += 1;

        emit VoteCast(msg.sender, candidate);
    }

    /// @notice Returns the winner information. Only the contract owner can call it.
    /// @return winnerName Empty when there is a tie.
    /// @return winnerVotes Highest vote count.
    /// @return isTie True when two or more candidates share the highest vote count.
    function getWinner()
        external
        view
        onlyOwner
        returns (string memory winnerName, uint256 winnerVotes, bool isTie)
    {
        require(candidates.length > 0, "No candidates have been added");

        winnerName = candidates[0].name;
        winnerVotes = candidates[0].voteCount;

        for (uint256 i = 1; i < candidates.length; i++) {
            uint256 currentVotes = candidates[i].voteCount;

            if (currentVotes > winnerVotes) {
                winnerName = candidates[i].name;
                winnerVotes = currentVotes;
                isTie = false;
            } else if (currentVotes == winnerVotes) {
                isTie = true;
            }
        }

        if (isTie) {
            winnerName = "";
        }
    }

    /// @notice Returns all candidates and their current vote counts.
    function getCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    /// @notice Allows only the owner to withdraw collected candidate-registration fees.
    function withdrawFees() external onlyOwner {
        uint256 amount = address(this).balance;
        require(amount > 0, "There are no fees to withdraw");

        (bool success, ) = payable(owner).call{value: amount}("");
        require(success, "Fee withdrawal failed");

        emit FeesWithdrawn(owner, amount);
    }

    /// @notice Number of candidates currently registered.
    function candidateCount() external view returns (uint256) {
        return candidates.length;
    }
}
