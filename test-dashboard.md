# Test Dashboard


| :clock10: Start time | :hourglass: Duration |
| --- | ---: |
|4/1/2026, 9:44:45 PM|1.166 s|

| | :white_check_mark: Passed | :x: Failed | :construction: Todo | :white_circle: Total |
| --- | ---: | ---: | ---:| ---: |
|Test Suites|2|0|-|2|
|Tests|22|0|0|22|

## tests/arb.test.ts [[link](https://github.com/sungdark/arbitrage-bot/blob/2662e9643bb7d13f3aeadec72963a9fe50bb6558/tests/arb.test.ts)]

13 passed, 0 failed, 0 todo, done in 0.05 s

- :white_check_mark: Arbitrage Bot - Core Logic
  - :white_check_mark: config validation
    - :white_check_mark: should have correct arbitrage parameters
    - :white_check_mark: should have valid token configurations
    - :white_check_mark: should have valid pool configurations
    - :white_check_mark: should have valid chain configurations
  - :white_check_mark: executeArbitrage
    - :white_check_mark: should reject non-profitable plan
    - :white_check_mark: should succeed for profitable plan in dry-run mode
    - :white_check_mark: should fail for live execution
  - :white_check_mark: arbitrage logic
    - :white_check_mark: should calculate discount percentage correctly
    - :white_check_mark: should calculate premium percentage correctly
    - :white_check_mark: should not show premium when price is at or below parity
    - :white_check_mark: should calculate net profit correctly
    - :white_check_mark: should detect profitable opportunity
    - :white_check_mark: should detect unprofitable opportunity

## tests/curve.test.ts [[link](https://github.com/sungdark/arbitrage-bot/blob/2662e9643bb7d13f3aeadec72963a9fe50bb6558/tests/curve.test.ts)]

9 passed, 0 failed, 0 todo, done in 1.053 s

- :white_check_mark: Curve Finance Module
  - :white_check_mark: calculateSwapQuote
    - :white_check_mark: should return zero quote for zero input amount
    - :white_check_mark: should throw error for token not in pool
    - :white_check_mark: should calculate quote with fee for valid input
    - :white_check_mark: should handle imbalanced pools correctly
  - :white_check_mark: config integration
    - :white_check_mark: should have valid Curve pool addresses
    - :white_check_mark: should have valid token addresses for pools
    - :white_check_mark: should have correct pool token arrays
  - :white_check_mark: price calculations
    - :white_check_mark: should calculate price impact correctly
    - :white_check_mark: should calculate fee correctly for 0.04% pool

