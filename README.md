# Multi-Chain Arbitrage Bot

> Detects and executes cross-chain arbitrage opportunities for UUSD on Curve Finance pools (Gnosis ↔ Mainnet)

## Overview

This bot monitors UUSD price discrepancies between Gnosis Chain and Ethereum Mainnet Curve Finance pools, and calculates/executes arbitrage when profitable.

### Arbitrage Flow

When UUSD trades at a discount on Gnosis:

```
Mainnet DAI
    ↓ Bridge to Gnosis (~5 min)
Gnosis xDAI/WXDAI
    ↓ Swap via Curve (~0.04% fee)
Gnosis UUSD (at discount, e.g., $0.97)
    ↓ Bridge to Mainnet (~10 min via Across Protocol)
Mainnet UUSD
    ↓ Swap via Curve (~0.04% fee)
Mainnet LUSD
    ↓ Profit: ~3% - gas costs
```

## Setup

```bash
# Install dependencies
yarn install

# Configure environment
cp .env.example .env
# Edit .env with your RPC URLs and private key
```

### Required Environment Variables

```env
# RPC endpoints (get from Infura, Alchemy, or public endpoints)
MAINNET_RPC_URL=https://eth.llamarpc.com
GNOSIS_RPC_URL=https://rpc.ankr.com/gnosis

# Wallet (ONLY for live execution - NEVER share!)
WALLET_PRIVATE_KEY=0x...

# Trading parameters
TRADE_AMOUNT_DAI=1000
MIN_PROFIT_USD=10
MIN_PRICE_DEVIATION=1.0
```

## Usage

```bash
# Check current prices and quote (no execution)
yarn bot:quote

# Single arbitrage check
yarn bot:once

# Dry run arbitrage monitoring (recommended first)
yarn bot

# Live execution (when profitable - requires wallet)
yarn bot:live
```

## Architecture

```
src/
├── bot.ts      # Main entry point, CLI args, daemon loop
├── config.ts   # All configuration (chains, pools, tokens, params)
├── curve.ts    # Curve Finance pool interactions (prices, swaps)
├── bridge.ts   # Cross-chain bridge interactions (Gnosis Bridge, Across)
├── arb.ts      # Arbitrage calculation and execution logic
└── index.ts    # Module exports
```

## Target Pools

| Chain    | Pool Address | Tokens | Fee |
|----------|-------------|--------|-----|
| Mainnet  | `factory-stable-ng-164` | DAI, LUSD | 0.04% |
| Gnosis   | `factory-stable-ng-29` | xDAI, UUSD | 0.04% |

## Development

```bash
# Type check
yarn build

# Lint
yarn format

# Test
yarn test
```

## Disclaimer

⚠️ **This bot involves real financial transactions.** Always run in dry-run mode first and understand the risks:

- Impermanent loss / temporary losses
- Bridge failure risk (funds stuck in bridge)
- MEV/sandwich attack risk
- Smart contract risk
- Oracle/price feed risk
- Slippage exceeding expectations

**Use at your own risk.** The authors take no responsibility for losses.
