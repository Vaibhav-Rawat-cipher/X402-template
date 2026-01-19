import { ethers } from 'ethers';

// EIP-712 Domain for Simple X402 Payment (relayer-only)
export const X402_DOMAIN = {
    name: 'SimpleX402Processor',
    version: '1',
    chainId: 10143, // Monad testnet
    verifyingContract: process.env.NEXT_PUBLIC_X402_PROCESSOR_ADDRESS as `0x${string}`,
};

// EIP-712 Types for Simple X402 Payment (no recipient, just amount to relayer)
export const X402_TYPES = {
    X402Payment: [
        { name: 'from', type: 'address' },
        { name: 'amount', type: 'uint256' },
        { name: 'nonce', type: 'bytes32' },
        { name: 'deadline', type: 'uint256' },
        { name: 'memo', type: 'string' },
    ],
};

// EIP-3009 Types for USDC
export const USDC_TYPES = {
    TransferWithAuthorization: [
        { name: 'from', type: 'address' },
        { name: 'to', type: 'address' },
        { name: 'value', type: 'uint256' },
        { name: 'validAfter', type: 'uint256' },
        { name: 'validBefore', type: 'uint256' },
        { name: 'nonce', type: 'bytes32' },
    ],
};

/**
 * Generate a random nonce for signatures
 */
export function generateNonce(): string {
    return ethers.hexlify(ethers.randomBytes(32));
}

/**
 * Sign Simple X402 payment with EIP-712 (relayer-only)
 */
export async function signX402Payment(
    signer: ethers.Signer,
    from: string,
    amount: bigint,
    nonce: string,
    deadline: number,
    memo: string
): Promise<string> {
    const domain = {
        ...X402_DOMAIN,
        chainId: await signer.provider?.getNetwork().then(n => Number(n.chainId)) || 10143,
    };

    const message = {
        from,
        amount: amount.toString(),
        nonce,
        deadline,
        memo,
    };

    const signature = await signer.signTypedData(domain, X402_TYPES, message);
    return signature;
}

/**
 * Sign USDC transferWithAuthorization with EIP-712
 */
export async function signUSDCTransferAuthorization(
    signer: ethers.Signer,
    usdcAddress: string,
    from: string,
    to: string,
    value: bigint,
    validAfter: number,
    validBefore: number,
    nonce: string
): Promise<{ v: number; r: string; s: string }> {
    const domain = {
        name: 'USDC',  // Monad testnet USDC uses "USDC" not "USD Coin"
        version: '2',  // Verified via domain separator match
        chainId: await signer.provider?.getNetwork().then(n => Number(n.chainId)) || 10143,
        verifyingContract: usdcAddress,
    };

    const message = {
        from,
        to,
        value: value.toString(),
        validAfter,
        validBefore,
        nonce,
    };

    const signature = await signer.signTypedData(domain, USDC_TYPES, message);
    const sig = ethers.Signature.from(signature);

    return {
        v: sig.v,
        r: sig.r,
        s: sig.s,
    };
}

/**
 * Create payment signatures for Simple X402 (relayer-only)
 */
export async function createPaymentSignatures(
    signer: ethers.Signer,
    usdcAddress: string,
    relayerAddress: string,
    from: string,
    amount: bigint,
    memo: string = ''
) {
    // Generate nonces
    const paymentNonce = generateNonce();
    const usdcNonce = generateNonce();

    // Set deadline (1 hour from now)
    const deadline = Math.floor(Date.now() / 1000) + 3600;

    // USDC auth validity window
    const validAfter = Math.floor(Date.now() / 1000);
    const validBefore = deadline;

    // Sign X402 payment (simplified - no recipient, just amount to relayer)
    const x402Signature = await signX402Payment(
        signer,
        from,
        amount,
        paymentNonce,
        deadline,
        memo
    );

    // Sign USDC transfer to relayer
    const usdcAuth = await signUSDCTransferAuthorization(
        signer,
        usdcAddress,
        from,
        relayerAddress,
        amount,
        validAfter,
        validBefore,
        usdcNonce
    );

    return {
        x402Signature,
        paymentNonce,
        deadline,
        usdcAuth: {
            validAfter,
            validBefore,
            nonce: usdcNonce,
            v: usdcAuth.v,
            r: usdcAuth.r,
            s: usdcAuth.s,
        },
    };
}
