// In-memory data store (replaces DB for this demo)
const { v4: uuidv4 } = require('uuid');

const store = {
  users: [],
  tasks: [],
};

// Seed a demo user
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('demo1234', 10);
store.users.push({
  id: uuidv4(),
  name: 'Demo User',
  email: 'demo@taskflow.app',
  password: hash,
  createdAt: new Date().toISOString(),
});

module.exports = store;
