const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Configuration
const PORT = process.env.RELAYER_PORT || 3001;
const MONAD_RPC_URL = process.env.MONAD_RPC_URL;
const RELAYER_PRIVATE_KEY = process.env.RELAYER_PRIVATE_KEY;
const X402_PROCESSOR_ADDRESS = process.env.X402_PROCESSOR_ADDRESS;

// Initialize provider and wallet
const provider = new ethers.JsonRpcProvider(MONAD_RPC_URL);
const relayerWallet = new ethers.Wallet(RELAYER_PRIVATE_KEY, provider);

// SimpleX402Processor ABI (simplified - relayer-only)
const X402_ABI = [
    "function processPayment(address from, uint256 amount, bytes32 nonce, uint256 deadline, string calldata memo, bytes calldata signature, tuple(uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s) usdcAuth) external",
    "function verifyPaymentSignature(address from, uint256 amount, bytes32 nonce, uint256 deadline, string calldata memo, bytes calldata signature) external view returns (bool)",
    "event PaymentProcessed(address indexed from, uint256 amount, bytes32 indexed paymentHash)"
];

const x402Contract = new ethers.Contract(
    X402_PROCESSOR_ADDRESS,
    X402_ABI,
    relayerWallet
);

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        relayer: relayerWallet.address,
        processor: X402_PROCESSOR_ADDRESS
    });
});

/**
 * Verify payment signature
 */
app.post('/verify', async (req, res) => {
    try {
        const { from, amount, nonce, deadline, memo, signature } = req.body;

        // Validate inputs
        if (!from || !amount || !nonce || !deadline || !signature) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Verify signature on-chain
        const isValid = await x402Contract.verifyPaymentSignature(
            from,
            amount,
            nonce,
            deadline,
            memo || '',
            signature
        );

        res.json({ valid: isValid });
    } catch (error) {
        console.error('Verification error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * Process x402 payment (simplified - relayer-only)
 */
app.post('/process-payment', async (req, res) => {
    try {
        const {
            from,
            amount,
            nonce,
            deadline,
            memo,
            signature,
            usdcAuth
        } = req.body;

        // Validate inputs
        if (!from || !amount || !nonce || !deadline || !signature || !usdcAuth) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        console.log(`Processing payment: ${from} -> relayer, amount: ${amount}`);

        // Verify signature first
        const isValid = await x402Contract.verifyPaymentSignature(
            from,
            amount,
            nonce,
            deadline,
            memo || '',
            signature
        );

        if (!isValid) {
            return res.status(400).json({ error: 'Invalid signature or payment already processed' });
        }

        // Process the payment
        const tx = await x402Contract.processPayment(
            from,
            amount,
            nonce,
            deadline,
            memo || '',
            signature,
            usdcAuth
        );

        console.log('Transaction sent:', tx.hash);

        // Wait for confirmation
        const receipt = await tx.wait();

        console.log('Payment processed successfully:', receipt.hash);

        res.json({
            success: true,
            txHash: receipt.hash,
            blockNumber: receipt.blockNumber
        });
    } catch (error) {
        console.error('Payment processing error:', error);
        res.status(500).json({
            error: error.message,
            details: error.reason || 'Unknown error'
        });
    }
});

/**
 * Get relayer fee estimate (not used in simplified version, but kept for compatibility)
 */
app.get('/fee-estimate', async (req, res) => {
    try {
        // In simplified version, there's no separate fee - user just pays amount to relayer
        // Return a nominal value for UI compatibility
        res.json({
            gasPrice: '0',
            estimatedGas: '0',
            gasCostWei: '0',
            recommendedFeeUSDC: '0',
            recommendedFeeUSDCFormatted: '0'
        });
    } catch (error) {
        console.error('Fee estimation error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚀 Simple X402 Relayer Server Started');
    console.log('='.repeat(50));
    console.log(`Port: ${PORT}`);
    console.log(`Relayer Address: ${relayerWallet.address}`);
    console.log(`Processor Contract: ${X402_PROCESSOR_ADDRESS}`);
    console.log(`Network: Monad Testnet`);
    console.log('='.repeat(50));
});
