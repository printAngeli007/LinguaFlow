// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CourseCertificate
/// @notice Stores an on-chain proof that a LinguaFlow course certificate was issued.
/// @dev Personal data and the full certificate stay off-chain. Only its hash is stored here.
contract CourseCertificate {
    address public owner;

    struct CertificateRecord {
        uint64 issuedAt;
        uint64 revokedAt;
        bool exists;
    }

    mapping(bytes32 => CertificateRecord) private certificates;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event CertificateIssued(bytes32 indexed certificateHash, address indexed issuer, uint256 issuedAt);
    event CertificateRevoked(bytes32 indexed certificateHash, address indexed issuer, uint256 revokedAt);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can perform this action");
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /// @notice Issues a certificate by registering its content hash.
    /// @param certificateHash Keccak-256 hash of the canonical off-chain certificate data.
    function issueCertificate(bytes32 certificateHash) external onlyOwner {
        require(certificateHash != bytes32(0), "Certificate hash cannot be zero");
        require(!certificates[certificateHash].exists, "Certificate already issued");

        certificates[certificateHash] = CertificateRecord({
            issuedAt: uint64(block.timestamp),
            revokedAt: 0,
            exists: true
        });

        emit CertificateIssued(certificateHash, msg.sender, block.timestamp);
    }

    /// @notice Revokes a previously issued certificate.
    function revokeCertificate(bytes32 certificateHash) external onlyOwner {
        CertificateRecord storage record = certificates[certificateHash];
        require(record.exists, "Certificate does not exist");
        require(record.revokedAt == 0, "Certificate already revoked");

        record.revokedAt = uint64(block.timestamp);
        emit CertificateRevoked(certificateHash, msg.sender, block.timestamp);
    }

    /// @notice Checks whether a certificate hash has been issued and is still valid.
    /// @return valid True only if the certificate exists and has not been revoked.
    /// @return issuedAt Unix timestamp when it was issued (zero if unknown).
    /// @return revokedAt Unix timestamp when it was revoked (zero if not revoked/unknown).
    function verifyCertificate(bytes32 certificateHash)
        external
        view
        returns (bool valid, uint256 issuedAt, uint256 revokedAt)
    {
        CertificateRecord memory record = certificates[certificateHash];
        return (record.exists && record.revokedAt == 0, record.issuedAt, record.revokedAt);
    }

    /// @notice Transfers issuing authority to a new owner address.
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "New owner cannot be zero address");
        address previousOwner = owner;
        owner = newOwner;
        emit OwnershipTransferred(previousOwner, newOwner);
    }
}
