'use client';

import { useState, useEffect } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { ethers } from 'ethers';
import { createPaymentSignatures } from '@/utils/signatures';
import { USDC_ABI } from '@/config/contracts';

const USDC_ADDRESS = process.env.NEXT_PUBLIC_USDC_ADDRESS as `0x${string}`;
const RELAYER_URL = process.env.NEXT_PUBLIC_RELAYER_URL || 'http://localhost:3001';
// Relayer address from deployment - this is the address that will receive payment
const RELAYER_ADDRESS = '0x42B65b5E0faD472525f42B59537C3d603Da5DfbC';

// Fixed payment amount for x402 access (1 USDC)
const FIXED_PAYMENT_AMOUNT = '1.0';

export default function X402Payment() {
    const { address, isConnected } = useAccount();
    const { data: walletClient } = useWalletClient();

    const [memo, setMemo] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [balance, setBalance] = useState<string>('0');

    // Fetch USDC balance
    const fetchBalance = async () => {
        if (!address || !walletClient) return;

        try {
            const provider = new ethers.BrowserProvider(walletClient as any);
            const usdcContract = new ethers.Contract(USDC_ADDRESS, USDC_ABI, provider);
            const bal = await usdcContract.balanceOf(address);
            setBalance(ethers.formatUnits(bal, 6));
        } catch (error) {
            console.error('Error fetching balance:', error);
        }
    };

    // Load data when connected
    useEffect(() => {
        if (isConnected && address) {
            fetchBalance();
        }
    }, [isConnected, address]);

    const handlePayment = async () => {
        if (!address || !walletClient) {
            setStatus('Please connect your wallet');
            return;
        }

        setLoading(true);
        setStatus('Preparing payment...');

        try {
            // Use fixed payment amount (1 USDC)
            const amountWei = ethers.parseUnits(FIXED_PAYMENT_AMOUNT, 6);

            // Create ethers signer from wallet client
            const provider = new ethers.BrowserProvider(walletClient as any);
            const signer = await provider.getSigner();

            setStatus('Signing payment authorization...');

            // Create signatures (simplified - just payment to relayer)
            const signatures = await createPaymentSignatures(
                signer,
                USDC_ADDRESS,
                RELAYER_ADDRESS,
                address,
                amountWei,
                memo
            );

            setStatus('Submitting to relayer...');

            // Submit to relayer
            const response = await fetch(`${RELAYER_URL}/process-payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    from: address,
                    amount: amountWei.toString(),
                    nonce: signatures.paymentNonce,
                    deadline: signatures.deadline,
                    memo,
                    signature: signatures.x402Signature,
                    usdcAuth: signatures.usdcAuth,
                }),
            });

            const result = await response.json();

            if (result.success) {
                setStatus(`✅ Payment successful! TX: ${result.txHash}`);
                // Reset form
                setMemo('');
                // Refresh balance
                setTimeout(fetchBalance, 2000);
            } else {
                setStatus(`❌ Payment failed: ${result.error}`);
            }
        } catch (error: any) {
            console.error('Payment error:', error);
            setStatus(`❌ Error: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
            <div className="container mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex justify-between items-center mb-12">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">x402 Payment</h1>
                        <p className="text-blue-200">Gasless USDC payments on Monad</p>
                    </div>
                    <ConnectButton />
                </div>

                {/* Main Content */}
                {isConnected ? (
                    <div className="max-w-2xl mx-auto">
                        {/* Balance Card */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                            <div className="flex justify-between items-center">
                                <div>
                                    <p className="text-blue-200 text-sm mb-1">USDC Balance</p>
                                    <p className="text-3xl font-bold text-white">{balance} USDC</p>
                                </div>
                                <button
                                    onClick={fetchBalance}
                                    className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 rounded-lg transition"
                                >
                                    Refresh
                                </button>
                            </div>
                        </div>

                        {/* Payment Form */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
                            <h2 className="text-2xl font-bold text-white mb-6">Pay Relayer</h2>

                            <div className="space-y-4">
                                {/* Relayer Address Display */}
                                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                                    <p className="text-blue-200 text-sm mb-1">Paying to Relayer:</p>
                                    <p className="text-white font-mono text-sm break-all">{RELAYER_ADDRESS}</p>
                                </div>

                                {/* Fixed Payment Amount Display */}
                                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                                    <p className="text-green-200 text-sm mb-1">Fixed Payment Amount:</p>
                                    <p className="text-3xl font-bold text-white">{FIXED_PAYMENT_AMOUNT} USDC</p>
                                    <p className="text-green-200 text-xs mt-1">One-time access fee</p>
                                </div>

                                {/* Memo */}
                                <div>
                                    <label className="block text-blue-200 text-sm mb-2">
                                        Memo (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={memo}
                                        onChange={(e) => setMemo(e.target.value)}
                                        placeholder="Payment for..."
                                        className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-400"
                                    />
                                </div>

                                {/* Submit Button */}
                                <button
                                    onClick={handlePayment}
                                    disabled={loading}
                                    className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-bold rounded-lg transition transform hover:scale-[1.02] disabled:scale-100 disabled:cursor-not-allowed"
                                >
                                    {loading ? 'Processing...' : `Pay ${FIXED_PAYMENT_AMOUNT} USDC for Access`}
                                </button>

                                {/* Status */}
                                {status && (
                                    <div className="mt-4 p-4 bg-white/5 border border-white/20 rounded-lg">
                                        <p className="text-white text-sm break-all">{status}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Info Section */}
                        <div className="mt-6 bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                            <h3 className="text-lg font-bold text-white mb-3">How it works</h3>
                            <ul className="space-y-2 text-blue-200 text-sm">
                                <li>✨ <strong>Gasless:</strong> No ETH needed for gas fees</li>
                                <li>🔐 <strong>Secure:</strong> Uses EIP-712 signatures</li>
                                <li>⚡ <strong>Fast:</strong> Relayer processes instantly</li>
                                <li>💰 <strong>Simple:</strong> Pay relayer directly with USDC</li>
                            </ul>
                        </div>
                    </div>
                ) : (
                    <div className="max-w-2xl mx-auto text-center">
                        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-12 border border-white/20">
                            <h2 className="text-3xl font-bold text-white mb-4">
                                Connect Your Wallet
                            </h2>
                            <p className="text-blue-200 mb-8">
                                Connect your wallet to start making gasless USDC payments on Monad
                            </p>
                            <div className="flex justify-center">
                                <ConnectButton />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
