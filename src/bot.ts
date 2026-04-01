/**
 * Multi-Chain Arbitrage Bot
 * 
 * Detects and executes cross-chain arbitrage opportunities
 * involving UUSD stablecoin on Gnosis and Mainnet.
 * 
 * Usage:
 *   npx tsx src/bot.ts              # Dry run (default)
 *   npx tsx src/bot.ts --live       # Live execution
 *   npx tsx src/bot.ts --once       # Single check then exit
 *   npx tsx src/bot.ts --quote      # Get current quote without executing
 */

import { config } from "./config";
import * as arb from "./arb";
import * as curve from "./curve";

export interface BotOptions {
  mode: "daemon" | "once" | "quote";
  dryRun: boolean;
}

/**
 * Parse command-line arguments
 */
function parseArgs(): BotOptions {
  const args = process.argv.slice(2);
  
  return {
    mode: args.includes("--once") ? "once" : args.includes("--quote") ? "quote" : "daemon",
    dryRun: !args.includes("--live"),
  };
}

/**
 * Print banner
 */
function printBanner(): void {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║          Multi-Chain Arbitrage Bot                          ║
║          UUSD Cross-Chain Arbitrage (Gnosis ↔ Mainnet)      ║
╚══════════════════════════════════════════════════════════════╝
`);
}

/**
 * Print current market prices
 */
async function printMarketPrices(): Promise<void> {
  console.log("\n📊 Current Market Prices:");
  
  const [priceGnosis, priceMainnet] = await Promise.all([
    curve.getUusdPrice("gnosis"),
    curve.getUusdPrice("mainnet"),
  ]);

  const discount = Math.max(0, (1 - priceGnosis) * 100);
  const premium = Math.max(0, (priceMainnet - 1) * 100);

  console.log(`   Gnosis  UUSD: $${priceGnosis.toFixed(4)} ${discount > 0 ? `↓ ${discount.toFixed(2)}% discount` : "(at parity)"}`);
  console.log(`   Mainnet UUSD: $${priceMainnet.toFixed(4)} ${premium > 0 ? `↑ ${premium.toFixed(2)}% premium` : "(at parity)"}`);

  if (discount + premium > 0) {
    const maxGain = (discount + premium) * config.arbitrage.tradeAmountDai / 100;
    console.log(`   Potential gain on $${config.arbitrage.tradeAmountDai} trade: $${maxGain.toFixed(2)}`);
  }
}

/**
 * Run the bot
 */
export async function main(): Promise<void> {
  printBanner();

  const options = parseArgs();

  console.log(`Mode: ${options.mode}`);
  console.log(`Dry run: ${options.dryRun ? "YES (no real transactions)" : "NO (will execute real trades)"}`);
  console.log(`Trade amount: ${config.arbitrage.tradeAmountDai} DAI`);
  console.log(`Min profit: $${config.arbitrage.minProfitUsd}`);
  console.log(`Min deviation: ${config.arbitrage.minPriceDeviationPercent}%`);
  console.log("");

  if (config.wallet.privateKey) {
    console.log("⚠️  WARNING: Wallet private key detected in environment!");
    console.log("⚠️  DO NOT share this terminal or expose the key!\n");
  }

  if (options.mode === "quote") {
    await printMarketPrices();
    console.log("\n✅ Quote check complete. No transactions sent.");
    return;
  }

  if (options.mode === "once") {
    console.log("Running single arbitrage check...\n");
    const plan = await arb.calculateArbitragePlan();
    
    await printMarketPrices();
    console.log("");

    if (plan.profitable) {
      console.log("⚠️  Arbitrage opportunity found!");
      console.log(`   Net profit: $${plan.netProfitUsd.toFixed(2)}`);
      console.log(`   Direction: ${plan.direction}`);
      console.log(`   Steps: ${plan.steps.length}`);
      
      const result = await arb.executeArbitrage(plan, options.dryRun);
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      }
    } else {
      console.log("No profitable arbitrage opportunity at this time.");
      console.log(`   Discount on Gnosis: ${plan.breakdown.discountPercent.toFixed(2)}%`);
      console.log(`   (Need ${config.arbitrage.minPriceDeviationPercent}% minimum to trigger)`);
    }
    return;
  }

  // Daemon mode
  console.log("Starting arbitrage monitor in daemon mode...\n");
  console.log("Press Ctrl+C to stop.\n");

  await arb.runArbitrageLoop(options.dryRun);
}

// Run if executed directly
main().catch(error => {
  console.error("Bot crashed:", error);
  process.exit(1);
});
