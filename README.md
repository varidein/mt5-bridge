# 🔌 MT5 Bridge Server

A Node.js REST + WebSocket server that bridges your Flutter app to Exness MT5 terminal.

## 🚀 Quick Start

### Step 1: Install Node.js (if not already installed)

**Windows:**

1. Go to https://nodejs.org
2. Download LTS version (v18 or v20)
3. Run installer and follow prompts
4. Verify installation: `node --version`

### Step 2: Install Dependencies

From the `mt5-bridge` directory (this folder):

```bash
npm install
```

This installs Express, CORS, and WebSocket libraries.

### Step 3: Start the Bridge Server

```bash
npm start
```

Or directly:

```bash
node server.js
```

You should see:

```
╔════════════════════════════════════════════════════════════╗
║         🔌 MT5 BRIDGE SERVER STARTED                       ║
╠════════════════════════════════════════════════════════════╣
║  📍 Server URL: http://localhost:8080
║  📡 WebSocket: ws://localhost:8080/ws/quotes
║
║  📊 Available Endpoints:
║     GET  /health
║     POST /auth/login
║     GET  /quote/:symbol
║     GET  /ohlc/:symbol?timeframe=H1&bars=100
║     WS   /ws/quotes
║
║  ✅ Supported Symbols:
║     EURUSD, GBPUSD, USDJPY, AUDUSD, NZDUSD, USDCAD
║
║  ⚠️  Using Mock Data (Development Mode)
║
╚════════════════════════════════════════════════════════════╝

✨ Bridge ready! Flutter app can now connect at:
   http://localhost:8080
```

**✅ Your bridge is now running!**

---

## 🧪 Testing the Bridge

### Test Health Check

```bash
curl http://localhost:8080/health
```

Response:

```json
{
  "bridge_ready": true,
  "mt5_connected": true,
  "bridge_version": "1.0.0",
  "timestamp": "2026-03-29T10:30:45Z",
  "uptime": 5.234
}
```

### Test Quote API

```bash
curl http://localhost:8080/quote/EURUSD
```

Response:

```json
{
  "symbol": "EURUSD",
  "bid": 1.0845,
  "ask": 1.08455,
  "high": 1.085,
  "low": 1.082,
  "open": 1.083,
  "prev_close": 1.0825,
  "volume": 1000000,
  "timestamp": "2026-03-29T10:30:45Z"
}
```

### Test Login

```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "server": "Exness-MT5.exnessfx.com",
    "login": "12345678",
    "password": "your_password"
  }'
```

Response:

```json
{
  "success": true,
  "session_id": "session_1234567890",
  "message": "Successfully authenticated",
  "account": {
    "login": "12345678",
    "server": "Exness-MT5.exnessfx.com",
    "name": "FX Journal User",
    "balance": 50000.0,
    "equity": 48750.5,
    "currency": "USD"
  },
  "timestamp": "2026-03-29T10:30:45Z"
}
```

---

## 📱 Connect Your Flutter App

Once the bridge is running, your Flutter app will automatically:

1. Authenticate with MT5 credentials
2. Fetch live quotes from `/quote/:symbol`
3. Receive real-time price updates via WebSocket
4. Calculate technical indicators locally

**In `lib/config.dart`, make sure:**

```dart
static const bool useMT5DirectConnection = true;
static const String mt5BridgeUrl = 'http://localhost:8080';
static const String exnessMt5Server = 'Exness-MT5.exnessfx.com';
static const String exnessMt5Login = 'YOUR_LOGIN';
static const String exnessMt5Password = 'YOUR_PASSWORD';
```

Then run:

```bash
flutter run
```

---

## 🛑 Stop the Bridge

Press `Ctrl+C` in the terminal window where the server is running.

You'll see:

```
🛑 Shutting down MT5 Bridge...
✅ Bridge stopped
```

---

## 🔧 Advanced: Connect to Real MT5

Currently, this bridge uses **mock data** for testing. To connect to a real Exness MT5 terminal:

### Option 1: Python MetaTrader5 Library (Recommended)

```python
import MetaTrader5 as mt5

if mt5.initialize(path="C:\\Program Files\\Exness\\MetaTrader 5\\terminal.exe"):
    if mt5.login(12345678, "password", "Exness-MT5.exnessfx.com"):
        tick = mt5.symbol_info_tick("EURUSD")
        print(f"Bid: {tick.bid}, Ask: {tick.ask}")
```

### Option 2: WebSocket Bridge to MT5

Use the official Exness MT5 WebSocket API if available in your account.

### Option 3: DLL-based Connection

For Windows, use MetaTrader 5 native DLL integration.

---

## 📊 Available Symbols

The bridge currently supports:

- **EURUSD** - Euro/US Dollar
- **GBPUSD** - British Pound/US Dollar
- **USDJPY** - US Dollar/Japanese Yen
- **AUDUSD** - Australian Dollar/US Dollar
- **NZDUSD** - New Zealand Dollar/US Dollar
- **USDCAD** - US Dollar/Canadian Dollar

To add more symbols, edit `mockPrices` object in `server.js`.

---

## 🐛 Troubleshooting

### "Cannot find module 'express'"

```bash
npm install
```

### "Port 8080 already in use"

Change the port in the bridge or stop the conflicting process:

```bash
node server.js --port 9090
```

### "Flutter app can't connect to bridge"

1. Make sure bridge is running: `npm start`
2. Check bridge is on `http://localhost:8080`
3. Verify firewall allows port 8080
4. Try: `curl http://localhost:8080/health`

### "WebSocket connection failed"

- Bridge must be running
- WebSocket endpoint is `ws://localhost:8080/ws/quotes` (not `http://`)
- Check browser/app console for errors

---

## 📝 API Reference

| Method | Endpoint          | Purpose                | Status   |
| ------ | ----------------- | ---------------------- | -------- |
| GET    | `/health`         | Check bridge status    | ✅ Ready |
| POST   | `/auth/login`     | Login to MT5           | ✅ Ready |
| GET    | `/quote/{symbol}` | Get current price      | ✅ Ready |
| GET    | `/ohlc/{symbol}`  | Get candlestick data   | ✅ Ready |
| WS     | `/ws/quotes`      | Real-time price stream | ✅ Ready |

---

## 📞 Support

For issues, check:

1. Bridge console output for error messages
2. Flutter app logs in `flutter run` terminal
3. Network connection to `localhost:8080`
4. Exness MT5 terminal is open and connected

---

**Happy trading! 🚀**
