# BNSOL/SOL 赎回年化监控脚本

Node.js 命令行脚本，每分钟监控 Binance `BNSOL/SOL` 市价，并对比 Binance SOL 质押赎回兑换率，按 4 天赎回周期计算币本位收益。

## 功能

- 查询现货价格：`/api/v3/ticker/price?symbol=BNSOLSOL`
- 查询最新赎回兑换率：`https://www.binance.com/bapi/earn/v1/friendly/earn/restaking/project/detail`（公开 GET）
- 计算口径：
  - `periodReturn = exchangeRate / marketPrice - 1`
  - `coinAPR = periodReturn * (365 / redeemDays)`
  - `coinAPY = (1 + periodReturn)^(365 / redeemDays) - 1`
- 默认每 60 秒输出一行监控结果
- 当 `coinAPR >= 60%`（默认阈值 `0.6`）时可触发 Telegram 告警

## 环境要求

- Node.js >= 18（建议当前 LTS）

## 使用

```bash
npm start
```

仅跑一轮：

```bash
npm start -- --once
```

自定义间隔与赎回天数：

```bash
npm start -- --interval=60000 --redeem-days=4 --symbol=BNSOLSOL --project-id=BNSOL
```

配置 Telegram 告警（APR 大于 60%）：

```bash
export TELEGRAM_BOT_TOKEN="123456:abc"
export TELEGRAM_CHAT_ID="-100xxxxxxxxxx"

npm start -- --alert-threshold=0.6
```

项目已支持从 `t.me` 链接自动识别 channel，例如：
- `TELEGRAM_CHAT_ID=https://t.me/abisidian_arb_monitor`
- 或直接使用 `TELEGRAM_CHAT_ID=@abisidian_arb_monitor`

本地已配置 `.env.local` 时，可直接运行：

```bash
npm run start:local -- --alert-threshold=0.6
```

查看参数：

```bash
npm start -- --help
```
