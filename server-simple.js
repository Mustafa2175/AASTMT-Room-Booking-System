const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory database for bookings
let bookings = [
  // Initial mock data
  {
    id: 1008,
    user_id: 3,
    requester_name: 'Employee User',
    room_name: 'Room C301',
    room_id: 3,
    date: '2026-04-22',
    slot_id: 1,
    time_slot_label: 'Morning Slot',
    booking_type: 'exceptional',
    purpose: 'Weekly team sync',
    status: 'confirmed',
    approved_by: 'Admin User',
    approved_at: '2026-04-22T09:00:00Z',
    created_at: '2026-04-21T10:30:00Z'
  },
  {
    id: 1009,
    user_id: 3,
    requester_name: 'Employee User',
    room_name: 'Room A101',
    room_id: 1,
    date: '2026-04-20',
    slot_id: 3,
    time_slot_label: 'Afternoon Slot',
    booking_type: 'exceptional',
    purpose: 'Client presentation',
    status: 'rejected',
    rejection_reason: 'Room already booked for maintenance',
    alternative_suggestion: 'Try Room B201 instead',
    rejected_by: 'Admin User',
    rejected_at: '2026-04-20T14:00:00Z',
    created_at: '2026-04-20T11:15:00Z'
  }
];

let bookingIdCounter = 1010;

// Mock users database
const users = [
  {
    id: 1,
    name: 'Admin User',
    employee_id: 'ADMIN001',
    password_hash: '$2b$10$FI.EEgF00ZNZsYEShu5Z8eAkDX9sEIMJEKRYxZkWa9Q1vv1jaXM3W',
    role: 'admin'
  },
  {
    id: 2,
    name: 'Branch Manager',
    employee_id: 'BM001',
    password_hash: '$2b$10$alCibYib9Nod9btpWOit6uaxy5G76s.ck0JsG8vXIDNR4sPWgmLeG',
    role: 'branch_manager'
  },
  {
    id: 3,
    name: 'Employee User',
    employee_id: 'EMP001',
    password_hash: '$2b$10$medoOgYmLeM0TcDkwhgERuxItSA9eu27WvD.UDEUwAqylr7sOUIke',
    role: 'employee'
  },
  {
    id: 4,
    name: 'Secretary User',
    employee_id: 'SEC001',
    password_hash: '$2b$10$X97e2QV.a8NJpoGYsKaQoeubKDuXkMoGi9ixSd4/Iy2SRXAd1hVIe',
    role: 'secretary'
  }
];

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

    // Find user in mock database
    const user = users.find(u => u.employee_id === employee_id);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user.id, 
        employee_id: user.employee_id, 
        name: user.name, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        employee_id: user.employee_id,
        name: user.name,
        role: user.role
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

// Configuration Management Routes (Admin only)
// Rooms
app.get('/api/rooms', authenticateToken, requireRole(['admin', 'employee', 'secretary']), (req, res) => {
  res.json([
    { id: 1, name: 'Room A101', type: 'lecture' },
    { id: 2, name: 'Room B201', type: 'multipurpose' },
    { id: 3, name: 'Room C301', type: 'lecture' },
    { id: 4, name: 'Room D401', type: 'multipurpose' }
  ]);
});

app.post('/api/rooms', authenticateToken, requireRole(['admin']), (req, res) => {
  const { name, type } = req.body;
  if (!name || !type || !['lecture', 'multipurpose'].includes(type)) {
    return res.status(400).json({ error: 'Invalid room data' });
  }
  
  // Mock room creation
  const newRoom = { id: Date.now(), name, type };
  res.json(newRoom);
});

app.put('/api/rooms/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const { name, type } = req.body;
  const { id } = req.params;
  
  // Mock room update
  res.json({ id: parseInt(id), name, type });
});

app.delete('/api/rooms/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const { id } = req.params;
  
  // Mock room deletion
  res.json({ message: 'Room deleted successfully' });
});

// Time Slots
app.get('/api/time-slots', authenticateToken, requireRole(['admin', 'employee', 'secretary']), (req, res) => {
  res.json([
    { id: 1, label: 'Morning Slot', start_time: '09:00:00', end_time: '10:30:00' },
    { id: 2, label: 'Late Morning Slot', start_time: '11:00:00', end_time: '12:30:00' },
    { id: 3, label: 'Afternoon Slot', start_time: '14:00:00', end_time: '15:30:00' },
    { id: 4, label: 'Late Afternoon Slot', start_time: '16:00:00', end_time: '17:30:00' }
  ]);
});

app.post('/api/time-slots', authenticateToken, requireRole(['admin']), (req, res) => {
  const { label, start_time, end_time } = req.body;
  if (!label || !start_time || !end_time) {
    return res.status(400).json({ error: 'Invalid time slot data' });
  }
  
  // Mock time slot creation
  const newTimeSlot = { id: Date.now(), label, start_time, end_time };
  res.json(newTimeSlot);
});

