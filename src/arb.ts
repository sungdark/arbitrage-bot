/**
 * Arbitrage Execution Logic
 * 
 * Complete flow:
 * 1. Monitor UUSD price on Gnosis vs Mainnet
 * 2. If UUSD trades at discount on Gnosis (e.g., $0.97):
 *    a. On Mainnet: Bridge DAI to Gnosis
 *    b. On Gnosis: Swap DAI -> WXDAI -> UUSD (at discount)
 *    c. Bridge UUSD back to Mainnet
 *    d. On Mainnet: Swap UUSD -> LUSD (at premium or near-parity)
 *    e. Net profit = (1 - priceGnosis) * amount - gasCosts
 * 3. If UUSD trades at premium on Mainnet (e.g., $1.03):
 *    a. Reverse the flow
 */

import { config, ChainName } from "./config";
import * as curve from "./curve";
import * as bridge from "./bridge";

export interface ArbStep {
  step: number;
  action: string;
  chain: ChainName;
  tokenIn: string;
  tokenOut: string;
  amountIn: bigint;
  amountOut: bigint;
  estimatedUsdValue: number;
  txGasCostUsd: number;
}

export interface ArbitragePlan {
  profitable: boolean;
  direction: "forward" | "reverse" | null;
  steps: ArbStep[];
  totalProfitUsd: number;
  totalGasCostUsd: number;
  netProfitUsd: number;
  breakdown: {
    priceGnosis: number;
    priceMainnet: number;
    discountPercent: number;
    tradeAmountDai: number;
  };
}

/**
 * Calculate complete arbitrage plan
 */
export async function calculateArbitragePlan(): Promise<ArbitragePlan> {
  const arbParams = config.arbitrage;
  const tradeAmount = BigInt(arbParams.tradeAmountDai * 1e18); // Convert to wei

  // Get prices on both chains
  const [priceGnosis, priceMainnet] = await Promise.all([
    curve.getUusdPrice("gnosis"),
    curve.getUusdPrice("mainnet"),
  ]);

  const discountPercent = Math.max(0, (1 - priceGnosis) * 100);
  const premiumPercent = Math.max(0, (priceMainnet - 1) * 100);

  const steps: ArbStep[] = [];
  let direction: "forward" | "reverse" | null = null;
  let totalGasCostUsd = 0;

  // Forward arb: Buy cheap UUSD on Gnosis, sell on Mainnet
  if (discountPercent >= arbParams.minPriceDeviationPercent) {
    direction = "forward";
    console.log(`[Arb] Forward arbitrage detected: UUSD at ${(1 - priceGnosis) * 100}% discount on Gnosis`);

    // Step 1: Bridge DAI from Mainnet to Gnosis
    const bridgeQuote1 = await bridge.getBridgeQuote(
      "mainnet", "gnosis",
      config.tokens.DAI.mainnet,
      tradeAmount
    );
    totalGasCostUsd += bridgeQuote1.estimatedGasCostUsd + bridgeQuote1.bridgeFeeUsd;
    
    steps.push({
      step: 1,
      action: "Bridge DAI from Mainnet to Gnosis",
      chain: "mainnet",
      tokenIn: config.tokens.DAI.mainnet,
      tokenOut: config.tokens.DAI.mainnet,
      amountIn: tradeAmount,
      amountOut: bridgeQuote1.estimatedAmountOut,
      estimatedUsdValue: Number(bridgeQuote1.estimatedAmountOut) / 1e18,
      txGasCostUsd: bridgeQuote1.estimatedGasCostUsd,
    });

    // Step 2: Swap DAI -> WXDAI on Gnosis (via Curve or 1inch)
    const gnosisPool = await curve.getPoolState("gnosis", config.pools.gnosis.address);
    const wxdaiAmount = bridgeQuote1.estimatedAmountOut;
    // Assume 1:1 for xDAI <-> WXDAI
    steps.push({
      step: 2,
      action: "Wrap xDAI to WXDAI",
      chain: "gnosis",
      tokenIn: config.tokens.xDAI.gnosis,
      tokenOut: config.tokens.WXDAI.gnosis,
      amountIn: wxdaiAmount,
      amountOut: wxdaiAmount,
      estimatedUsdValue: Number(wxdaiAmount) / 1e18,
      txGasCostUsd: 0.5,
    });
    totalGasCostUsd += 0.5;

    // Step 3: Swap WXDAI -> UUSD on Gnosis Curve (at discount)
    const gnosisSwap = curve.calculateSwapQuote(
      gnosisPool,
      config.tokens.WXDAI.gnosis,
      wxdaiAmount
    );
    const uusdOnGnosis = gnosisSwap.amountOut;
    const uusdGnosisValue = Number(uusdOnGnosis) / 1e18 * priceGnosis;

    steps.push({
      step: 3,
      action: `Swap WXDAI -> UUSD on Gnosis (${discountPercent.toFixed(2)}% discount)`,
      chain: "gnosis",
      tokenIn: config.tokens.WXDAI.gnosis,
      tokenOut: config.tokens.UUSD.gnosis,
      amountIn: wxdaiAmount,
      amountOut: uusdOnGnosis,
      estimatedUsdValue: uusdGnosisValue,
      txGasCostUsd: gnosisSwap.priceImpactBps / 100,
    });
    totalGasCostUsd += 0.5;

    // Step 4: Bridge UUSD from Gnosis to Mainnet
    const bridgeQuote2 = await bridge.getBridgeQuote(
      "gnosis", "mainnet",
      config.tokens.UUSD.gnosis,
      uusdOnGnosis
    );
    totalGasCostUsd += bridgeQuote2.estimatedGasCostUsd + bridgeQuote2.bridgeFeeUsd;

    steps.push({
      step: 4,
      action: "Bridge UUSD from Gnosis to Mainnet",
      chain: "gnosis",
      tokenIn: config.tokens.UUSD.gnosis,
      tokenOut: config.tokens.UUSD.mainnet,
      amountIn: uusdOnGnosis,
      amountOut: bridgeQuote2.estimatedAmountOut,
      estimatedUsdValue: uusdGnosisValue,
      txGasCostUsd: bridgeQuote2.estimatedGasCostUsd,
    });

    // Step 5: Swap UUSD -> LUSD on Mainnet Curve
    const mainnetPool = await curve.getPoolState("mainnet", config.pools.mainnet.address);
    const uusdOnMainnet = bridgeQuote2.estimatedAmountOut;
    const mainnetSwap = curve.calculateSwapQuote(
      mainnetPool,
      config.tokens.UUSD.mainnet,
      uusdOnMainnet
    );

    steps.push({
      step: 5,
      action: "Swap UUSD -> LUSD on Mainnet",
      chain: "mainnet",
      tokenIn: config.tokens.UUSD.mainnet,
      tokenOut: config.tokens.LUSD.mainnet,
      amountIn: uusdOnMainnet,
      amountOut: mainnetSwap.amountOut,
      estimatedUsdValue: Number(mainnetSwap.amountOut) / 1e18,
      txGasCostUsd: 2.0,
    });
    totalGasCostUsd += 2.0;
  }

  // Calculate profitability
  const grossProfit = steps.length > 0
    ? steps[steps.length - 1].estimatedUsdValue - Number(steps[0].amountIn) / 1e18
    : 0;
  const netProfitUsd = grossProfit - totalGasCostUsd;

  const profitable =
    netProfitUsd > arbParams.minProfitUsd && direction !== null;

  return {
    profitable,
    direction,
    steps,
    totalProfitUsd: grossProfit,
    totalGasCostUsd,
    netProfitUsd,
    breakdown: {
      priceGnosis,
      priceMainnet,
      discountPercent,
      tradeAmountDai: arbParams.tradeAmountDai,
    },
  };
}

