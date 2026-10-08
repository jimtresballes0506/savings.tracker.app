import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Modal, 
  StatusBar,
  Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  initDatabase, 
  getGoals, 
  addGoal, 
  addTransaction, 
  deleteGoal,
  getCashFlow,
  addCashFlow,
  deleteCashFlow
} from './database/db';

export default function App() {
  const [goals, setGoals] = useState([]);
  const [cashFlows, setCashFlows] = useState([]);
  const [activeTab, setActiveTab] = useState('goals'); // 'goals' or 'cashflow'

  // Modals
  const [modalVisible, setModalVisible] = useState(false);
  const [depositModalVisible, setDepositModalVisible] = useState(false);
  const [cashFlowModalVisible, setCashFlowModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);

  // Form states for Goal
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [category, setCategory] = useState('');

  // Form states for Transaction (Goal)
  const [transactionAmount, setTransactionAmount] = useState('');
  const [transactionNote, setTransactionNote] = useState('');

  // Form states for Cash Flow (Income/Expense)
  const [cfTitle, setCfTitle] = useState('');
  const [cfAmount, setCfAmount] = useState('');
  const [cfType, setCfType] = useState('expense'); // 'income' or 'expense'
  const [cfCategory, setCfCategory] = useState('');

  useEffect(() => {
    initDatabase();
    loadData();
  }, []);

  const loadData = () => {
    setGoals(getGoals());
    setCashFlows(getCashFlow());
  };

  const handleCreateGoal = () => {
    if (!title || !targetAmount) {
      Alert.alert('Error', 'Please enter a title and target amount.');
      return;
    }
    try {
      addGoal(title, parseFloat(targetAmount), category || 'General', null);
      setTitle(''); setTargetAmount(''); setCategory('');
      setModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to create goal.');
    }
  };

  const handleTransaction = (type) => {
    if (!transactionAmount || isNaN(transactionAmount)) {
      Alert.alert('Error', 'Please enter a valid amount.');
      return;
    }
    try {
      addTransaction(selectedGoal.id, parseFloat(transactionAmount), type, transactionNote);
      setTransactionAmount(''); setTransactionNote('');
      setDepositModalVisible(false); setSelectedGoal(null);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to process transaction.');
    }
  };

  const handleCreateCashFlow = () => {
    if (!cfTitle || !cfAmount || isNaN(cfAmount)) {
      Alert.alert('Error', 'Please enter a valid title and amount.');
      return;
    }
    try {
      addCashFlow(cfTitle, parseFloat(cfAmount), cfType, cfCategory || (cfType === 'income' ? 'Salary' : 'General'));
      setCfTitle(''); setCfAmount(''); setCfCategory('');
      setCashFlowModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to save cash flow.');
    }
  };

  // Calculations
  const totalSaved = goals.reduce((sum, g) => sum + g.current_amount, 0);
  const totalIncome = cashFlows.filter(c => c.type === 'income').reduce((sum, c) => sum + c.amount, 0);
  const totalExpense = cashFlows.filter(c => c.type === 'expense').reduce((sum, c) => sum + c.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      
      {/* Header Summary */}
      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>Net Cash Flow Balance</Text>
        <Text style={[styles.headerTitle, { color: netBalance >= 0 ? '#34d399' : '#ef4444' }]}>
          {formatCurrency(netBalance)}
        </Text>
        
        <View style={styles.subHeaderRow}>
          <View style={styles.subHeaderItem}>
            <Text style={styles.subLabel}>Income</Text>
            <Text style={styles.incomeText}>{formatCurrency(totalIncome)}</Text>
          </View>
          <View style={styles.subHeaderDivider} />
          <View style={styles.subHeaderItem}>
            <Text style={styles.subLabel}>Expenses</Text>
            <Text style={styles.expenseText}>{formatCurrency(totalExpense)}</Text>
          </View>
          <View style={styles.subHeaderDivider} />
          <View style={styles.subHeaderItem}>
            <Text style={styles.subLabel}>Goal Pool</Text>
            <Text style={styles.goalPoolText}>{formatCurrency(totalSaved)}</Text>
          </View>
        </View>
      </View>

      {/* Navigation Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'goals' && styles.activeTab]} 
          onPress={() => setActiveTab('goals')}
        >
          <Text style={[styles.tabText, activeTab === 'goals' && styles.activeTabText]}>Savings Goals</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'cashflow' && styles.activeTab]} 
          onPress={() => setActiveTab('cashflow')}
        >
          <Text style={[styles.tabText, activeTab === 'cashflow' && styles.activeTabText]}>Income & Expenses</Text>
        </TouchableOpacity>
      </View>

      {/* Content Area */}
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {activeTab === 'goals' ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Savings Targets</Text>
              <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
                <Text style={styles.addButtonText}>+ Add Goal</Text>
              </TouchableOpacity>
            </View>

            {goals.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No savings goals yet. Create one!</Text>
              </View>
            ) : (
              goals.map((goal) => {
                const progress = goal.target_amount > 0 ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0;
                return (
                  <View key={goal.id} style={styles.card}>
                    <View style={styles.cardTopRow}>
                      <View>
                        <Text style={styles.cardTitle}>{goal.title}</Text>
                        <Text style={styles.cardCategory}>{goal.category}</Text>
                      </View>
                      <TouchableOpacity onPress={() => {
                        Alert.alert("Delete", `Delete "${goal.title}"?`, [
                          { text: "Cancel", style: "cancel" },
                          { text: "Delete", style: "destructive", onPress: () => { deleteGoal(goal.id); loadData(); } }
                        ]);
                      }}>
                        <Text style={styles.deleteText}>✕</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.amountRow}>
                      <Text style={styles.highlightAmount}>{formatCurrency(goal.current_amount)}</Text>
                      <Text style={styles.dimAmount}>of {formatCurrency(goal.target_amount)}</Text>
                    </View>

                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
                    </View>
                    <Text style={styles.progressText}>{progress.toFixed(1)}% Completed</Text>

                    <TouchableOpacity style={styles.cardActionBtn} onPress={() => { setSelectedGoal(goal); setDepositModalVisible(true); }}>
                      <Text style={styles.cardActionText}>Log Contribution</Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Cash Flow</Text>
              <TouchableOpacity style={styles.addButton} onPress={() => setCashFlowModalVisible(true)}>
                <Text style={styles.addButtonText}>+ Add Record</Text>
              </TouchableOpacity>
            </View>

            {cashFlows.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No income or expense records yet.</Text>
              </View>
            ) : (
              cashFlows.map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardTopRow}>
                    <View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardCategory}>{item.category} • {item.date.split(' ')[0]}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={[styles.cardAmount, { color: item.type === 'income' ? '#34d399' : '#ef4444' }]}>
                        {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                      </Text>
                      <TouchableOpacity style={{ marginLeft: 12 }} onPress={() => { deleteCashFlow(item.id); loadData(); }}>
                        <Text style={styles.deleteText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* MODAL: Add Goal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Savings Goal</Text>
            <TextInput style={styles.input} placeholder="Title (e.g., Emergency Fund)" placeholderTextColor="#64748b" value={title} onChangeText={setTitle} />
            <TextInput style={styles.input} placeholder="Target Amount" placeholderTextColor="#64748b" keyboardType="numeric" value={targetAmount} onChangeText={setTargetAmount} />
            <TextInput style={styles.input} placeholder="Category (e.g., Gadget)" placeholderTextColor="#64748b" value={category} onChangeText={setCategory} />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setModalVisible(false)}><Text style={styles.btnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleCreateGoal}><Text style={styles.btnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL: Log Goal Contribution */}
      <Modal visible={depositModalVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Goal Savings</Text>
            <Text style={styles.modalSubtitleGoal}>{selectedGoal?.title}</Text>
            <TextInput style={styles.input} placeholder="Amount" placeholderTextColor="#64748b" keyboardType="numeric" value={transactionAmount} onChangeText={setTransactionAmount} />
            <TextInput style={styles.input} placeholder="Note (optional)" placeholderTextColor="#64748b" value={transactionNote} onChangeText={setTransactionNote} />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#ef4444' }]} onPress={() => handleTransaction('withdrawal')}><Text style={styles.btnText}>Withdraw</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#34d399' }]} onPress={() => handleTransaction('deposit')}><Text style={[styles.btnText, { color: '#0f172a' }]}>Deposit</Text></TouchableOpacity>
            </View>
            <TouchableOpacity style={{ marginTop: 15, alignItems: 'center' }} onPress={() => setDepositModalVisible(false)}><Text style={{ color: '#94a3b8' }}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: Add Income / Expense */}
      <Modal visible={cashFlowModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Income or Expense</Text>
            
            <View style={styles.typeSelector}>
              <TouchableOpacity 
                style={[styles.typeBtn, cfType === 'expense' && styles.expenseActive]} 
                onPress={() => setCfType('expense')}
              >
                <Text style={styles.btnText}>Expense</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.typeBtn, cfType === 'income' && styles.incomeActive]} 
                onPress={() => setCfType('income')}
              >
                <Text style={styles.btnText}>Income</Text>
              </TouchableOpacity>
            </View>

            <TextInput style={styles.input} placeholder="Title (e.g., Grocery, Allowance)" placeholderTextColor="#64748b" value={cfTitle} onChangeText={setCfTitle} />
            <TextInput style={styles.input} placeholder="Amount" placeholderTextColor="#64748b" keyboardType="numeric" value={cfAmount} onChangeText={setCfAmount} />
            <TextInput style={styles.input} placeholder="Category (e.g., Food, Transport)" placeholderTextColor="#64748b" value={cfCategory} onChangeText={setCfCategory} />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setCashFlowModalVisible(false)}><Text style={styles.btnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleCreateCashFlow}><Text style={styles.btnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: { padding: 20, backgroundColor: '#1e293b', borderBottomLeftRadius: 24, borderBottomRightRadius: 24, alignItems: 'center' },
  headerSubtitle: { color: '#94a3b8', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', marginVertical: 4 },
  subHeaderRow: { flexDirection: 'row', marginTop: 12, width: '100%', justifyContent: 'space-around', alignItems: 'center' },
  subHeaderItem: { alignItems: 'center' },
  subLabel: { color: '#64748b', fontSize: 11, textTransform: 'uppercase' },
  incomeText: { color: '#34d399', fontSize: 13, fontWeight: 'bold' },
  expenseText: { color: '#ef4444', fontSize: 13, fontWeight: 'bold' },
  goalPoolText: { color: '#38bdf8', fontSize: 13, fontWeight: 'bold' },
  subHeaderDivider: { width: 1, height: 24, backgroundColor: '#334155' },
  tabContainer: { flexDirection: 'row', padding: 12, backgroundColor: '#0f172a' },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, backgroundColor: '#1e293b', marginHorizontal: 4 },
  activeTab: { backgroundColor: '#334155' },
  tabText: { color: '#94a3b8', fontSize: 13, fontWeight: 'bold' },
  activeTabText: { color: '#34d399' },
  scrollContainer: { padding: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { color: '#f8fafc', fontSize: 18, fontWeight: 'bold' },
  addButton: { backgroundColor: '#34d399', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addButtonText: { color: '#0f172a', fontWeight: 'bold', fontSize: 12 },
  emptyContainer: { padding: 32, alignItems: 'center' },
  emptyText: { color: '#64748b', textAlign: 'center' },
  card: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 16 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { color: '#f8fafc', fontSize: 16, fontWeight: 'bold' },
  cardCategory: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  cardAmount: { fontSize: 16, fontWeight: 'bold' },
  deleteText: { color: '#ef4444', fontSize: 16, fontWeight: 'bold', padding: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 12 },
  highlightAmount: { color: '#34d399', fontSize: 20, fontWeight: 'bold', marginRight: 6 },
  dimAmount: { color: '#94a3b8', fontSize: 13 },
  progressBarBg: { height: 8, backgroundColor: '#334155', borderRadius: 4, marginTop: 10, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#34d399', borderRadius: 4 },
  progressText: { color: '#94a3b8', fontSize: 11, marginTop: 4, textAlign: 'right' },
  cardActionBtn: { marginTop: 12, backgroundColor: '#334155', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  cardActionText: { color: '#f8fafc', fontSize: 12, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#1e293b', borderRadius: 20, padding: 24 },
  modalTitle: { color: '#f8fafc', fontSize: 20, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  modalSubtitleGoal: { color: '#34d399', fontSize: 14, textAlign: 'center', marginBottom: 16 },
  typeSelector: { flexDirection: 'row', marginBottom: 16 },
  typeBtn: { flex: 1, padding: 10, alignItems: 'center', borderRadius: 8, backgroundColor: '#334155', marginHorizontal: 4 },
  expenseActive: { backgroundColor: '#ef4444' },
  incomeActive: { backgroundColor: '#34d399' },
  input: { backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#334155' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  modalBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center', marginHorizontal: 4 },
  cancelBtn: { backgroundColor: '#334155' },
  saveBtn: { backgroundColor: '#34d399' },
  btnText: { color: '#f8fafc', fontWeight: 'bold' },
});