const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const { createClient } = require('@insforge/sdk');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize InsForge client
const insforge = createClient({
  baseUrl: process.env.INSFORGE_URL,
  anonKey: process.env.INSFORGE_ANON_KEY
});

// Middleware
app.use(cors());
app.use(express.json());

// Role-based middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
}

// Routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { employee_id, password } = req.body;

    if (!employee_id || !password) {
      return res.status(400).json({ error: 'Employee ID and password required' });
    }

    // Get user from database
    const { data: users, error } = await insforge.database
      .from('users')
      .select('*')
      .eq('employee_id', employee_id)
      .single();

    if (error || !users) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, users.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: users.id, 
        employee_id: users.employee_id, 
        name: users.name, 
        role: users.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: users.id,
        employee_id: users.employee_id,
        name: users.name,
        role: users.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// Dashboard routes
app.get('/api/dashboard/admin', authenticateToken, requireRole(['admin']), (req, res) => {
  res.json({ message: 'Admin dashboard' });
});

app.get('/api/dashboard/branch-manager', authenticateToken, requireRole(['branch_manager']), (req, res) => {
  res.json({ message: 'Branch Manager dashboard' });
});

app.get('/api/dashboard/employee', authenticateToken, requireRole(['employee']), (req, res) => {
  res.json({ message: 'Employee dashboard' });
});

app.get('/api/dashboard/secretary', authenticateToken, requireRole(['secretary']), (req, res) => {
  res.json({ message: 'Secretary dashboard' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
