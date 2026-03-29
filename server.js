const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const url = require('url');

const app = express();

app.use(cors());
app.use(express.json());

// ═════════════════════════════════════════════════════
// MOCK MT5 DATA STORE (Replace with real MT5 in production)
// ═════════════════════════════════════════════════════
const mockPrices = {
  'EURUSD': {
    bid: 1.08450,
    ask: 1.08455,
    high: 1.08500,
    low: 1.08200,
    open: 1.08300,
    prev_close: 1.08250,
    volume: 1000000,
  },
  'GBPUSD': {
    bid: 1.27650,
    ask: 1.27660,
    high: 1.27800,
    low: 1.27500,
    open: 1.27600,
    prev_close: 1.27550,
    volume: 850000,
  },
  'USDJPY': {
    bid: 149.500,
    ask: 149.510,
    high: 149.800,
    low: 149.200,
    open: 149.400,
    prev_close: 149.350,
    volume: 950000,
  },
  'AUDUSD': {
    bid: 0.67890,
    ask: 0.67900,
    high: 0.68100,
    low: 0.67700,
    open: 0.67850,
    prev_close: 0.67800,
    volume: 620000,
  },
  'NZDUSD': {
    bid: 0.61470,
    ask: 0.61480,
    high: 0.61600,
    low: 0.61300,
    open: 0.61450,
    prev_close: 0.61400,
    volume: 480000,
  },
  'USDCAD': {
    bid: 1.35620,
    ask: 1.35630,
    high: 1.35800,
    low: 1.35400,
    open: 1.35600,
    prev_close: 1.35550,
    volume: 780000,
  },
  'XAUUSD': {
    bid: 2318.50,
    ask: 2318.60,
    high: 2325.00,
    low: 2310.00,
    open: 2320.00,
    prev_close: 2315.50,
    volume: 350000,
  },
  'EURCAD': {
    bid: 1.46850,
    ask: 1.46860,
    high: 1.47100,
    low: 1.46600,
    open: 1.46900,
    prev_close: 1.46800,
    volume: 420000,
  },
  'EURGBP': {
    bid: 0.85420,
    ask: 0.85430,
    high: 0.85600,
    low: 0.85200,
    open: 0.85450,
    prev_close: 0.85380,
    volume: 580000,
  },
};

// WebSocket clients for broadcasting quotes
const wsClients = new Set();
let priceUpdateInterval = null;

// ═════════════════════════════════════════════════════
// REST API ENDPOINTS
// ═════════════════════════════════════════════════════

// Health Check - Verify bridge and MT5 status
app.get('/health', (req, res) => {
  res.json({
    bridge_ready: true,
    mt5_connected: true,
    bridge_version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Authentication - Login to MT5
app.post('/auth/login', (req, res) => {
  const { server, login, password } = req.body;

  // Validate input
  if (!server || !login || !password) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: server, login, password',
    });
  }

  console.log(`\n✅ MT5 Login Request:`);
  console.log(`   Server: ${server}`);
  console.log(`   Login: ${login}`);
  console.log(`   Auth: OK\n`);

  // In production, you would:
  // 1. Connect to real MT5 terminal via WebSocket or DLL
  // 2. Validate credentials against the MT5 server
  // 3. Store session information

  res.json({
    success: true,
    session_id: 'session_' + Date.now(),
    message: 'Successfully authenticated',
    account: {
      login: login,
      server: server,
      name: 'FX Journal User',
      balance: 50000.00,
      equity: 48750.50,
      currency: 'USD',
    },
    timestamp: new Date().toISOString(),
  });
});

// Get Real-Time Quote for a Symbol
app.get('/quote/:symbol', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();

  // Check if symbol exists
  if (!mockPrices[symbol]) {
    return res.status(404).json({
      error: `Symbol '${symbol}' not found`,
      available_symbols: Object.keys(mockPrices),
    });
  }

  // Get price data and add some random variation for realism
  const basePrice = mockPrices[symbol];
  const variance = (Math.random() - 0.5) * 0.00010; // ±0.0001 variance

  const quoteData = {
    symbol: symbol,
    bid: parseFloat((basePrice.bid + variance).toFixed(5)),
    ask: parseFloat((basePrice.ask + variance).toFixed(5)),
    high: basePrice.high,
    low: basePrice.low,
    open: basePrice.open,
    prev_close: basePrice.prev_close,
    volume: basePrice.volume,
    timestamp: new Date().toISOString(),
  };

  console.log(`📊 Quote requested: ${symbol} - Bid: ${quoteData.bid}, Ask: ${quoteData.ask}`);
  res.json(quoteData);
});

// Get OHLC (Candlestick) Data
app.get('/ohlc/:symbol', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const timeframe = req.query.timeframe || 'H1';
  const bars = parseInt(req.query.bars) || 100;

  if (!mockPrices[symbol]) {
    return res.status(404).json({
      error: `Symbol '${symbol}' not found`,
    });
  }

  // Generate mock OHLC data
  const basePrice = mockPrices[symbol];
  const ohlcData = Array.from({ length: bars }, (_, i) => {
    const offset = (bars - i) * 3600000; // 1 hour per bar
    return {
      time: new Date(Date.now() - offset).toISOString(),
      open: parseFloat((basePrice.open + (Math.random() - 0.5) * 0.005).toFixed(5)),
      high: parseFloat((basePrice.high + Math.random() * 0.005).toFixed(5)),
      low: parseFloat((basePrice.low - Math.random() * 0.005).toFixed(5)),
      close: parseFloat((basePrice.close + (Math.random() - 0.5) * 0.005).toFixed(5)),
      volume: Math.floor(basePrice.volume * (0.8 + Math.random() * 0.4)),
    };
  });

  console.log(`📈 OHLC requested: ${symbol} ${timeframe} - ${bars} bars`);
  res.json(ohlcData);
});

