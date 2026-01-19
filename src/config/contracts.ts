export const USDC_ABI = [
    // EIP-3009 transferWithAuthorization
    {
        "inputs": [
            { "internalType": "address", "name": "from", "type": "address" },
            { "internalType": "address", "name": "to", "type": "address" },
            { "internalType": "uint256", "name": "value", "type": "uint256" },
            { "internalType": "uint256", "name": "validAfter", "type": "uint256" },
            { "internalType": "uint256", "name": "validBefore", "type": "uint256" },
            { "internalType": "bytes32", "name": "nonce", "type": "bytes32" },
            { "internalType": "uint8", "name": "v", "type": "uint8" },
            { "internalType": "bytes32", "name": "r", "type": "bytes32" },
            { "internalType": "bytes32", "name": "s", "type": "bytes32" }
        ],
        "name": "transferWithAuthorization",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "DOMAIN_SEPARATOR",
        "outputs": [{ "internalType": "bytes32", "name": "", "type": "bytes32" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "authorizer", "type": "address" },
            { "internalType": "bytes32", "name": "nonce", "type": "bytes32" }
        ],
        "name": "authorizationState",
        "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
        "stateMutability": "view",
        "type": "function"
    },
    // Standard ERC20
    {
        "inputs": [{ "internalType": "address", "name": "account", "type": "address" }],
        "name": "balanceOf",
        "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "decimals",
        "outputs": [{ "internalType": "uint8", "name": "", "type": "uint8" }],
        "stateMutability": "view",
        "type": "function"
    }
] as const;

export const X402_PROCESSOR_ABI = [
    {
        "inputs": [
            { "internalType": "address", "name": "from", "type": "address" },
            { "internalType": "address", "name": "to", "type": "address" },
            { "internalType": "uint256", "name": "amount", "type": "uint256" },
            { "internalType": "uint256", "name": "fee", "type": "uint256" },
            { "internalType": "bytes32", "name": "nonce", "type": "bytes32" },
            { "internalType": "uint256", "name": "deadline", "type": "uint256" },
            { "internalType": "string", "name": "memo", "type": "string" },
            { "internalType": "bytes", "name": "signature", "type": "bytes" },
            {
                "components": [
                    { "internalType": "uint256", "name": "validAfter", "type": "uint256" },
                    { "internalType": "uint256", "name": "validBefore", "type": "uint256" },
                    { "internalType": "bytes32", "name": "feeNonce", "type": "bytes32" },
                    { "internalType": "bytes32", "name": "paymentNonce", "type": "bytes32" },
                    { "internalType": "uint8", "name": "feeV", "type": "uint8" },
                    { "internalType": "bytes32", "name": "feeR", "type": "bytes32" },
                    { "internalType": "bytes32", "name": "feeS", "type": "bytes32" },
                    { "internalType": "uint8", "name": "paymentV", "type": "uint8" },
                    { "internalType": "bytes32", "name": "paymentR", "type": "bytes32" },
                    { "internalType": "bytes32", "name": "paymentS", "type": "bytes32" }
                ],
                "internalType": "struct USDCAuthorization",
                "name": "usdcAuth",
                "type": "tuple"
            }
        ],
        "name": "processPayment",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "address", "name": "from", "type": "address" },
            { "indexed": true, "internalType": "address", "name": "to", "type": "address" },
            { "indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256" },
            { "indexed": false, "internalType": "uint256", "name": "fee", "type": "uint256" },
            { "indexed": true, "internalType": "bytes32", "name": "paymentHash", "type": "bytes32" }
        ],
        "name": "PaymentProcessed",
        "type": "event"
    }
] as const;
