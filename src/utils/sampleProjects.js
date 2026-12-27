// src/utils/sampleProjects.js

export const SAMPLE_PROJECTS = [
  {
    id: 'ecommerce',
    label: 'Full-Stack App',
    badge: 'React + Node',
    desc: 'Auth, Products, Cart, Orders, API & DB — best for interview demos',
    code: `// --- File: client/src/App.jsx ---
import React from 'react';
import Navbar from './components/Navbar';
import ProductList from './components/ProductList';
import CartDrawer from './components/CartDrawer';
import { AuthProvider } from './context/AuthContext';
import { useCart } from './hooks/useCart';

export default function App() {
  const { items, addItem, checkout } = useCart();
  return (
    <AuthProvider>
      <Navbar cartCount={items.length} />
      <ProductList onAdd={addItem} />
      <CartDrawer items={items} onCheckout={checkout} />
    </AuthProvider>
  );
}

// --- File: client/src/components/Navbar.jsx ---
import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ cartCount }) {
  const { user, logout } = useAuth();
  return <nav>{user?.name} | Cart ({cartCount}) <button onClick={logout}>Logout</button></nav>;
}

// --- File: client/src/components/ProductList.jsx ---
import React, { useEffect, useState } from 'react';
import { fetchProducts } from '../services/api';

export default function ProductList({ onAdd }) {
  const [products, setProducts] = useState([]);
  useEffect(() => { fetchProducts().then(setProducts); }, []);
  return <div>{products.map(p => <button key={p.id} onClick={() => onAdd(p)}>{p.name}</button>)}</div>;
}

// --- File: client/src/components/CartDrawer.jsx ---
import React from 'react';
import { formatPrice } from '../utils/format';

export default function CartDrawer({ items, onCheckout }) {
  const total = items.reduce((sum, i) => sum + i.price, 0);
  return <aside>Total: {formatPrice(total)} <button onClick={onCheckout}>Checkout</button></aside>;
}

// --- File: client/src/context/AuthContext.jsx ---
import React, { createContext, useContext, useState } from 'react';
import { loginUser } from '../services/api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const login = async (creds) => setUser(await loginUser(creds));
  const logout = () => setUser(null);
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

// --- File: client/src/hooks/useCart.js ---
import { useState } from 'react';
import { createOrder } from '../services/api';

export function useCart() {
  const [items, setItems] = useState([]);
  const addItem = (item) => setItems(prev => [...prev, item]);
  const checkout = async () => createOrder({ items });
  return { items, addItem, checkout };
}

// --- File: client/src/services/api.js ---
export async function fetchProducts() {
  return fetch('/api/products').then(r => r.json());
}
export async function loginUser(body) {
  return fetch('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());
}
export async function createOrder(payload) {
  return fetch('/api/orders', { method: 'POST', body: JSON.stringify(payload) }).then(r => r.json());
}

// --- File: client/src/utils/format.js ---
export function formatPrice(amount) {
  return '$' + Number(amount || 0).toFixed(2);
}

// --- File: server/server.js ---
import express from 'express';
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';

const app = express();
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.listen(5000);

// --- File: server/routes/authRoutes.js ---
import { Router } from 'express';
import { User } from '../models/User';
import { verifyToken } from '../middleware/auth';

const router = Router();
router.post('/login', async (req, res) => res.json({ user: await User.findByEmail(req.body.email) }));
router.get('/me', verifyToken, (req, res) => res.json(req.user));
export default router;

// --- File: server/routes/productRoutes.js ---
import { Router } from 'express';
import { Product } from '../models/Product';

const router = Router();
router.get('/', async (req, res) => res.json(await Product.findAll()));
export default router;

// --- File: server/routes/orderRoutes.js ---
import { Router } from 'express';
import { verifyToken } from '../middleware/auth';
import { placeOrder } from '../services/orderService';

const router = Router();
router.post('/', verifyToken, async (req, res) => res.json(await placeOrder(req.user, req.body)));
export default router;

// --- File: server/middleware/auth.js ---
export function verifyToken(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

// --- File: server/services/orderService.js ---
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { chargePayment } from './paymentService';

export async function placeOrder(user, payload) {
  const stockOk = await Product.checkInventory(payload.items);
  if (!stockOk) throw new Error('Out of stock');
  const receipt = await chargePayment(user, payload.total);
  return Order.create({ userId: user.id, receipt, items: payload.items });
}

// --- File: server/services/paymentService.js ---
export async function chargePayment(user, amount) {
  return { status: 'paid', userId: user.id, amount };
}

// --- File: server/models/User.js ---
import { db } from '../config/database';
export class User {
  static findByEmail(email) { return db.query('SELECT * FROM users WHERE email = ?', [email]); }
}

// --- File: server/models/Product.js ---
import { db } from '../config/database';
export class Product {
  static findAll() { return db.query('SELECT * FROM products'); }
  static checkInventory(items) { return db.query('SELECT stock FROM products WHERE id IN (?)', [items]); }
}

// --- File: server/models/Order.js ---
import { db } from '../config/database';
export class Order {
  static create(data) { return db.query('INSERT INTO orders VALUES (?)', [data]); }
}

// --- File: server/config/database.js ---
export const db = {
  query(sql, params) { return Promise.resolve({ sql, params }); }
};`,
  },
  {
    id: 'react',
    label: 'React SPA',
    badge: 'JSX',
    desc: 'Components, hooks, pages, and state management',
    code: `// --- File: src/main.jsx ---
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

// --- File: src/App.jsx ---
import React from 'react';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import { useAuth } from './hooks/useAuth';

export default function App() {
  const { user, login, logout } = useAuth();
  return (
    <div className="app">
      <Header user={user} onLogout={logout} />
      <Dashboard user={user} onLogin={login} />
    </div>
  );
}

// --- File: src/components/Header.jsx ---
import React from 'react';
import ThemeToggle from './ThemeToggle';

export default function Header({ user, onLogout }) {
  return (
    <header>
      <h1>Analytics Hub</h1>
      <ThemeToggle />
      <span>{user ? user.name : 'Guest'}</span>
      {user && <button onClick={onLogout}>Logout</button>}
    </header>
  );
}

// --- File: src/components/ThemeToggle.jsx ---
import React from 'react';
export default function ThemeToggle() {
  return <button>Toggle Theme</button>;
}

// --- File: src/pages/Dashboard.jsx ---
import React from 'react';
import MetricCard from '../components/MetricCard';
import { useMetrics } from '../hooks/useMetrics';

export default function Dashboard({ user }) {
  const { stats, loading } = useMetrics(user?.id);
  if (loading) return <p>Loading...</p>;
  return stats.map(s => <MetricCard key={s.id} {...s} />);
}

// --- File: src/components/MetricCard.jsx ---
import React from 'react';
import { formatNumber } from '../utils/helpers';

export default function MetricCard({ label, value }) {
  return <div>{label}: {formatNumber(value)}</div>;
}

// --- File: src/hooks/useAuth.js ---
import { useState } from 'react';
export function useAuth() {
  const [user, setUser] = useState({ name: 'Vaibhavi', id: 1 });
  return { user, login: () => setUser({ name: 'Vaibhavi', id: 1 }), logout: () => setUser(null) };
}

// --- File: src/hooks/useMetrics.js ---
import { useState, useEffect } from 'react';
import { formatNumber } from '../utils/helpers';

export function useMetrics(userId) {
  const [stats, setStats] = useState([]);
  useEffect(() => {
    setStats([{ id: 1, label: 'Users', value: formatNumber(1240) }]);
  }, [userId]);
  return { stats, loading: false };
}

// --- File: src/utils/helpers.js ---
export function formatNumber(n) {
  return new Intl.NumberFormat().format(n);
}`,
  },
  {
    id: 'fastapi',
    label: 'Python API',
    badge: 'FastAPI',
    desc: 'Routers, services, Pydantic models & SQLite DB',
    code: `// --- File: app/main.py ---
from fastapi import FastAPI
from app.routes import users, auth, tasks
from app.core.database import connect_db

app = FastAPI(title="TaskFlow API")
connect_db()
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(tasks.router)

// --- File: app/routes/auth.py ---
from fastapi import APIRouter
from app.services.auth_service import authenticate_user, create_token
from app.models.user import UserLogin

router = APIRouter(prefix="/auth")

@router.post("/login")
def login(payload: UserLogin):
    user = authenticate_user(payload.email, payload.password)
    return {"token": create_token(user)}

// --- File: app/routes/users.py ---
from fastapi import APIRouter
from app.models.user import User
from app.core.database import get_session

router = APIRouter(prefix="/users")

@router.get("/")
def list_users():
    db = get_session()
    return db.query(User)

// --- File: app/routes/tasks.py ---
from fastapi import APIRouter
from app.services.task_service import create_task, list_tasks
from app.models.task import TaskCreate

router = APIRouter(prefix="/tasks")

@router.post("/")
def add_task(data: TaskCreate):
    return create_task(data)

@router.get("/")
def get_tasks():
    return list_tasks()

// --- File: app/services/auth_service.py ---
from app.models.user import User
from app.core.security import verify_password, sign_jwt

def authenticate_user(email: str, password: str):
    if verify_password(password, "hashed"):
        return User(id=1, email=email)
    return None

def create_token(user):
    return sign_jwt({"sub": user.email})

// --- File: app/services/task_service.py ---
from app.models.task import Task
from app.core.database import get_session

def create_task(data):
    db = get_session()
    return db.save(Task(title=data.title))

def list_tasks():
    db = get_session()
    return db.query(Task)

// --- File: app/models/user.py ---
class User:
    def __init__(self, id: int, email: str):
        self.id = id
        self.email = email

class UserLogin:
    email: str
    password: str

// --- File: app/models/task.py ---
class Task:
    def __init__(self, title: str, done: bool = False):
        self.title = title
        self.done = done

class TaskCreate:
    title: str

// --- File: app/core/security.py ---
def verify_password(raw: str, hashed: str) -> bool:
    return True

def sign_jwt(payload: dict) -> str:
    return "jwt.token.value"

// --- File: app/core/database.py ---
def connect_db():
    return {"status": "connected"}

def get_session():
    return {"query": lambda model: [], "save": lambda obj: obj}`,
  },
  {
    id: 'single-snippet',
    label: 'Single File Call Graph',
    badge: 'Snippet',
    desc: 'Paste just one file or function block to map internal call flow',
    code: `class PaymentProcessor {
  constructor(gateway, ledger) {
    this.gateway = gateway;
    this.ledger = ledger;
  }

  async checkout(cart, user) {
    const valid = validateCart(cart);
    if (!valid) throw new Error('Invalid cart');
    const total = calculateTotal(cart, user.discount);
    const tx = await chargeGateway(total, user.card);
    await recordTransaction(tx, user.id);
    sendReceiptEmail(user.email, tx);
    return tx;
  }
}

function validateCart(cart) {
  return Array.isArray(cart.items) && cart.items.length > 0;
}

function calculateTotal(cart, discount = 0) {
  const subtotal = cart.items.reduce((acc, item) => acc + item.price, 0);
  const tax = calculateTax(subtotal);
  return subtotal + tax - discount;
}

function calculateTax(amount) {
  return amount * 0.18;
}

async function chargeGateway(amount, card) {
  return { id: 'tx_101', amount, status: 'succeeded' };
}

async function recordTransaction(tx, userId) {
  return logAuditEvent('PAYMENT_RECORDED', { txId: tx.id, userId });
}

function sendReceiptEmail(email, tx) {
  return logAuditEvent('EMAIL_SENT', { email, txId: tx.id });
}

function logAuditEvent(type, payload) {
  return { type, payload, timestamp: Date.now() };
}`,
  },
]