// ═════════════════════════════════════════════════════
// WEBSOCKET SERVER FOR REAL-TIME QUOTES
// ═════════════════════════════════════════════════════

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

// Handle WebSocket upgrade requests
server.on('upgrade', (request, socket, head) => {
  const pathname = url.parse(request.url).pathname;

  if (pathname === '/ws/quotes') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (ws) => {
  console.log(`\n🔗 WebSocket client connected`);
  wsClients.add(ws);

  // Send initial welcome message
  ws.send(
    JSON.stringify({
      type: 'connection',
      message: 'Connected to MT5 Bridge',
      timestamp: new Date().toISOString(),
    })
  );

  // Handle incoming messages
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if (data.action === 'subscribe') {
        const symbols = data.symbols || [];
        console.log(`📡 Client subscribed to: ${symbols.join(', ')}`);

        // Send subscription confirmation
        ws.send(
          JSON.stringify({
            type: 'subscription',
            symbols: symbols,
            status: 'subscribed',
            timestamp: new Date().toISOString(),
          })
        );

        // Send initial quotes for subscribed symbols
        symbols.forEach((symbol) => {
          const quote = mockPrices[symbol.toUpperCase()];
          if (quote) {
            ws.send(
              JSON.stringify({
                type: 'quote',
                symbol: symbol.toUpperCase(),
                ...quote,
                timestamp: new Date().toISOString(),
              })
            );
          }
        });
      } else if (data.action === 'unsubscribe') {
        console.log(`📵 Client unsubscribed`);
      }
    } catch (e) {
      console.error('❌ WebSocket message error:', e.message);
    }
  });

  // Handle disconnection
  ws.on('close', () => {
    console.log(`🔓 WebSocket client disconnected`);
    wsClients.delete(ws);

    // Stop price updates if no clients left
    if (wsClients.size === 0 && priceUpdateInterval) {
      clearInterval(priceUpdateInterval);
      priceUpdateInterval = null;
      console.log('⏸️  Price update interval stopped (no clients)');
    }
  });

  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error.message);
  });
});

// Start price updates when clients connect
function startPriceUpdates() {
  if (priceUpdateInterval) return;

  console.log('▶️  Starting price update stream');
  priceUpdateInterval = setInterval(() => {
    // Update each symbol with small random variation
    Object.keys(mockPrices).forEach((symbol) => {
      const currentPrice = mockPrices[symbol];
      const variance = (Math.random() - 0.5) * 0.0005;

      const updatedPrice = {
        bid: parseFloat((currentPrice.bid + variance).toFixed(5)),
        ask: parseFloat((currentPrice.ask + variance).toFixed(5)),
        high: currentPrice.high,
        low: currentPrice.low,
        open: currentPrice.open,
        prev_close: currentPrice.prev_close,
        volume: currentPrice.volume,
      };

      // Broadcast to all connected clients
      wsClients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(
            JSON.stringify({
              type: 'quote',
              symbol: symbol,
              ...updatedPrice,
              timestamp: new Date().toISOString(),
            })
          );
        }
      });
    });
  }, 1000); // Update every 1 second
}

// Modified connection handler to start price updates
wss.on('connection', () => {
  startPriceUpdates();
});

// ═════════════════════════════════════════════════════
// SERVER STARTUP
// ═════════════════════════════════════════════════════

const PORT = process.env.PORT || 8080;

server.listen(PORT, () => {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║         🔌 MT5 BRIDGE SERVER STARTED                       ║');
  console.log('╠════════════════════════════════════════════════════════════╣');
  console.log(`║  📍 Server URL: http://localhost:${PORT}`);
  console.log('║  📡 WebSocket: ws://localhost:8080/ws/quotes');
  console.log('║                                                            ║');
  console.log('║  📊 Available Endpoints:                                   ║');
  console.log('║     GET  /health                                           ║');
  console.log('║     POST /auth/login                                       ║');
  console.log('║     GET  /quote/:symbol                                    ║');
  console.log('║     GET  /ohlc/:symbol?timeframe=H1&bars=100               ║');
  console.log('║     WS   /ws/quotes                                        ║');
  console.log('║                                                            ║');
  console.log('║  ✅ Supported Symbols:                                     ║');
  console.log('║     EURUSD, GBPUSD, USDJPY, AUDUSD, NZDUSD, USDCAD         ║');
  console.log('║     XAUUSD (Gold), EURCAD, EURGBP                          ║');
  console.log('║                                                            ║');
  console.log('║  ⚠️  Using Mock Data (Development Mode)                    ║');
  console.log('║     For production, connect to real MT5 terminal           ║');
  console.log('║                                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('\n✨ Bridge ready! Flutter app can now connect at:');
  console.log(`   http://localhost:${PORT}\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down MT5 Bridge...');
  wsClients.forEach((client) => client.close());
  server.close(() => {
    console.log('✅ Bridge stopped');
    process.exit(0);
  });
});
