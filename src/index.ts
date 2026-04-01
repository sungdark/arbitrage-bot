/**
 * Multi-Chain Arbitrage Bot
 * Targets Curve Finance pools on Mainnet and Gnosis
 * Arb flow: DAI -> bridge -> xDAI -> WXDAI -> buy UUSD at discount -> bridge UUSD to Mainnet -> sell for LUSD
 */

import * as dotenv from "dotenv";
dotenv.config();

// Re-export main bot
export { ArbitrageBot, main } from "./bot";
