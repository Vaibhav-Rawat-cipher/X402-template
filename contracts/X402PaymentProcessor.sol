// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IUSDC.sol";

/**
 * @title X402PaymentProcessor
 * @notice Processes x402 payments using EIP-712 signatures and EIP-3009 USDC transfers
 * @dev This contract acts as a relayer-compatible payment processor for gasless transactions
 */
contract X402PaymentProcessor {
    IUSDC public immutable usdc;
    address public relayer;

    // EIP-712 Domain
    bytes32 public constant DOMAIN_TYPEHASH =
        keccak256(
            "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
        );

    // X402 Payment typehash
    bytes32 public constant X402_PAYMENT_TYPEHASH =
        keccak256(
            "X402Payment(address from,address to,uint256 amount,uint256 fee,bytes32 nonce,uint256 deadline,string memo)"
        );

    bytes32 public immutable DOMAIN_SEPARATOR;

    // Track processed payments to prevent replay
    mapping(bytes32 => bool) public processedPayments;

    // Events
    event PaymentProcessed(
        address indexed from,
        address indexed to,
        uint256 amount,
        uint256 fee,
        bytes32 indexed paymentHash
    );

    event RelayerUpdated(
        address indexed oldRelayer,
        address indexed newRelayer
    );

    constructor(address _usdc, address _relayer) {
        require(_usdc != address(0), "Invalid USDC address");
        require(_relayer != address(0), "Invalid relayer address");

        usdc = IUSDC(_usdc);
        relayer = _relayer;

        // Construct EIP-712 domain separator
        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256(bytes("X402PaymentProcessor")),
                keccak256(bytes("1")),
                block.chainid,
                address(this)
            )
        );
    }

    /**
     * @notice Process an x402 payment with EIP-712 signature
     * @param from Payer address
     * @param to Recipient address
     * @param amount Payment amount in USDC
     * @param fee Relayer fee in USDC
     * @param nonce Unique nonce for this payment
     * @param deadline Timestamp when signature expires
     * @param memo Payment memo/description
     * @param signature EIP-712 signature from payer
     * @param usdcAuth EIP-3009 authorization parameters for USDC transfer
     */
    function processPayment(
        address from,
        address to,
        uint256 amount,
        uint256 fee,
        bytes32 nonce,
        uint256 deadline,
        string calldata memo,
        bytes calldata signature,
        USDCAuthorization calldata usdcAuth
    ) external {
        require(msg.sender == relayer, "Only relayer can process");
        require(block.timestamp <= deadline, "Signature expired");

        // Compute payment hash
        bytes32 paymentHash = keccak256(
            abi.encode(
                X402_PAYMENT_TYPEHASH,
                from,
                to,
                amount,
                fee,
                nonce,
                deadline,
                keccak256(bytes(memo))
            )
        );

        require(!processedPayments[paymentHash], "Payment already processed");

        // Verify EIP-712 signature
        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, paymentHash)
        );

        address signer = recoverSigner(digest, signature);
        require(signer == from, "Invalid signature");

        // Mark as processed
        processedPayments[paymentHash] = true;

        // Execute USDC transfers using EIP-3009
        // 1. Transfer fee to relayer
        if (fee > 0) {
            usdc.transferWithAuthorization(
                from,
                relayer,
                fee,
                usdcAuth.validAfter,
                usdcAuth.validBefore,
                usdcAuth.feeNonce,
                usdcAuth.feeV,
                usdcAuth.feeR,
                usdcAuth.feeS
            );
        }

        // 2. Transfer payment to recipient
        usdc.transferWithAuthorization(
            from,
            to,
            amount,
            usdcAuth.validAfter,
            usdcAuth.validBefore,
            usdcAuth.paymentNonce,
            usdcAuth.paymentV,
            usdcAuth.paymentR,
            usdcAuth.paymentS
        );

        emit PaymentProcessed(from, to, amount, fee, paymentHash);
    }

    /**
     * @notice Recover signer from signature
     */
    function recoverSigner(
        bytes32 digest,
        bytes memory signature
    ) internal pure returns (address) {
        require(signature.length == 65, "Invalid signature length");

        bytes32 r;
        bytes32 s;
        uint8 v;

        assembly {
            r := mload(add(signature, 32))
            s := mload(add(signature, 64))
            v := byte(0, mload(add(signature, 96)))
        }

        return ecrecover(digest, v, r, s);
    }

    /**
     * @notice Update relayer address (only current relayer)
     */
    function updateRelayer(address newRelayer) external {
        require(msg.sender == relayer, "Only relayer");
        require(newRelayer != address(0), "Invalid address");

        address oldRelayer = relayer;
        relayer = newRelayer;

        emit RelayerUpdated(oldRelayer, newRelayer);
    }

    /**
     * @notice Verify a payment signature without executing
     */
    function verifyPaymentSignature(
        address from,
        address to,
        uint256 amount,
        uint256 fee,
        bytes32 nonce,
        uint256 deadline,
        string calldata memo,
        bytes calldata signature
    ) external view returns (bool) {
        bytes32 paymentHash = keccak256(
            abi.encode(
                X402_PAYMENT_TYPEHASH,
                from,
                to,
                amount,
                fee,
                nonce,
                deadline,
                keccak256(bytes(memo))
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, paymentHash)
        );

        address signer = recoverSigner(digest, signature);
        return signer == from && !processedPayments[paymentHash];
    }
}

/**
 * @notice Struct for EIP-3009 USDC authorization parameters
 */
struct USDCAuthorization {
    uint256 validAfter;
    uint256 validBefore;
    bytes32 feeNonce; // Nonce for fee transfer
    bytes32 paymentNonce; // Nonce for payment transfer
    uint8 feeV;
    bytes32 feeR;
    bytes32 feeS;
    uint8 paymentV;
    bytes32 paymentR;
    bytes32 paymentS;
}