app.put('/api/time-slots/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const { label, start_time, end_time } = req.body;
  const { id } = req.params;
  
  // Mock time slot update
  res.json({ id: parseInt(id), label, start_time, end_time });
});

app.delete('/api/time-slots/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const { id } = req.params;
  
  // Mock time slot deletion
  res.json({ message: 'Time slot deleted successfully' });
});

// Fixed Schedule
app.get('/api/fixed-schedules', authenticateToken, requireRole(['admin']), (req, res) => {
  res.json([
    { 
      id: 1, 
      room_name: 'Room A101', 
      time_slot_label: 'Morning Slot', 
      day_of_week: 1, 
      weeks_created: 16,
      room_id: 1,
      time_slot_id: 1
    },
    { 
      id: 2, 
      room_name: 'Room B201', 
      time_slot_label: 'Afternoon Slot', 
      day_of_week: 3, 
      weeks_created: 16,
      room_id: 2,
      time_slot_id: 3
    }
  ]);
});

app.post('/api/fixed-schedules', authenticateToken, requireRole(['admin']), (req, res) => {
  const { room_id, time_slot_id, day_of_week } = req.body;
  if (!room_id || !time_slot_id || !day_of_week) {
    return res.status(400).json({ error: 'Invalid fixed schedule data' });
  }
  
  // Mock fixed schedule creation
  // In real implementation, this would create 16 booking records
  const newSchedule = { 
    id: Date.now(), 
    room_id: parseInt(room_id), 
    time_slot_id: parseInt(time_slot_id), 
    day_of_week: parseInt(day_of_week),
    weeks_created: 16
  };
  
  res.json(newSchedule);
});

app.delete('/api/fixed-schedules/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const { id } = req.params;
  
  // Mock fixed schedule deletion
  // In real implementation, this would delete all 16 booking records
  res.json({ message: 'Fixed schedule deleted successfully' });
});

// Booking endpoints
app.get('/api/bookings/check-conflict', authenticateToken, (req, res) => {
  const { room_id, date, slot_id } = req.query;
  
  if (!room_id || !date || !slot_id) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }
  
  // Mock conflict check - simulate that some slots are already booked
  const mockBookedSlots = [
    { room_id: '1', date: '2026-04-22', slot_id: '1' }, // Room A101, Morning Slot
    { room_id: '2', date: '2026-04-23', slot_id: '3' }, // Room B201, Afternoon Slot
  ];
  
  const hasConflict = mockBookedSlots.some(booking => 
    booking.room_id === room_id && 
    booking.date === date && 
    booking.slot_id === slot_id
  );
  
  res.json({ hasConflict });
});


// Approval workflow endpoints
app.get('/api/bookings/pending', authenticateToken, requireRole(['admin']), (req, res) => {
  const pendingBookings = bookings.filter(booking => booking.status === 'pending');
  console.log('Admin pending bookings:', pendingBookings.length);
  res.json(pendingBookings);
});

app.get('/api/bookings/multipurpose-pending', authenticateToken, requireRole(['branch_manager']), (req, res) => {
  const mpPendingBookings = bookings.filter(booking => 
    booking.status === 'pending' && booking.booking_type === 'multipurpose'
  );
  console.log('Branch Manager MP pending bookings:', mpPendingBookings.length);
  res.json(mpPendingBookings);
});

app.get('/api/bookings/confirmed', authenticateToken, requireRole(['admin']), (req, res) => {
  const confirmedBookings = bookings.filter(booking => booking.status === 'confirmed');
  console.log('Admin confirmed bookings:', confirmedBookings.length);
  res.json(confirmedBookings);
});

app.get('/api/bookings/branch-manager-history', authenticateToken, requireRole(['branch_manager']), (req, res) => {
  // Mock decision history for Branch Manager
  const mockHistory = [
    {
      id: 1005,
      requester_name: 'Secretary User',
      room_name: 'Room B201',
      date: '2026-04-20',
      slot_id: 2,
      time_slot_label: 'Late Morning Slot',
      booking_type: 'multipurpose',
      purpose: 'Monthly department meeting',
      status: 'confirmed',
      decision_date: '2026-04-20T10:30:00Z',
      approved_by: 'Branch Manager'
    },
    {
      id: 1006,
      requester_name: 'Admin User',
      room_name: 'Room D401',
      date: '2026-04-19',
      slot_id: 3,
      time_slot_label: 'Afternoon Slot',
      booking_type: 'multipurpose',
      purpose: 'Training session',
      status: 'rejected',
      decision_date: '2026-04-19T14:00:00Z',
      rejection_reason: 'Room already booked for maintenance',
      approved_by: 'Branch Manager'
    }
  ];
  
  res.json(mockHistory);
});



