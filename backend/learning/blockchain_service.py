"""Helpers for creating deterministic certificate hashes for CourseCertificate.sol."""
import json

from Crypto.Hash import keccak


def build_certificate_payload(certificate):
    """Return the stable, non-PII payload whose Keccak-256 hash is stored on-chain."""
    return {
        "certificateId": str(certificate.id),
        "courseId": certificate.lesson_id,
        "courseTitle": certificate.lesson.title,
        "cefrLevel": certificate.lesson.level,
        "completedAt": certificate.completed_at.isoformat(),
        "learnerReference": str(certificate.learner_reference),
    }


def certificate_hash(payload):
    """Calculate Ethereum Keccak-256 (not NIST SHA3-256) over canonical JSON."""
    canonical = json.dumps(
        payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    ).encode("utf-8")
    digest = keccak.new(digest_bits=256)
    digest.update(canonical)
    return "0x" + digest.hexdigest()


def verify_certificate_issuance_receipt(rpc_url, transaction_hash, contract_address, expected_certificate_hash):
    """Verify the successful Sepolia receipt emitted the CourseCertificateIssued event."""
    import json as _json
    from urllib.request import Request, urlopen
    from urllib.error import URLError, HTTPError

    event_signature = "CertificateIssued(bytes32,address,uint256)"
    event_hasher = keccak.new(digest_bits=256)
    event_hasher.update(event_signature.encode("ascii"))
    expected_topic = "0x" + event_hasher.hexdigest()
    payload = {
        "jsonrpc": "2.0", "id": 1, "method": "eth_getTransactionReceipt",
        "params": [transaction_hash],
    }
    request = Request(
        rpc_url, data=_json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}, method="POST"
    )
    try:
        with urlopen(request, timeout=12) as response:
            body = _json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, ValueError) as exc:
        return False, f"Could not verify the Sepolia transaction receipt: {exc}"

    receipt = body.get("result")
    if not receipt:
        return False, "The transaction receipt is not available yet. Wait for confirmation and try again."
    if receipt.get("status") != "0x1":
        return False, "The blockchain transaction did not succeed."
    if str(receipt.get("to", "")).lower() != contract_address.lower():
        return False, "The transaction was not sent to the configured certificate contract."

    target_hash = expected_certificate_hash.lower()
    target_contract = contract_address.lower()
    for log in receipt.get("logs", []):
        topics = log.get("topics", [])
        if (
            str(log.get("address", "")).lower() == target_contract
            and len(topics) >= 2
            and str(topics[0]).lower() == expected_topic.lower()
            and str(topics[1]).lower() == target_hash
        ):
            return True, "CertificateIssued event verified."
    return False, "The confirmed transaction does not contain a CertificateIssued event for this certificate hash."
