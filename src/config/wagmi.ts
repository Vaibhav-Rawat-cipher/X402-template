import { http, createConfig } from 'wagmi'
import { monadTestnet } from 'wagmi/chains'
import { injected, walletConnect } from 'wagmi/connectors'

// Define Monad Testnet
export const monad = {
    id: 10143,
    name: 'Monad Testnet',
    network: 'monad-testnet',
    nativeCurrency: {
        decimals: 18,
        name: 'Monad',
        symbol: 'MON',
    },
    rpcUrls: {
        default: {
            http: [process.env.NEXT_PUBLIC_MONAD_RPC_URL || 'https://testnet.monad.xyz'],
        },
        public: {
            http: [process.env.NEXT_PUBLIC_MONAD_RPC_URL || 'https://testnet.monad.xyz'],
        },
    },
    blockExplorers: {
        default: { name: 'MonadScan', url: 'https://testnet.monad.xyz' },
    },
    testnet: true,
}

export const config = createConfig({
    chains: [monad],
    connectors: [
        injected(),
        walletConnect({
            projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '',
        }),
    ],
    transports: {
        [monad.id]: http(),
    },
})