/**
 * Execute arbitrage plan (dry run by default)
 * 
 * In production, this would:
 * 1. Build all transactions
 * 2. Sign them with the wallet private key
 * 3. Submit to respective chains
 * 4. Monitor for confirmations
 * 5. Handle failures and revert paths
 */
export async function executeArbitrage(
  plan: ArbitragePlan,
  dryRun: boolean = true
): Promise<{ success: boolean; txHashes: string[]; error?: string }> {
  if (!plan.profitable) {
    return { success: false, txHashes: [], error: "Plan not profitable" };
  }

  if (dryRun) {
    console.log("[Arb] DRY RUN - Would execute the following steps:");
    for (const step of plan.steps) {
      console.log(`  Step ${step.step}: ${step.action}`);
      console.log(`    Chain: ${step.chain}`);
      console.log(`    Input: ${step.amountIn} of ${step.tokenIn}`);
      console.log(`    Output: ${step.amountOut} of ${step.tokenOut}`);
      console.log(`    Est. USD: $${step.estimatedUsdValue.toFixed(2)}, Gas: $${step.txGasCostUsd.toFixed(2)}`);
    }
    console.log(`\n  Total gas cost: $${plan.totalGasCostUsd.toFixed(2)}`);
    console.log(`  Net profit: $${plan.netProfitUsd.toFixed(2)}`);
    console.log(`  Profitable: ${plan.netProfitUsd > 0 ? "YES ✓" : "NO ✗"}`);

    return { success: true, txHashes: [], error: undefined };
  }

  // Production execution would go here
  // 1. Sign and send each transaction in sequence
  // 2. Wait for confirmations
  // 3. Handle partial failures

  console.log("[Arb] LIVE execution not implemented - use dryRun mode");

  return { success: false, txHashes: [], error: "Live execution not implemented" };
}

/**
 * Monitor and execute arbitrage continuously
 */
export async function runArbitrageLoop(dryRun: boolean = true): Promise<void> {
  const pollInterval = config.arbitrage.pollIntervalMs;

  console.log(`[Arb] Starting arbitrage monitor (poll every ${pollInterval}ms)`);
  console.log(`[Arb] Min profit threshold: $${config.arbitrage.minProfitUsd}`);
  console.log(`[Arb] Trade amount: ${config.arbitrage.tradeAmountDai} DAI`);
  console.log(`[Arb] Min price deviation: ${config.arbitrage.minPriceDeviationPercent}%`);

  while (true) {
    try {
      const plan = await calculateArbitragePlan();

      if (plan.breakdown.discountPercent > 0.1) {
        console.log(`\n[${new Date().toISOString()}] UUSD price check:`);
        console.log(`  Gnosis: $${plan.breakdown.priceGnosis.toFixed(4)}`);
        console.log(`  Mainnet: $${plan.breakdown.priceMainnet.toFixed(4)}`);
        console.log(`  Discount: ${plan.breakdown.discountPercent.toFixed(2)}%`);
      }

      if (plan.profitable) {
        console.log(`\n⚠️  PROFITABLE ARBITRAGE OPPORTUNITY DETECTED!`);
        console.log(`   Net profit estimate: $${plan.netProfitUsd.toFixed(2)}`);
        
        const result = await executeArbitrage(plan, dryRun);
        if (result.success && dryRun) {
          console.log("   (Dry run completed successfully)");
        }
      }
    } catch (error) {
      console.error(`[Arb] Error in arbitrage loop:`, error);
    }

    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
}
