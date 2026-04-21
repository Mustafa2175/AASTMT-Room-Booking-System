const bcrypt = require('bcryptjs');

async function createTestUsers() {
  const users = [
    {
      name: 'Admin User',
      employee_id: 'ADMIN001',
      role: 'admin'
    },
    {
      name: 'Branch Manager',
      employee_id: 'BM001',
      role: 'branch_manager'
    },
    {
      name: 'Employee User',
      employee_id: 'EMP001',
      role: 'employee'
    },
    {
      name: 'Secretary User',
      employee_id: 'SEC001',
      role: 'secretary'
    }
  ];

  for (const user of users) {
    const hashedPassword = await bcrypt.hash('password123', 10);
    console.log(`User: ${user.employee_id}, Password: password123, Hash: ${hashedPassword}`);
  }
}

createTestUsers();
