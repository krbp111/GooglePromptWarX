import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';

process.env.VEYORAK_DB_PATH = ':memory:';
process.env.VEYORAK_NO_LISTEN = '1';

const { app } = await import('../server/index.js');

function createMockSocket() {
  const chunks = [];
  const socket = new Duplex({
    read() {},
    write(chunk, _encoding, cb) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      cb();
    },
  });
  socket.remoteAddress = '127.0.0.1';
  socket.destroy = () => {};
  socket._getChunks = () => chunks;
  return socket;
}

function api(path, options = {}) {
  return new Promise((resolve, reject) => {
    const method = (options.method || 'GET').toUpperCase();
    const bodyStr = options.body ? String(options.body) : '';
    const socket = createMockSocket();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = {
      host: 'localhost',
      'content-type': 'application/json',
      ...(bodyStr ? { 'content-length': String(Buffer.byteLength(bodyStr)) } : {}),
      ...(options.headers || {}),
    };
    // Lowercase header keys as Node HTTP parser does
    const normalized = {};
    for (const [k, v] of Object.entries(req.headers)) {
      normalized[k.toLowerCase()] = v;
    }
    req.headers = normalized;

    const res = new http.ServerResponse(req);
    const resChunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) resChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return origWrite(chunk, encoding, cb);
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk) resChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const result = origEnd(chunk, encoding, cb);
      const raw = Buffer.concat(resChunks).toString('utf8');
      // Strip HTTP response header block if present
      const splitIdx = raw.indexOf('\r\n\r\n');
      const bodyText = splitIdx >= 0 ? raw.slice(splitIdx + 4) : raw;
      try {
        resolve({ status: res.statusCode, data: bodyText ? JSON.parse(bodyText) : {} });
      } catch (err) {
        reject(new Error(`Invalid JSON (${res.statusCode}): ${bodyText} — ${err.message}`));
      }
      return result;
    };

    res.assignSocket(socket);
    app.handle(req, res);

    if (bodyStr) {
      req.push(bodyStr);
    }
    req.push(null);
  });
}

test('Health check & seeded ecosystem counts', async () => {
  const { status, data } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(data.ok, true);
  assert.equal(data.brand, 'VEYORAK AI');
  assert.equal(data.founder, 'Krishna');
  assert.ok(data.counts.businesses >= 6);
  assert.ok(data.counts.malls >= 2);
});

test('Role-based authentication, registration & protected admin route', async () => {
  const loginOwner = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@veyorak.demo', password: 'Demo@123' }),
  });
  assert.equal(loginOwner.status, 200);
  assert.ok(loginOwner.data.token);
  assert.equal(loginOwner.data.user.role, 'business_owner');

  const forbidden = await api('/api/admin/overview', {
    headers: { Authorization: `Bearer ${loginOwner.data.token}` },
  });
  assert.equal(forbidden.status, 403);

  const loginAdmin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@veyorak.demo', password: 'Demo@123' }),
  });
  assert.equal(loginAdmin.status, 200);
  const adminOk = await api('/api/admin/overview', {
    headers: { Authorization: `Bearer ${loginAdmin.data.token}` },
  });
  assert.equal(adminOk.status, 200);
  assert.ok(adminOk.data.metrics.totalBusinesses >= 6);
});

test('RouteX indoor navigation computes accessible lift path vs stairs', async () => {
  const graphRes = await api('/api/routex/mall/1/graph');
  assert.equal(graphRes.status, 200);
  assert.ok(graphRes.data.shopNodes.length >= 4);

  const thirdFloorShop = graphRes.data.shopNodes.find((s) => s.floor === 3);
  assert.ok(thirdFloorShop);

  const navRes = await api('/api/routex/navigate', {
    method: 'POST',
    body: JSON.stringify({
      mallId: 1,
      fromNodeId: 'QR-NORTH',
      toNodeId: thirdFloorShop.id,
      accessibleOnly: true,
    }),
  });
  assert.equal(navRes.status, 200);
  assert.ok(navRes.data.route.totalDistanceMeters > 0);
  assert.ok(navRes.data.route.steps.some((s) => s.mode === 'lift'));
  assert.ok(!navRes.data.route.steps.some((s) => s.mode === 'stairs'));
});

test('AI Marketing Studio generates multilingual campaign (Hindi)', async () => {
  const loginOwner = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@veyorak.demo', password: 'Demo@123' }),
  });
  const token = loginOwner.data.token;

  const hiRes = await api('/api/ai/campaign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      businessName: 'SpiceCraft Kitchen',
      category: 'restaurant',
      productName: 'Tandoori Combo',
      price: 500,
      discount: 20,
      language: 'hi',
    }),
  });
  assert.equal(hiRes.status, 200);
  assert.equal(hiRes.data.generated.language, 'hi');
  assert.equal(hiRes.data.generated.posterConfig.discountedPrice, 400);
});

test('Server-verified checkout & PhonePe DEMO MODE payment lifecycle', async () => {
  const loginCustomer = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'customer@veyorak.demo', password: 'Demo@123' }),
  });
  const token = loginCustomer.data.token;

  const checkoutRes = await api('/api/orders/checkout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      business_id: 2,
      items: [{ productId: 4, qty: 1 }],
      promo_code: 'WELCOME10',
      delivery_info: 'Table 4 Pickup',
    }),
  });
  assert.equal(checkoutRes.status, 201);
  assert.equal(checkoutRes.data.order.payment_status, 'PENDING');
  assert.equal(checkoutRes.data.order.promo_code, 'WELCOME10');
  assert.ok(checkoutRes.data.payment.checksum_preview.includes('###'));

  const failRes = await api('/api/payments/phonepe/verify-demo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ order_id: checkoutRes.data.order.id, outcome: 'FAILED' }),
  });
  assert.equal(failRes.status, 200);
  assert.equal(failRes.data.verified, false);
  assert.equal(failRes.data.order.payment_status, 'FAILED');

  const okRes = await api('/api/payments/phonepe/verify-demo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ order_id: checkoutRes.data.order.id, outcome: 'SUCCESS' }),
  });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.data.verified, true);
  assert.equal(okRes.data.order.payment_status, 'PAID');
});
