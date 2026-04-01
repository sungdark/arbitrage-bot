/**
 * Curve Finance Module Tests
 */

import { config } from "../src/config";
import * as curve from "../src/curve";
import { PoolState } from "../src/curve";

describe("Curve Finance Module", () => {
  describe("calculateSwapQuote", () => {
    it("should return zero quote for zero input amount", () => {
      const poolState: PoolState = {
        chain: "gnosis",
        poolAddress: "0xCCC0",
        tokens: ["0xWXDai", "0xUUSD"],
        balances: [500000000000000000000000n, 500000000000000000000000n],
        virtualPrice: 1000000000000000000n,
        ampCoeff: 1000000000000000000n,
        feeBps: 4,
        blockNumber: 1,
      };

      const quote = curve.calculateSwapQuote(poolState, "0xWXDai", 0n);

      expect(quote.amountIn).toBe(0n);
      expect(quote.amountOut).toBe(0n);
      expect(quote.priceImpactBps).toBe(0);
    });

    it("should throw error for token not in pool", () => {
      const poolState: PoolState = {
        chain: "gnosis",
        poolAddress: "0xCCC0",
        tokens: ["0xWXDai", "0xUUSD"],
        balances: [500000000000000000000000n, 500000000000000000000000n],
        virtualPrice: 1000000000000000000n,
        ampCoeff: 1000000000000000000n,
        feeBps: 4,
        blockNumber: 1,
      };

      let threw = false;
      try {
        curve.calculateSwapQuote(poolState, "0xUNKNOWN", 1000n);
      } catch (e) {
        threw = true;
      }
      expect(threw).toBe(true);
    });

    it("should calculate quote with fee for valid input", () => {
      const poolState: PoolState = {
        chain: "gnosis",
        poolAddress: "0xCCC0",
        tokens: ["0xWXDai", "0xUUSD"],
        balances: [500000000000000000000000n, 500000000000000000000000n],
        virtualPrice: 1000000000000000000n,
        ampCoeff: 1000000000000000000n,
        feeBps: 4,
        blockNumber: 1,
      };

      const amountIn = 1000000000000000000000n; // 1000 WXDAI
      const quote = curve.calculateSwapQuote(poolState, "0xWXDai", amountIn);

      expect(quote.tokenIn).toBe("0xWXDai");
      expect(quote.tokenOut).toBe("0xUUSD");
      expect(quote.amountIn).toBe(amountIn);
      // 0.04% fee = 400000000000000000n on 1000e18
      expect(quote.fee).toBe(400000000000000000n);
      expect(quote.priceImpactBps).toBeGreaterThan(0);
    });

    it("should handle imbalanced pools correctly", () => {
      const poolState: PoolState = {
        chain: "gnosis",
        poolAddress: "0xCCC0",
        tokens: ["0xWXDai", "0xUUSD"],
        balances: [600000000000000000000000n, 400000000000000000000000n], // 600 WXDAI, 400 UUSD
        virtualPrice: 1000000000000000000n,
        ampCoeff: 1000000000000000000n,
        feeBps: 4,
        blockNumber: 1,
      };

      const amountIn = 1000000000000000000000n; // 1000 WXDAI
      const quote = curve.calculateSwapQuote(poolState, "0xWXDai", amountIn);

      expect(quote.amountIn).toBe(amountIn);
      expect(quote.amountOut).toBeDefined();
    });
  });

  describe("config integration", () => {
    it("should have valid Curve pool addresses", () => {
      expect(config.pools.mainnet.address).toBeTruthy();
      expect(config.pools.gnosis.address).toBeTruthy();
    });

    it("should have valid token addresses for pools", () => {
      expect(config.tokens.DAI.mainnet).toBeTruthy();
      expect(config.tokens.LUSD.mainnet).toBeTruthy();
      expect(config.tokens.WXDAI.gnosis).toBeTruthy();
      expect(config.tokens.UUSD.gnosis).toBeTruthy();
    });

    it("should have correct pool token arrays", () => {
      expect(config.pools.mainnet.tokens).toContain("DAI");
      expect(config.pools.gnosis.tokens).toContain("UUSD");
    });
  });

  describe("price calculations", () => {
    it("should calculate price impact correctly", () => {
      const amountIn = 1000000000000000000000n;
      const balanceIn = 500000000000000000000000n;
      const priceImpactBps = Number((amountIn * 10000n) / (balanceIn + amountIn));
      expect(priceImpactBps).toBeGreaterThan(0);
    });

    it("should calculate fee correctly for 0.04% pool", () => {
      // 1e18 = 1 followed by 18 zeros
      const amountIn = 1000000000000000000n; 
      const feeBps = 4;
      const fee = (amountIn * BigInt(feeBps)) / 10000n;
      // 1e18 * 4 / 10000 = 4e14
      expect(fee).toBe(400000000000000n);
    });
  });
});
