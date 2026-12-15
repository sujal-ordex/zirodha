const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-rbac-secret-key";
process.env.JWT_EXPIRES_IN = "1h";

const { UsersModel } = require("../model/UsersModel");
const { HoldingsModel } = require("../model/HoldingsModel");
const { PositionsModel } = require("../model/PositionsModel");
const { OrdersModel } = require("../model/OrdersModel");
const { FundsModel } = require("../model/FundsModel");
const { app } = require("../index");
const { ROLES, PERMISSIONS } = require("../config/rbac");

function makeQuery(result) {
  const query = {
    _select: null,
    select(fields) {
      this._select = fields;
      return this;
    },
    sort() {
      return this;
    },
    session() {
      return this;
    },
    populate() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return query;
}

function filterByUser(store, query) {
  const docs = Array.from(store.values());
  if (query?.user) {
    return docs.filter((doc) => String(doc.user) === String(query.user));
  }
  return docs;
}

function extractTokenCookie(response) {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) return null;
  const match = setCookie.match(/token=([^;]+)/);
  return match ? match[1] : null;
}

describe("RBAC & Passport JWT Authorization", () => {
  let server;
  let baseUrl;

  const userStore = new Map();
  const orderStore = new Map();
  const holdingStore = new Map();
  const positionStore = new Map();
  const fundsStore = new Map();

  const originals = {};

  async function apiRequest(path, { method = "GET", body, cookie, bearer } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (cookie) headers["Cookie"] = `token=${cookie}`;
    if (bearer) headers["Authorization"] = `Bearer ${bearer}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    return { status: res.status, data, headers: res.headers };
  }

  before(async () => {
    originals.userSave = UsersModel.prototype.save;
    originals.userFindOne = UsersModel.findOne;
    originals.userFindById = UsersModel.findById;
    originals.userFind = UsersModel.find;
    originals.userFindByIdAndUpdate = UsersModel.findByIdAndUpdate;
    originals.holdingsFind = HoldingsModel.find;
    originals.holdingsFindOne = HoldingsModel.findOne;
    originals.holdingsFindByIdAndDelete = HoldingsModel.findByIdAndDelete;
    originals.holdingSave = HoldingsModel.prototype.save;
    originals.positionsFind = PositionsModel.find;
    originals.positionSave = PositionsModel.prototype.save;
    originals.ordersFind = OrdersModel.find;
    originals.ordersFindById = OrdersModel.findById;
    originals.orderSave = OrdersModel.prototype.save;
    originals.ordersFindByIdAndDelete = OrdersModel.findByIdAndDelete;
    originals.fundsFindOne = FundsModel.findOne;
    originals.fundsSave = FundsModel.prototype.save;

    UsersModel.prototype.save = async function () {
      await this.validate();
      userStore.set(String(this._id), this);
      return this;
    };

    UsersModel.findOne = (query) => {
      let found = null;
      const orClauses = query?.$or || [query];
      for (const user of userStore.values()) {
        for (const clause of orClauses) {
          if (clause?.email && user.email === clause.email) {
            found = user;
            break;
          }
        }
        if (found) break;
      }
      return makeQuery(found);
    };

    UsersModel.findById = (id) => {
      const found = userStore.get(String(id)) || null;
      return makeQuery(found);
    };

    UsersModel.find = () => {
      return makeQuery(Array.from(userStore.values()));
    };

    UsersModel.findByIdAndUpdate = (id, update) => {
      const found = userStore.get(String(id)) || null;
      if (found && update?.role !== undefined) {
        found.role = update.role;
      }
      return makeQuery(found);
    };

    HoldingsModel.find = (query) => makeQuery(filterByUser(holdingStore, query));
    HoldingsModel.findOne = (query) => {
      const docs = Array.from(holdingStore.values());
      const found =
        docs.find(
          (doc) =>
            (!query?.user || String(doc.user) === String(query.user)) &&
            (!query?.name || doc.name === query.name)
        ) || null;
      return makeQuery(found);
    };
    HoldingsModel.findByIdAndDelete = (id) => {
      const key = String(id);
      const found = holdingStore.get(key) || null;
      if (found) holdingStore.delete(key);
      return makeQuery(found);
    };
    HoldingsModel.prototype.save = async function () {
      await this.validate();
      holdingStore.set(String(this._id), this);
      return this;
    };

    PositionsModel.find = (query) => makeQuery(filterByUser(positionStore, query));
    PositionsModel.prototype.save = async function () {
      await this.validate();
      positionStore.set(String(this._id), this);
      return this;
    };

    OrdersModel.find = (query) => makeQuery(filterByUser(orderStore, query));
    OrdersModel.findById = (id) => makeQuery(orderStore.get(String(id)) || null);
    OrdersModel.prototype.save = async function () {
      await this.validate();
      orderStore.set(String(this._id), this);
      return this;
    };
    OrdersModel.findByIdAndDelete = (id) => {
      const key = String(id);
      const found = orderStore.get(key) || null;
      if (found) orderStore.delete(key);
      return makeQuery(found);
    };

    FundsModel.findOne = (query) => {
      const found = query?.user ? fundsStore.get(String(query.user)) || null : null;
      return makeQuery(found);
    };
    FundsModel.prototype.save = async function () {
      await this.validate();
      fundsStore.set(String(this.user), this);
      return this;
    };

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    UsersModel.prototype.save = originals.userSave;
    UsersModel.findOne = originals.userFindOne;
    UsersModel.findById = originals.userFindById;
    UsersModel.find = originals.userFind;
    UsersModel.findByIdAndUpdate = originals.userFindByIdAndUpdate;
    HoldingsModel.find = originals.holdingsFind;
    HoldingsModel.findOne = originals.holdingsFindOne;
    HoldingsModel.findByIdAndDelete = originals.holdingsFindByIdAndDelete;
    HoldingsModel.prototype.save = originals.holdingSave;
    PositionsModel.find = originals.positionsFind;
    PositionsModel.prototype.save = originals.positionSave;
    OrdersModel.find = originals.ordersFind;
    OrdersModel.findById = originals.ordersFindById;
    OrdersModel.prototype.save = originals.orderSave;
    OrdersModel.findByIdAndDelete = originals.ordersFindByIdAndDelete;
    FundsModel.findOne = originals.fundsFindOne;
    FundsModel.prototype.save = originals.fundsSave;

    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    userStore.clear();
    orderStore.clear();
    holdingStore.clear();
    positionStore.clear();
    fundsStore.clear();
  });

  async function seedUser({ username, email, password, role = ROLES.USER }) {
    const doc = new UsersModel({ username, email, role });
    return await UsersModel.register(doc, password);
  }

  async function seedFunds(userId, amount = 100000) {
    const doc = new FundsModel({
      user: userId,
      availableBalance: amount,
      usedMargin: 0,
      openingBalance: amount,
      totalPayin: amount,
      totalPayout: 0,
    });
    return await doc.save();
  }

  it("enforces role schema defaults, enum validation, and user references", async () => {
    const defaultUser = new UsersModel({
      username: "alice",
      email: "alice@example.com",
    });
    assert.equal(defaultUser.role, ROLES.USER);
    await defaultUser.validate();

    const invalidUser = new UsersModel({
      username: "mallory",
      email: "mallory@example.com",
      role: "superadmin",
    });
    await assert.rejects(invalidUser.validate(), (err) => Boolean(err?.errors?.role));

    const orphanOrder = new OrdersModel({ name: "INFY", qty: 1, price: 1500, mode: "BUY" });
    await assert.rejects(orphanOrder.validate(), (err) => Boolean(err?.errors?.user));

    const orphanHolding = new HoldingsModel({ name: "INFY", qty: 1, avg: 1400, price: 1500 });
    await assert.rejects(orphanHolding.validate(), (err) => Boolean(err?.errors?.user));
  });

  it("ignores client-supplied ADMIN role on signup and forces default user role", async () => {
    const res = await apiRequest("/auth/signup", {
      method: "POST",
      body: {
        username: "attacker",
        email: "attacker@example.com",
        password: "password123",
        role: "admin",
        permissions: ["users:manage"],
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, ROLES.USER);
    assert.deepEqual(res.data.user.permissions, [
      PERMISSIONS.PORTFOLIO_READ,
      PERMISSIONS.ORDERS_READ,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_DELETE,
      PERMISSIONS.FUNDS_READ,
      PERMISSIONS.FUNDS_MANAGE,
    ]);
    assert.ok(extractTokenCookie(res));

    const stored = userStore.get(String(res.data.user.id));
    assert.equal(stored.role, ROLES.USER);
  });

  it("supports login, JWT cookie, Bearer token, and logout", async () => {
    await seedUser({
      username: "trader1",
      email: "trader1@example.com",
      password: "secret123",
      role: ROLES.USER,
    });

    const badLogin = await apiRequest("/auth/login", {
      method: "POST",
      body: { email: "trader1@example.com", password: "wrongpassword" },
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await apiRequest("/auth/login", {
      method: "POST",
      body: { email: "trader1@example.com", password: "secret123" },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.role, ROLES.USER);

    const cookieToken = extractTokenCookie(loginRes);
    assert.ok(cookieToken);

    const meCookie = await apiRequest("/auth/me", { cookie: cookieToken });
    assert.equal(meCookie.status, 200);
    assert.equal(meCookie.data.user.email, "trader1@example.com");
    assert.equal(meCookie.data.user.role, ROLES.USER);

    const meBearer = await apiRequest("/auth/me", { bearer: cookieToken });
    assert.equal(meBearer.status, 200);
    assert.equal(meBearer.data.user.email, "trader1@example.com");

    const logoutRes = await apiRequest("/auth/logout", { method: "POST" });
    assert.equal(logoutRes.status, 200);
    assert.match(logoutRes.headers.get("set-cookie") || "", /token=;/);
  });

  it("returns 401 for unauthenticated requests, invalid tokens, and expired tokens", async () => {
    const user = await seedUser({
      username: "trader2",
      email: "trader2@example.com",
      password: "secret123",
    });

    const protectedPaths = [
      { method: "GET", path: "/auth/me" },
      { method: "GET", path: "/allHoldings" },
      { method: "GET", path: "/allPositions" },
      { method: "GET", path: "/allOrders" },
      { method: "POST", path: "/addOrder" },
      { method: "GET", path: "/admin/users" },
    ];

    for (const ep of protectedPaths) {
      const unauth = await apiRequest(ep.path, { method: ep.method });
      assert.equal(unauth.status, 401, `${ep.method} ${ep.path} should return 401`);
    }

    const malformed = await apiRequest("/allHoldings", { bearer: "not-a-valid-jwt" });
    assert.equal(malformed.status, 401);

    const wrongSecret = jwt.sign(
      { id: user._id, email: user.email, role: ROLES.ADMIN },
      "wrong-secret",
      { expiresIn: "1h" }
    );
    const wrongSecretRes = await apiRequest("/allHoldings", { bearer: wrongSecret });
    assert.equal(wrongSecretRes.status, 401);

    const expiredToken = jwt.sign(
      { id: user._id, email: user.email, role: ROLES.USER },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await apiRequest("/allHoldings", { bearer: expiredToken });
    assert.equal(expiredRes.status, 401);

    const missingUserToken = jwt.sign(
      { id: new mongoose.Types.ObjectId(), email: "ghost@example.com" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const ghostRes = await apiRequest("/allHoldings", { bearer: missingUserToken });
    assert.equal(ghostRes.status, 401);
  });

  it("enforces viewer vs user vs admin RBAC and ignores forged JWT role claims", async () => {
    const viewer = await seedUser({
      username: "viewer1",
      email: "viewer1@example.com",
      password: "secret123",
      role: ROLES.VIEWER,
    });
    const user = await seedUser({
      username: "user1",
      email: "user1@example.com",
      password: "secret123",
      role: ROLES.USER,
    });
    const admin = await seedUser({
      username: "admin1",
      email: "admin1@example.com",
      password: "secret123",
      role: ROLES.ADMIN,
    });

    const viewerToken = jwt.sign({ id: viewer._id, email: viewer.email }, process.env.JWT_SECRET, { expiresIn: "1h" });
    // Forged JWT payload claiming admin role for a regular user: DB role must still win!
    const forgedUserToken = jwt.sign(
      { id: user._id, email: user.email, role: ROLES.ADMIN },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const adminToken = jwt.sign({ id: admin._id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: "1h" });

    // Viewer can read own portfolio & orders, but gets 403 on write/delete/admin endpoints
    assert.equal((await apiRequest("/allHoldings", { bearer: viewerToken })).status, 200);
    assert.equal((await apiRequest("/allPositions", { bearer: viewerToken })).status, 200);
    assert.equal((await apiRequest("/allOrders", { bearer: viewerToken })).status, 200);
    assert.equal(
      (await apiRequest("/addOrder", {
        method: "POST",
        bearer: viewerToken,
        body: { name: "INFY", qty: 1, price: 1500, mode: "BUY" },
      })).status,
      403
    );
    assert.equal((await apiRequest("/admin/users", { bearer: viewerToken })).status, 403);

    // Regular user can place orders, but gets 403 on admin endpoints even with forged role in JWT
    await seedFunds(user._id, 50000);
    const createOrderRes = await apiRequest("/addOrder", {
      method: "POST",
      bearer: forgedUserToken,
      body: { name: "TCS", qty: 2, price: 3200, mode: "BUY" },
    });
    assert.equal(createOrderRes.status, 201);
    assert.equal(String(createOrderRes.data.order.user), String(user._id));
    const orderId = createOrderRes.data.order._id;

    // Viewer cannot delete even if order ID exists
    assert.equal(
      (await apiRequest(`/orders/${orderId}`, { method: "DELETE", bearer: viewerToken })).status,
      403
    );

    assert.equal((await apiRequest("/admin/users", { bearer: forgedUserToken })).status, 403);
    assert.equal(
      (await apiRequest(`/admin/users/${user._id}/role`, {
        method: "PATCH",
        bearer: forgedUserToken,
        body: { role: ROLES.ADMIN },
      })).status,
      403
    );

    // Admin can list users, manage roles, and delete any user's order
    const listUsersRes = await apiRequest("/admin/users", { bearer: adminToken });
    assert.equal(listUsersRes.status, 200);
    assert.equal(listUsersRes.data.users.length, 3);
    assert.equal(listUsersRes.data.users[0].hash, undefined);
    assert.equal(listUsersRes.data.users[0].salt, undefined);

    const promoteRes = await apiRequest(`/admin/users/${user._id}/role`, {
      method: "PATCH",
      bearer: adminToken,
      body: { role: ROLES.ADMIN },
    });
    assert.equal(promoteRes.status, 200);
    assert.equal(promoteRes.data.user.role, ROLES.ADMIN);

    const selfDemoteRes = await apiRequest(`/admin/users/${admin._id}/role`, {
      method: "PATCH",
      bearer: adminToken,
      body: { role: ROLES.USER },
    });
    assert.equal(selfDemoteRes.status, 400);

    const invalidRoleRes = await apiRequest(`/admin/users/${viewer._id}/role`, {
      method: "PATCH",
      bearer: adminToken,
      body: { role: "root" },
    });
    assert.equal(invalidRoleRes.status, 400);

    const deleteOrderRes = await apiRequest(`/orders/${orderId}`, {
      method: "DELETE",
      bearer: adminToken,
    });
    assert.equal(deleteOrderRes.status, 200);
  });

  it("isolates orders, holdings, and positions per user and enforces ownership authorization", async () => {
    const alice = await seedUser({
      username: "alice",
      email: "alice@example.com",
      password: "secret123",
      role: ROLES.USER,
    });
    const bob = await seedUser({
      username: "bob",
      email: "bob@example.com",
      password: "secret123",
      role: ROLES.USER,
    });
    const admin = await seedUser({
      username: "boss",
      email: "boss@example.com",
      password: "secret123",
      role: ROLES.ADMIN,
    });

    const aliceToken = jwt.sign({ id: alice._id, email: alice.email }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const bobToken = jwt.sign({ id: bob._id, email: bob.email }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const adminToken = jwt.sign({ id: admin._id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: "1h" });

    await seedFunds(alice._id, 50000);
    await seedFunds(bob._id, 50000);

    // Admin assigns holdings and positions separately to Alice and Bob
    assert.equal(
      (await apiRequest("/admin/holdings", {
        method: "POST",
        bearer: adminToken,
        body: { userId: alice._id, name: "INFY", qty: 5, avg: 1400, price: 1550, net: "+10%", day: "+1%" },
      })).status,
      201
    );
    assert.equal(
      (await apiRequest("/admin/holdings", {
        method: "POST",
        bearer: adminToken,
        body: { userId: bob._id, name: "RELIANCE", qty: 2, avg: 2200, price: 2300, net: "+4%", day: "+0.5%" },
      })).status,
      201
    );
    assert.equal(
      (await apiRequest("/admin/positions", {
        method: "POST",
        bearer: adminToken,
        body: { userId: alice._id, product: "CNC", name: "TCS", qty: 1, avg: 3000, price: 3100, net: "+3%", day: "+0.2%", isLoss: false },
      })).status,
      201
    );

    // Non-admin cannot assign holdings/positions
    assert.equal(
      (await apiRequest("/admin/holdings", {
        method: "POST",
        bearer: aliceToken,
        body: { userId: alice._id, name: "HACK", qty: 1, avg: 1, price: 1 },
      })).status,
      403
    );

    // Alice places an order while attempting to spoof `user: bob._id` in req.body
    const aliceOrderRes = await apiRequest("/addOrder", {
      method: "POST",
      bearer: aliceToken,
      body: { user: bob._id, name: "INFY", qty: 3, price: 1550, mode: "BUY" },
    });
    assert.equal(aliceOrderRes.status, 201);
    assert.equal(String(aliceOrderRes.data.order.user), String(alice._id));
    const aliceOrderId = aliceOrderRes.data.order._id;

    // Bob buys RELIANCE first so he holds 1 unit before selling
    await apiRequest("/addOrder", {
      method: "POST",
      bearer: bobToken,
      body: { name: "RELIANCE", qty: 1, price: 2300, mode: "BUY" },
    });

    const bobOrderRes = await apiRequest("/addOrder", {
      method: "POST",
      bearer: bobToken,
      body: { name: "RELIANCE", qty: 1, price: 2300, mode: "SELL" },
    });
    assert.equal(bobOrderRes.status, 201);
    const bobOrderId = bobOrderRes.data.order._id;

    // Each user only sees their own holdings, positions, and orders
    // (Alice also received INFY holding from her BUY order above)
    const aliceHoldings = await apiRequest("/allHoldings", { bearer: aliceToken });
    assert.equal(aliceHoldings.status, 200);
    assert.equal(aliceHoldings.data.length, 1);
    assert.equal(aliceHoldings.data[0].name, "INFY");
    assert.equal(aliceHoldings.data[0].qty, 8);

    const bobHoldings = await apiRequest("/allHoldings", { bearer: bobToken });
    assert.equal(bobHoldings.status, 200);
    // Bob sold his 1 bought RELIANCE unit, leaving his admin-assigned 2 RELIANCE units
    assert.equal(bobHoldings.data.length, 1);
    assert.equal(bobHoldings.data[0].name, "RELIANCE");
    assert.equal(bobHoldings.data[0].qty, 2);

    const bobPositions = await apiRequest("/allPositions", { bearer: bobToken });
    assert.equal(bobPositions.status, 200);
    assert.equal(bobPositions.data.length, 0);

    const aliceOrders = await apiRequest("/allOrders", { bearer: aliceToken });
    assert.equal(aliceOrders.status, 200);
    assert.equal(aliceOrders.data.length, 1);
    assert.equal(aliceOrders.data[0]._id, aliceOrderId);

    // Cross-user direct access or deletion is denied with 403
    assert.equal((await apiRequest(`/orders/${aliceOrderId}`, { bearer: bobToken })).status, 403);
    assert.equal(
      (await apiRequest(`/orders/${aliceOrderId}`, { method: "DELETE", bearer: bobToken })).status,
      403
    );

    // Owner can view and delete their own order
    assert.equal((await apiRequest(`/orders/${aliceOrderId}`, { bearer: aliceToken })).status, 200);
    assert.equal(
      (await apiRequest(`/orders/${aliceOrderId}`, { method: "DELETE", bearer: aliceToken })).status,
      200
    );

    // Admin can see all users' records or filter by userId, and can inspect Bob's order
    const adminOrders = await apiRequest("/allOrders", { bearer: adminToken });
    assert.equal(adminOrders.status, 200);
    assert.equal(adminOrders.data.length, 2);
    assert.ok(adminOrders.data.some((o) => o._id === bobOrderId));

    const adminAliceHoldings = await apiRequest(`/allHoldings?userId=${alice._id}`, {
      bearer: adminToken,
    });
    assert.equal(adminAliceHoldings.status, 200);
    assert.equal(adminAliceHoldings.data.length, 1);
    assert.equal(adminAliceHoldings.data[0].name, "INFY");
  });

  it("validates order price/amount, quantity, mode, and sell holdings on backend", async () => {
    const trader = await seedUser({
      username: "validtrader",
      email: "validtrader@example.com",
      password: "secret123",
      role: ROLES.USER,
    });
    const token = jwt.sign(
      { id: trader._id, email: trader.email },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const invalidPayloads = [
      { name: "INFY", qty: 1, price: 0, mode: "BUY" },
      { name: "INFY", qty: 1, price: -100, mode: "BUY" },
      { name: "INFY", qty: 0, price: 1500, mode: "BUY" },
      { name: "INFY", qty: -2, price: 1500, mode: "BUY" },
      { name: "INFY", qty: 1.5, price: 1500, mode: "BUY" },
      { name: "INFY", qty: 1, price: 1500, mode: "HOLD" },
      { name: "   ", qty: 1, price: 1500, mode: "BUY" },
    ];

    for (const payload of invalidPayloads) {
      const res = await apiRequest("/addOrder", {
        method: "POST",
        bearer: token,
        body: payload,
      });
      assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(payload)}`);
    }

    // Cannot sell shares not held
    const sellEmpty = await apiRequest("/addOrder", {
      method: "POST",
      bearer: token,
      body: { name: "INFY", qty: 1, price: 1500, mode: "SELL" },
    });
    assert.equal(sellEmpty.status, 400);

    // Cannot buy when account balance is 0 (InsufficientFundsError)
    const buyNoFunds = await apiRequest("/addOrder", {
      method: "POST",
      bearer: token,
      body: { name: "INFY", qty: 2, price: 1000, mode: "BUY" },
    });
    assert.equal(buyNoFunds.status, 400);
    assert.equal(buyNoFunds.data.code, "INSUFFICIENT_FUNDS");
    assert.equal(buyNoFunds.data.requiredAmount, 2000);
    assert.equal(buyNoFunds.data.availableBalance, 0);

    // Add ₹5000 funds and verify BUY deducts and SELL credits back
    const addFundsRes = await apiRequest("/funds/add", {
      method: "POST",
      bearer: token,
      body: { amount: 5000, paymentMethod: "upi" },
    });
    assert.equal(addFundsRes.status, 200);
    assert.equal(addFundsRes.data.funds.availableBalance, 5000);

    // Valid BUY creates holding with exact price & qty and deducts balance
    const buy1 = await apiRequest("/addOrder", {
      method: "POST",
      bearer: token,
      body: { name: "INFY", qty: 2, price: 1000, mode: "BUY" },
    });
    assert.equal(buy1.status, 201);
    assert.equal(buy1.data.funds.availableBalance, 3000);
    assert.equal(buy1.data.funds.usedMargin, 2000);

    const buy2 = await apiRequest("/addOrder", {
      method: "POST",
      bearer: token,
      body: { name: "INFY", qty: 2, price: 1200, mode: "BUY" },
    });
    assert.equal(buy2.status, 201);
    assert.equal(buy2.data.funds.availableBalance, 600);

    // Next BUY exceeding remaining ₹600 balance throws InsufficientFundsError
    const buyOverBalance = await apiRequest("/addOrder", {
      method: "POST",
      bearer: token,
      body: { name: "INFY", qty: 1, price: 1000, mode: "BUY" },
    });
    assert.equal(buyOverBalance.status, 400);
    assert.equal(buyOverBalance.data.code, "INSUFFICIENT_FUNDS");
    assert.equal(buyOverBalance.data.availableBalance, 600);

    const holdingsAfterBuy = await apiRequest("/allHoldings", { bearer: token });
    assert.equal(holdingsAfterBuy.status, 200);
    assert.equal(holdingsAfterBuy.data.length, 1);
    assert.equal(holdingsAfterBuy.data[0].qty, 4);
    assert.equal(holdingsAfterBuy.data[0].avg, 1100);
    assert.equal(holdingsAfterBuy.data[0].price, 1200);

    // Selling all 4 removes the holding and credits ₹4800 back
    const sellAll = await apiRequest("/addOrder", {
      method: "POST",
      bearer: token,
      body: { name: "INFY", qty: 4, price: 1200, mode: "SELL" },
    });
    assert.equal(sellAll.status, 201);
    assert.equal(sellAll.data.funds.availableBalance, 5400);

    const holdingsAfterSell = await apiRequest("/allHoldings", { bearer: token });
    assert.equal(holdingsAfterSell.status, 200);
    assert.equal(holdingsAfterSell.data.length, 0);
  });

  it("manages funds, validates deposits/withdrawals, and enforces RBAC on /funds", async () => {
    const viewer = await seedUser({
      username: "fundsviewer",
      email: "fundsviewer@example.com",
      password: "secret123",
      role: ROLES.VIEWER,
    });
    const user = await seedUser({
      username: "fundsuser",
      email: "fundsuser@example.com",
      password: "secret123",
      role: ROLES.USER,
    });

    const viewerToken = jwt.sign(
      { id: viewer._id, email: viewer.email },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const userToken = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    assert.equal((await apiRequest("/funds")).status, 401);

    // New user starts with zero balance
    const initialFunds = await apiRequest("/funds", { bearer: userToken });
    assert.equal(initialFunds.status, 200);
    assert.equal(initialFunds.data.funds.availableBalance, 0);
    assert.equal(initialFunds.data.funds.totalPayin, 0);

    // Viewer can read funds, but cannot add/withdraw (403)
    assert.equal((await apiRequest("/funds", { bearer: viewerToken })).status, 200);
    assert.equal(
      (await apiRequest("/funds/add", {
        method: "POST",
        bearer: viewerToken,
        body: { amount: 1000 },
      })).status,
      403
    );

    // Invalid deposit amount rejected
    assert.equal(
      (await apiRequest("/funds/add", {
        method: "POST",
        bearer: userToken,
        body: { amount: 0 },
      })).status,
      400
    );

    // Razorpay placeholder returns 501
    const razorpayRes = await apiRequest("/funds/add", {
      method: "POST",
      bearer: userToken,
      body: { amount: 1000, paymentMethod: "razorpay" },
    });
    assert.equal(razorpayRes.status, 501);
    assert.equal(razorpayRes.data.code, "PAYMENT_METHOD_UNAVAILABLE");

    // Deposit succeeds
    const depositRes = await apiRequest("/funds/add", {
      method: "POST",
      bearer: userToken,
      body: { amount: 2500.5, paymentMethod: "upi" },
    });
    assert.equal(depositRes.status, 200);
    assert.equal(depositRes.data.funds.availableBalance, 2500.5);
    assert.equal(depositRes.data.funds.totalPayin, 2500.5);

    // Withdraw exceeding balance throws InsufficientFundsError
    const overWithdraw = await apiRequest("/funds/withdraw", {
      method: "POST",
      bearer: userToken,
      body: { amount: 3000 },
    });
    assert.equal(overWithdraw.status, 400);
    assert.equal(overWithdraw.data.code, "INSUFFICIENT_FUNDS");
    assert.equal(overWithdraw.data.availableBalance, 2500.5);

    // Valid withdrawal succeeds
    const withdrawRes = await apiRequest("/funds/withdraw", {
      method: "POST",
      bearer: userToken,
      body: { amount: 500.5 },
    });
    assert.equal(withdrawRes.status, 200);
    assert.equal(withdrawRes.data.funds.availableBalance, 2000);
    assert.equal(withdrawRes.data.funds.totalPayout, 500.5);
  });
});
