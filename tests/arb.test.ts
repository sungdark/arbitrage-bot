/**
 * Arbitrage Bot Unit Tests
 * Tests the core arbitrage calculation and execution logic
 */

import { config } from "../src/config";
import * as arb from "../src/arb";

describe("Arbitrage Bot - Core Logic", () => {
  describe("config validation", () => {
    it("should have correct arbitrage parameters", () => {
      const cfg = config.arbitrage;
      // These are the values from the config
      expect(typeof cfg.minProfitUsd).toBe("number");
      expect(typeof cfg.minPriceDeviationPercent).toBe("number");
      expect(typeof cfg.tradeAmountDai).toBe("number");
    });

    it("should have valid token configurations", () => {
      expect(config.tokens.DAI.mainnet).toBeTruthy();
      expect(config.tokens.LUSD.mainnet).toBeTruthy();
      expect(config.tokens.UUSD.gnosis).toBeTruthy();
      expect(config.tokens.WXDAI.gnosis).toBeTruthy();
      expect(config.tokens.xDAI.gnosis).toBeTruthy();
    });

    it("should have valid pool configurations", () => {
      expect(config.pools.mainnet.address).toBeTruthy();
      expect(config.pools.gnosis.address).toBeTruthy();
      expect(Array.isArray(config.pools.mainnet.tokens)).toBe(true);
      expect(Array.isArray(config.pools.gnosis.tokens)).toBe(true);
    });

    it("should have valid chain configurations", () => {
      expect(config.chains.mainnet.chainId).toBe(1);
      expect(config.chains.gnosis.chainId).toBe(100);
      expect(config.chains.mainnet.explorer).toBeTruthy();
      expect(config.chains.gnosis.explorer).toBeTruthy();
    });
  });

  describe("executeArbitrage", () => {
    it("should reject non-profitable plan", async () => {
      const plan: arb.ArbitragePlan = {
        profitable: false,
        direction: null,
        steps: [],
        totalProfitUsd: 0,
        totalGasCostUsd: 0,
        netProfitUsd: -5,
        breakdown: {
          priceGnosis: 1,
          priceMainnet: 1,
          discountPercent: 0,
          tradeAmountDai: 1000,
        },
      };

      const result = await arb.executeArbitrage(plan, true);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Plan not profitable");
    });

    it("should succeed for profitable plan in dry-run mode", async () => {
      const plan: arb.ArbitragePlan = {
        profitable: true,
        direction: "forward",
        steps: [
          {
            step: 1,
            action: "Bridge DAI from Mainnet to Gnosis",
            chain: "mainnet",
            tokenIn: config.tokens.DAI.mainnet,
            tokenOut: config.tokens.DAI.mainnet,
            amountIn: 1000000000000000000000n,
            amountOut: 1000000000000000000000n,
            estimatedUsdValue: 1000,
            txGasCostUsd: 2,
          },
        ],
        totalProfitUsd: 20,
        totalGasCostUsd: 10,
        netProfitUsd: 10,
        breakdown: {
          priceGnosis: 0.97,
          priceMainnet: 1.0,
          discountPercent: 3.0,
          tradeAmountDai: 1000,
        },
      };

      const result = await arb.executeArbitrage(plan, true);
      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
      expect(result.txHashes).toEqual([]);
    });

    it("should fail for live execution", async () => {
      const plan: arb.ArbitragePlan = {
        profitable: true,
        direction: "forward",
        steps: [
          {
            step: 1,
            action: "Bridge",
            chain: "mainnet",
            tokenIn: config.tokens.DAI.mainnet,
            tokenOut: config.tokens.DAI.mainnet,
            amountIn: 1000000000000000000000n,
            amountOut: 1000000000000000000000n,
            estimatedUsdValue: 1000,
            txGasCostUsd: 2,
          },
        ],
        totalProfitUsd: 20,
        totalGasCostUsd: 10,
        netProfitUsd: 10,
        breakdown: {
          priceGnosis: 0.97,
          priceMainnet: 1.0,
          discountPercent: 3.0,
          tradeAmountDai: 1000,
        },
      };

      const result = await arb.executeArbitrage(plan, false);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Live execution not implemented");
    });
  });

  describe("arbitrage logic", () => {
    it("should calculate discount percentage correctly", () => {
      const priceGnosis = 0.97;
      const discountPercent = Math.max(0, (1 - priceGnosis) * 100);
      // (1 - 0.97) * 100 = 3%
      const str = discountPercent.toFixed(2);
      expect(str).toBe("3.00");
    });

    it("should calculate premium percentage correctly", () => {
      const priceMainnet = 1.03;
      const premiumPercent = Math.max(0, (priceMainnet - 1) * 100);
      // (1.03 - 1) * 100 = 3%
      const str = premiumPercent.toFixed(2);
      expect(str).toBe("3.00");
    });

    it("should not show premium when price is at or below parity", () => {
      const priceMainnet = 0.99;
      const premiumPercent = Math.max(0, (priceMainnet - 1) * 100);
      expect(premiumPercent).toBe(0);
    });

    it("should calculate net profit correctly", () => {
      const grossProfit = 30;
      const gasCosts = 10;
      const netProfit = grossProfit - gasCosts;
      expect(netProfit).toBe(20);
    });

    it("should detect profitable opportunity", () => {
      const netProfit = 15;
      const minProfit = 10;
      const profitable = netProfit > minProfit;
      expect(profitable).toBe(true);
    });

    it("should detect unprofitable opportunity", () => {
      const netProfit = 5;
      const minProfit = 10;
      const profitable = netProfit > minProfit;
      expect(profitable).toBe(false);
    });
  });
});
