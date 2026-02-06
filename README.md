# BNSOL/SOL 赎回年化监控脚本

Node.js 命令行脚本，每分钟监控 Binance `BNSOL/SOL` 市价，并对比 Binance SOL 质押赎回兑换率，按 4 天赎回周期计算币本位收益。

## 功能

- 查询现货价格：`/api/v3/ticker/price?symbol=BNSOLSOL`
- 查询最新赎回兑换率：`/sapi/v1/sol-staking/sol/history/rateHistory`（签名接口）
- 计算口径：
  - `periodReturn = exchangeRate / marketPrice - 1`
  - `coinAPR = periodReturn * (365 / redeemDays)`
  - `coinAPY = (1 + periodReturn)^(365 / redeemDays) - 1`
- 默认每 60 秒输出一行监控结果

## 环境要求

- Node.js >= 18（建议当前 LTS）
- Binance API Key / Secret（需能访问 `USER_DATA` 接口）

## 使用

```bash
export BINANCE_API_KEY="你的key"
export BINANCE_API_SECRET="你的secret"

npm start
```

仅跑一轮：

```bash
npm start -- --once
```

自定义间隔与赎回天数：

```bash
npm start -- --interval=60000 --redeem-days=4 --symbol=BNSOLSOL
```

查看参数：

```bash
npm start -- --help
```
