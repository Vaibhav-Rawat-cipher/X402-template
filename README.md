# x402 Payment Template

A gasless payment system on Monad testnet using EIP-712 signatures and EIP-3009 USDC transfers.

## What is x402?

x402 is a **gasless payment protocol** where users pay a fixed amount in USDC to access services without needing native tokens (MON) for gas fees.

### How It Works

```
User signs payment → Relayer submits transaction → User's USDC transferred
   (no gas)              (relayer pays gas)           (payment complete)
```

**Key Components:**
1. **Smart Contract** (`SimpleX402Processor.sol`) - Verifies signatures and executes USDC transfers
2. **Relayer Backend** (`backend/relayer.js`) - Receives signatures and submits transactions
3. **Frontend** (Next.js) - User interface for wallet connection and payments

### The Flow

1. User connects wallet (no MON needed, only USDC)
2. User signs two messages (both free, no gas):
   - **X402 Payment signature** - Authorizes the payment intent
   - **USDC Transfer signature** (EIP-3009) - Authorizes USDC transfer
3. Frontend sends signatures to relayer
4. Relayer submits transaction to blockchain (pays gas in MON)
5. Smart contract verifies signatures and executes USDC transfer
6. User's USDC goes to relayer (who covered the gas)

## Installation

### Prerequisites

- Node.js v18+
- A wallet with USDC on Monad testnet
- A relayer wallet with MON for gas fees

### Setup

**1. Install dependencies:**
```bash
npm install
```

**2. Configure environment:**

Copy `.env.example` to `.env` and fill in:

```bash
# Blockchain Configuration
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
PRIVATE_KEY=0x...  # Your deployer wallet private key
RELAYER_PRIVATE_KEY=0x...  # Relayer wallet private key (needs MON for gas)

# Contract Addresses (fill after deployment)
USDC_ADDRESS=0x534b2f3A21130d7a60830c2Df862319e593943A3
X402_PROCESSOR_ADDRESS=  # Fill after deployment

# Frontend Configuration
NEXT_PUBLIC_MONAD_RPC_URL=https://testnet-rpc.monad.xyz
NEXT_PUBLIC_CHAIN_ID=10143
NEXT_PUBLIC_USDC_ADDRESS=0x534b2f3A21130d7a60830c2Df862319e593943A3
NEXT_PUBLIC_X402_PROCESSOR_ADDRESS=  # Fill after deployment
NEXT_PUBLIC_RELAYER_URL=http://localhost:3001
```

**3. Deploy smart contract:**
```bash
npm run compile
npm run deploy
```

Copy the deployed contract address to `.env`:
```bash
X402_PROCESSOR_ADDRESS=0x...
NEXT_PUBLIC_X402_PROCESSOR_ADDRESS=0x...
```

**4. Start the relayer:**
```bash
npm run relayer
```

**5. Start the frontend (in a new terminal):**
```bash
npm run dev
```

**6. Open http://localhost:3000**

## Usage

1. **Connect Wallet** - Make sure you're on Monad Testnet (Chain ID: 10143)
2. **Check Balance** - Ensure you have USDC
3. **Make Payment** - Click "Pay 1.0 USDC for Access"
4. **Sign Messages** - Approve both signatures (no gas needed)
5. **Wait** - Relayer processes the payment
6. **Done!** - Payment complete, no gas paid by you

## Project Structure

```
x402Template/
├── contracts/
│   ├── SimpleX402Processor.sol    # Main payment processor contract
│   └── interfaces/
│       └── IUSDC.sol               # USDC interface with EIP-3009
├── backend/
│   └── relayer.js                  # Relayer server (processes payments)
├── src/
│   ├── app/                        # Next.js pages
│   ├── components/
│   │   ├── Providers.tsx           # Web3 providers setup
│   │   └── X402Payment.tsx         # Payment UI component
│   ├── config/
│   │   ├── wagmi.ts                # Wagmi configuration
│   │   └── contracts.ts            # Contract ABIs
│   └── utils/
│       └── signatures.ts           # EIP-712 signature utilities
├── scripts/
│   └── deploy-simple.js            # Deployment script
└── hardhat.config.js               # Hardhat configuration
```

## Technical Details

### Smart Contract

- **SimpleX402Processor** - Verifies EIP-712 signatures and executes EIP-3009 USDC transfers
- **Fixed Payment** - 1 USDC per payment (configurable in frontend)
- **Nonce Tracking** - Prevents replay attacks
- **Deadline** - Signatures expire after 1 hour

### Signatures

**X402 Payment (EIP-712):**
```typescript
{
  from: address,      // Payer
  amount: uint256,    // Payment amount
  nonce: bytes32,     // Unique nonce
  deadline: uint256,  // Expiration timestamp
  memo: string        // Optional memo
}
```

**USDC Transfer (EIP-3009):**
```typescript
{
  from: address,       // Payer
  to: address,         // Relayer
  value: uint256,      // Amount
  validAfter: uint256, // Valid from
  validBefore: uint256,// Valid until
  nonce: bytes32       // Unique nonce
}
```

### Security

- ✅ **EIP-712 Domain Separation** - Prevents cross-chain replay
- ✅ **Nonce Tracking** - Prevents double-spending
- ✅ **Deadline Expiration** - Signatures expire
- ✅ **On-chain Verification** - Relayer can't forge signatures

## Configuration

### Fixed Payment Amount

Edit `src/components/X402Payment.tsx`:
```typescript
const FIXED_PAYMENT_AMOUNT = '1.0'; // Change to your desired amount
```

### Relayer Fee Model

The relayer receives the full payment amount and uses a small portion to cover gas fees. The rest is profit for providing the gasless service.

## Troubleshooting

**"Wrong network" error:**
- Make sure you're on Monad Testnet (Chain ID: 10143)
- Add network manually in MetaMask if needed

**"Invalid signature" error:**
- Hard refresh browser (Ctrl + Shift + R)
- Check USDC contract supports EIP-3009

**Relayer not starting:**
- Check if port 3001 is already in use
- Verify `RELAYER_PRIVATE_KEY` is valid and has MON for gas

**Payment fails:**
- Ensure relayer wallet has MON for gas fees
- Check user has sufficient USDC balance
- Verify contract address in `.env` is correct

## License

MIT
