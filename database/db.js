import * as SQLite from 'expo-sqlite';

// Open or create the local SQLite database
const db = SQLite.openDatabaseSync('savings_tracker.db');

/**
 * Initialize the database tables
 */
export function initDatabase() {
  try {
    db.execSync(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS goals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        target_amount REAL NOT NULL,
        current_amount REAL DEFAULT 0,
        category TEXT,
        deadline TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        goal_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        type TEXT CHECK(type IN ('deposit', 'withdrawal')) NOT NULL,
        note TEXT,
        date TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
      );

      -- NEW: General Income & Expense Table
      CREATE TABLE IF NOT EXISTS cash_flow (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        amount REAL NOT NULL,
        type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
        category TEXT,
        date TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database initialized successfully with cash_flow.');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

/**
 * CASH FLOW OPERATIONS (Income & Expenses)
 */

export function getCashFlow() {
  try {
    return db.getAllSync('SELECT * FROM cash_flow ORDER BY date DESC;');
  } catch (error) {
    console.error('Error fetching cash flow:', error);
    return [];
  }
}

export function addCashFlow(title, amount, type, category = 'General') {
  try {
    const statement = db.prepareSync(
      'INSERT INTO cash_flow (title, amount, type, category) VALUES (?, ?, ?, ?);'
    );
    const result = statement.executeSync(title, amount, type, category);
    statement.finalizeSync();
    return result.lastInsertRowId;
  } catch (error) {
    console.error('Error adding cash flow:', error);
    throw error;
  }
}

export function deleteCashFlow(id) {
  try {
    const statement = db.prepareSync('DELETE FROM cash_flow WHERE id = ?;');
    statement.executeSync(id);
    statement.finalizeSync();
  } catch (error) {
    console.error('Error deleting cash flow:', error);
    throw error;
  }
}

/**
 * GOALS OPERATIONS
 */

// Fetch all goals
export function getGoals() {
  try {
    const allRows = db.getAllSync('SELECT * FROM goals ORDER BY created_at DESC;');
    return allRows;
  } catch (error) {
    console.error('Error fetching goals:', error);
    return [];
  }
}

// Add a new savings goal
export function addGoal(title, targetAmount, category, deadline) {
  try {
    const statement = db.prepareSync(
      'INSERT INTO goals (title, target_amount, current_amount, category, deadline) VALUES (?, ?, 0, ?, ?);'
    );
    const result = statement.executeSync(title, targetAmount, category, deadline);
    statement.finalizeSync();
    return result.lastInsertRowId;
  } catch (error) {
    console.error('Error adding goal:', error);
    throw error;
  }
}

// Delete a goal
export function deleteGoal(goalId) {
  try {
    const statement = db.prepareSync('DELETE FROM goals WHERE id = ?;');
    statement.executeSync(goalId);
    statement.finalizeSync();
  } catch (error) {
    console.error('Error deleting goal:', error);
    throw error;
  }
}

/**
 * TRANSACTION OPERATIONS (Deposits/Withdrawals)
 */

// Add money to a goal (records transaction and updates goal's current_amount)
export function addTransaction(goalId, amount, type, note = '') {
  try {
    // Start a transaction block to ensure data integrity
    db.execSync('BEGIN TRANSACTION;');

    // 1. Insert the transaction log
    const txStatement = db.prepareSync(
      'INSERT INTO transactions (goal_id, amount, type, note) VALUES (?, ?, ?, ?);'
    );
    txStatement.executeSync(goalId, amount, type, note);
    txStatement.finalizeSync();

    // 2. Update the goal's current amount
    const operator = type === 'deposit' ? '+' : '-';
    const updateStatement = db.prepareSync(
      `UPDATE goals SET current_amount = current_amount ${operator} ? WHERE id = ?;`
    );
    updateStatement.executeSync(amount, goalId);
    updateStatement.finalizeSync();

    db.execSync('COMMIT;');
    console.log(`Successfully processed ${type} of ${amount} for goal ID ${goalId}`);
  } catch (error) {
    db.execSync('ROLLBACK;');
    console.error('Error processing transaction:', error);
    throw error;
  }
}

// Fetch transaction history for a specific goal
export function getTransactionsByGoal(goalId) {
  try {
    const statement = db.prepareSync(
      'SELECT * FROM transactions WHERE goal_id = ? ORDER BY date DESC;'
    );
    const result = statement.executeSync(goalId);
    const rows = result.getAllSync();
    statement.finalizeSync();
    return rows;
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return [];
  }
}