/**
 * Multi-Chain Arbitrage Bot Configuration
 * 
 * Target pools:
 * - Mainnet: https://curve.fi/ethereum/pools/factory-stable-ng-164/swap
 * - Gnosis: https://curve.fi/xdai/pools/factory-stable-ng-29/swap
 * 
 * Arb flow:
 * 1. Mainnet: DAI -> bridge -> xDAI
 * 2. Gnosis: xDAI -> WXDAI -> buy UUSD at discount
 * 3. Bridge UUSD back to Mainnet
 * 4. Mainnet: sell UUSD for LUSD
 */

export const config = {
  // Chain RPC endpoints
  chains: {
    mainnet: {
      rpcUrl: process.env.MAINNET_RPC_URL || "https://eth.llamarpc.com",
      explorer: "https://etherscan.io",
      chainId: 1,
    },
    gnosis: {
      rpcUrl: process.env.GNOSIS_RPC_URL || "https://rpc.ankr.com/gnosis",
      explorer: "https://gnosisscan.io",
      chainId: 100,
    },
  },

  // Curve Finance pools
  pools: {
    mainnet: {
      address: "0xAAA...".slice(0, 42), // factory-stable-ng-164 pool address
      lpToken: "0xBBB...".slice(0, 42),
      tokens: ["DAI", "LUSD"], // expected tokens in pool
    },
    gnosis: {
      address: "0xCCC...".slice(0, 42), // factory-stable-ng-29 pool address
      lpToken: "0xDDD...".slice(0, 42),
      tokens: ["xDAI", "UUSD"],
    },
  },

  // Bridge contracts
  bridges: {
    mainnet: {
      // Canonical bridge on mainnet
      address: "0x4AA...".slice(0, 42),
    },
    gnosis: {
      // Gnosis Bridge
      address: "0x4AA...".slice(0, 42),
    },
  },

  // Trading
  tokens: {
    DAI: {
      mainnet: "0x6B175474E89094C44Da98b954EescdeCB5BE33",
      decimals: 18,
    },
    LUSD: {
      mainnet: "0x5f98805A4E8ca255F0A6f0DDC2D0f7C0F0a",
      decimals: 18,
    },
    UUSD: {
      gnosis: "0xUUSD_TOKEN_ADDRESS",
      mainnet: "0xUUSD_ON_MAINNET",
      decimals: 18,
    },
    xDAI: {
      gnosis: "0x0000000000000000000000000000000000000000", // Native token
      decimals: 18,
    },
    WXDAI: {
      gnosis: "0xe91D653D6e3eE058e8a8A3E4b1D5B6dF3c7d9E5", // Wrapped xDAI
      decimals: 18,
    },
  },

  // Arbitrage parameters
  arbitrage: {
    // Minimum profit threshold (in USD) to execute arbitrage
    minProfitUsd: parseFloat(process.env.MIN_PROFIT_USD || "10"),
    // Maximum slippage tolerance (in bps, 100 = 1%)
    maxSlippageBps: parseInt(process.env.MAX_SLIPPAGE_BPS || "50", 10),
    // Minimum price deviation to trigger analysis (in %, e.g., 1 = 1% discount)
    minPriceDeviationPercent: parseFloat(process.env.MIN_PRICE_DEVIATION || "1.0"),
    // Polling interval for price checks (ms)
    pollIntervalMs: parseInt(process.env.POLL_INTERVAL_MS || "15000", 10),
    // Maximum gas price (in gwei) on mainnet
    maxGasPriceGwei: parseFloat(process.env.MAX_GAS_PRICE_GWEI || "100"),
    // Maximum gas price (in gwei) on gnosis
    maxGnosisGasPriceGwei: parseFloat(process.env.MAX_GNOSIS_GAS_PRICE_GWEI || "5"),
    // Amount to arbitrage (in DAI) - can be overridden by env
    tradeAmountDai: parseFloat(process.env.TRADE_AMOUNT_DAI || "1000"),
  },

  // Wallet (for execution)
  wallet: {
    privateKey: process.env.WALLET_PRIVATE_KEY || "",
    // Gas settings
    gasSettings: {
      mainnet: {
        priorityFee: process.env.MAINNET_PRIORITY_FEE_GWEI || "2",
        limitMultiplier: 1.2, // 20% buffer for gas limit
      },
      gnosis: {
        priorityFee: process.env.GNOSIS_PRIORITY_FEE_GWEI || "0.1",
        limitMultiplier: 1.2,
      },
    },
  },
};

export type ChainName = keyof typeof config.chains;