app.post('/api/bookings/:id/forward', authenticateToken, requireRole(['admin']), (req, res) => {
  const { id } = req.params;
  
  res.json({
    message: 'Booking forwarded to Branch Manager successfully',
    booking_id: parseInt(id),
    forwarded_by: req.user.name,
    forwarded_at: new Date().toISOString()
  });
});


app.post('/api/bookings/:id/cancel', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  
  // In real implementation, verify that the user owns this booking
  // For now, we'll mock this verification
  
  res.json({
    message: 'Booking request cancelled successfully',
    booking_id: parseInt(id),
    cancelled_by: req.user.name,
    status: 'cancelled',
    cancelled_at: new Date().toISOString()
  });
});

app.post('/api/bookings/request', authenticateToken, (req, res) => {
  const { room_id, date, slot_id, purpose, booking_type } = req.body;
  
  if (!room_id || !date || !slot_id || !purpose || !booking_type) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Validate booking_type
  if (!['fixed', 'exceptional', 'multipurpose'].includes(booking_type)) {
    return res.status(400).json({ error: 'Invalid booking type' });
  }
  
  // Create new booking with actual storage
  const newBooking = {
    id: bookingIdCounter++,
    user_id: req.user.id,
    requester_name: req.user.name,
    room_id: parseInt(room_id),
    slot_id: parseInt(slot_id),
    date: date,
    status: 'pending',
    booking_type: booking_type,
    purpose: purpose,
    created_at: new Date().toISOString()
  };
  
  // Add room name and time slot label
  const room = { 1: 'Room A101', 2: 'Room B201', 3: 'Room C301', 4: 'Room D401' }[room_id];
  const timeSlot = { 1: 'Morning Slot', 2: 'Late Morning Slot', 3: 'Afternoon Slot', 4: 'Late Afternoon Slot' }[slot_id];
  newBooking.room_name = room;
  newBooking.time_slot_label = timeSlot;
  
  // Store in memory
  bookings.push(newBooking);
  
  console.log('New booking created:', newBooking);
  res.json(newBooking);
});

app.get('/api/bookings/user/:userId', authenticateToken, (req, res) => {
  const { userId } = req.params;
  
  // Filter by user ID
  const userSpecificBookings = bookings.filter(booking => booking.user_id == userId);
  
  console.log(`User ${userId} bookings:`, userSpecificBookings.length);
  res.json(userSpecificBookings);
});

app.get('/api/bookings/pending', authenticateToken, requireRole(['admin']), (req, res) => {
  const pendingBookings = bookings.filter(booking => booking.status === 'pending');
  console.log('Admin pending bookings:', pendingBookings.length);
  res.json(pendingBookings);
});

app.post('/api/bookings/:id/approve', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userRole = req.user.role;
  
  // Validate that the approver has the right permissions
  if (userRole === 'admin' || userRole === 'branch_manager') {
    // Find and update the booking
    const booking = bookings.find(b => b.id == id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Update booking status
    booking.status = 'confirmed';
    booking.approved_by = req.user.name;
    booking.approved_at = new Date().toISOString();
    
    console.log('Booking approved:', booking);
    
    res.json({
      message: 'Booking approved successfully',
      booking_id: parseInt(id),
      approved_by: req.user.name,
      status: 'confirmed',
      approved_at: booking.approved_at
    });
  } else {
    res.status(403).json({ error: 'Insufficient permissions to approve bookings' });
  }
});

app.post('/api/bookings/:id/reject', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { reason, alternative_suggestion } = req.body;
  const userRole = req.user.role;
  
  // Validate that the approver has the right permissions
  if (userRole === 'admin' || userRole === 'branch_manager') {
    // Find and update the booking
    const booking = bookings.find(b => b.id == id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Update booking status
    booking.status = 'rejected';
    booking.rejected_by = req.user.name;
    booking.rejected_at = new Date().toISOString();
    booking.rejection_reason = reason || 'No reason provided';
    booking.alternative_suggestion = alternative_suggestion || null;
    
    console.log('Booking rejected:', booking);
    
    res.json({
      message: 'Booking rejected successfully',
      booking_id: parseInt(id),
      rejected_by: req.user.name,
      status: 'rejected',
      rejection_reason: booking.rejection_reason,
      alternative_suggestion: booking.alternative_suggestion,
      rejected_at: booking.rejected_at
    });
  } else {
    res.status(403).json({ error: 'Insufficient permissions to reject bookings' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('In-memory database initialized with', bookings.length, 'bookings');
  console.log('Test users:');
  console.log('   Admin: ADMIN001 / password123');
  console.log('   Branch Manager: BM001 / password123');
  console.log('   Employee: EMP001 / password123');
  console.log('   Secretary: SEC001 / password123');
});
