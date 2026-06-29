const API_BASE = 'http://127.0.0.1:5000/api';

// Fixed single user ID for personal use
const userId = 'default_user';

function checkAuth() {
    // No auth needed for personal use
    return true;
}

async function initApp(page) {
    if (page === 'dashboard') {
        await loadDashboard();
    } else if (page === 'income') {
        await loadIncome();
    } else if (page === 'expenses') {
        await loadExpenses();
    } else if (page === 'savings') {
        await loadSavings();
    }

    setupModals();
}

// --- Formatting ---
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// --- Global Data for Editing ---
let globalTransactions = [];
let globalSavings = [];

// --- Dashboard ---
async function loadDashboard() {
    try {
        const res = await fetch(`${API_BASE}/dashboard?user_id=${userId}`);
        const data = await res.json();
        
        document.getElementById('total-balance').textContent = formatCurrency(data.total_balance);
        document.getElementById('total-income').textContent = formatCurrency(data.total_income);
        document.getElementById('total-expenses').textContent = formatCurrency(data.total_expenses);
        
        globalTransactions = data.all_transactions;
        renderTransactionList(data.recent_transactions, 'recent-transactions');
        renderBalanceChart(data.all_transactions);
    } catch (err) {
        console.error('Error loading dashboard', err);
    }
}

// --- Income ---
async function loadIncome() {
    try {
        const res = await fetch(`${API_BASE}/income?user_id=${userId}`);
        const data = await res.json();
        globalTransactions = data;
        
        const total = data.reduce((sum, t) => sum + t.amount, 0);
        document.getElementById('total-income-display').textContent = formatCurrency(total);
        
        renderTransactionList(data.sort((a,b)=>new Date(b.date)-new Date(a.date)), 'income-list');
        renderBarChart(data, 'incomeChart', 'Income', '#10b981');
    } catch (err) { console.error(err); }
}

// --- Expenses ---
async function loadExpenses() {
    try {
        const res = await fetch(`${API_BASE}/expenses?user_id=${userId}`);
        const data = await res.json();
        globalTransactions = data;
        
        const total = data.reduce((sum, t) => sum + t.amount, 0);
        document.getElementById('total-expenses-display').textContent = formatCurrency(total);
        
        renderTransactionList(data.sort((a,b)=>new Date(b.date)-new Date(a.date)), 'expense-list');
        renderDoughnutChart(data, 'expenseChart');
    } catch (err) { console.error(err); }
}

// --- Savings ---
async function loadSavings() {
    try {
        const res = await fetch(`${API_BASE}/savings?user_id=${userId}`);
        const data = await res.json();
        globalSavings = data;
        
        const container = document.getElementById('goals-list');
        const addButton = container.querySelector('.add-goal-card');
        container.innerHTML = '';
        
        data.forEach(goal => {
            const pct = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100));
            const iconMap = { 'Emergency Fund': '🚑', 'Car': '🚗', 'Trip': '✈️', 'House': '🏠' };
            const icon = iconMap[Object.keys(iconMap).find(k => goal.name.includes(k))] || '💰';
            
            const el = document.createElement('div');
            el.className = 'card goal-card';
            el.innerHTML = `
                <div class="goal-actions">
                    <button class="btn-icon" onclick="showGoalModal('${goal.id}')">✏️</button>
                    <button class="btn-icon delete" onclick="deleteGoal('${goal.id}')">🗑️</button>
                </div>
                <div class="goal-header">
                    <div class="goal-icon">${icon}</div>
                    <div class="goal-info">
                        <h4>${goal.name}</h4>
                        <small>Target: ${formatDate(goal.deadline)}</small>
                    </div>
                </div>
                <div class="goal-amounts">
                    <strong>${formatCurrency(goal.current_amount)}</strong>
                    <small class="text-muted">/ ${formatCurrency(goal.target_amount)}</small>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${pct}%"></div>
                </div>
                <div class="goal-meta">
                    <span>${pct}% Funded</span>
                    <span>${pct >= 100 ? 'Completed' : 'On track'}</span>
                </div>
            `;
            container.appendChild(el);
        });
        container.appendChild(addButton);
    } catch (err) { console.error(err); }
}

// --- Delete Functions ---
window.deleteTransaction = async (id) => {
    if(confirm('Are you sure you want to delete this transaction?')) {
        await fetch(`${API_BASE}/transactions/${id}`, { method: 'DELETE' });
        window.location.reload();
    }
}

window.deleteGoal = async (id) => {
    if(confirm('Are you sure you want to delete this savings goal?')) {
        await fetch(`${API_BASE}/savings/${id}`, { method: 'DELETE' });
        window.location.reload();
    }
}

// --- UI Helpers ---
function renderTransactionList(transactions, elementId) {
    const list = document.getElementById(elementId);
    if (!list) return;
    list.innerHTML = '';
    
    transactions.forEach(t => {
        const isIncome = t.type === 'income';
        const sign = isIncome ? '+' : '-';
        const icon = isIncome ? '💵' : '🛒';
        
        const el = document.createElement('div');
        el.className = 'transaction-item';
        el.innerHTML = `
            <div class="t-info">
                <div class="t-icon">${icon}</div>
                <div class="t-details">
                    <h4>${t.description}</h4>
                    <small>${formatDate(t.date)} • <span class="badge" style="background:#eee;padding:2px 6px;border-radius:4px;">${t.category}</span></small>
                </div>
            </div>
            <div class="t-amount-actions">
                <div class="t-amount ${t.type}">${sign}${formatCurrency(t.amount)}</div>
                <div class="action-btns">
                    <button class="btn-icon" onclick="showTransactionModal('${t.type}', '${t.id}')" title="Edit">✏️</button>
                    <button class="btn-icon delete" onclick="deleteTransaction('${t.id}')" title="Delete">🗑️</button>
                </div>
            </div>
        `;
        list.appendChild(el);
    });
}

// --- Charts ---
function renderBalanceChart(transactions) {
    const ctx = document.getElementById('balanceChart');
    if (!ctx) return;
    
    const labels = ['May 1', 'May 10', 'May 20', 'May 30', 'Jun 10', 'Jun 20'];
    const data = [115000, 118000, 117500, 122000, 124500, 125000];
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Balance',
                data: data,
                borderColor: '#1a1a1a',
                borderWidth: 3,
                tension: 0.4,
                pointRadius: 0,
                fill: true,
                backgroundColor: 'rgba(0,0,0,0.05)'
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { display: false }, x: { grid: { display: false } } } }
    });
}

function renderBarChart(transactions, elementId, label, color) {
    const ctx = document.getElementById(elementId);
    if (!ctx) return;
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{ label, data: [4000, 4200, 3800, 5000, 4800, 6200], backgroundColor: color, borderRadius: 4 }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function renderDoughnutChart(transactions, elementId) {
    const ctx = document.getElementById(elementId);
    if (!ctx) return;
    
    const catMap = {};
    transactions.forEach(t => {
        catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    });
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(catMap),
            datasets: [{
                data: Object.values(catMap),
                backgroundColor: ['#10b981', '#1a1a1a', '#666666', '#e2e8f0', '#ef4444'],
                borderWidth: 0
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '75%' }
    });
}

// --- Modals ---
function setupModals() {
    const tForm = document.getElementById('transaction-form');
    if (tForm) {
        tForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const type = document.getElementById('t-type').value;
            const editId = document.getElementById('t-edit-id')?.value;
            const data = {
                user_id: userId,
                type: type,
                description: document.getElementById('t-desc').value,
                category: document.getElementById('t-cat').value,
                amount: parseFloat(document.getElementById('t-amount').value),
                date: document.getElementById('t-date').value
            };
            
            if (editId) {
                await fetch(`${API_BASE}/transactions/${editId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
            } else {
                await fetch(`${API_BASE}/${type === 'income' ? 'income' : 'expenses'}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
            }
            
            hideTransactionModal();
            window.location.reload();
        });
    }

    const gForm = document.getElementById('goal-form');
    if (gForm) {
        gForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const editId = document.getElementById('g-edit-id')?.value;
            const data = {
                user_id: userId,
                name: document.getElementById('g-name').value,
                target_amount: parseFloat(document.getElementById('g-target').value),
                current_amount: parseFloat(document.getElementById('g-current').value),
                deadline: document.getElementById('g-deadline').value
            };
            
            if (editId) {
                await fetch(`${API_BASE}/savings/${editId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
            } else {
                await fetch(`${API_BASE}/savings`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
            }
            
            hideGoalModal();
            window.location.reload();
        });
    }
}

window.showTransactionModal = (type = 'income', editId = null) => {
    const modal = document.getElementById('transactionModal');
    if (modal) {
        let hiddenId = document.getElementById('t-edit-id');
        if (!hiddenId) {
            hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.id = 't-edit-id';
            document.getElementById('transaction-form').appendChild(hiddenId);
        }
        hiddenId.value = editId || '';

        const title = document.getElementById('modal-title');
        title.textContent = editId ? `Edit ${type.charAt(0).toUpperCase() + type.slice(1)}` : `Add ${type.charAt(0).toUpperCase() + type.slice(1)}`;
        
        const typeInput = document.getElementById('t-type');
        if (typeInput) typeInput.value = type;

        if (editId) {
            const t = globalTransactions.find(x => x.id === editId);
            if (t) {
                document.getElementById('t-desc').value = t.description;
                document.getElementById('t-cat').value = t.category;
                document.getElementById('t-amount').value = t.amount;
                document.getElementById('t-date').value = t.date;
            }
        } else {
            document.getElementById('t-desc').value = '';
            document.getElementById('t-cat').value = '';
            document.getElementById('t-amount').value = '';
            document.getElementById('t-date').value = new Date().toISOString().split('T')[0];
        }
        
        modal.classList.add('active');
    }
};
window.hideTransactionModal = () => document.getElementById('transactionModal')?.classList.remove('active');

window.showGoalModal = (editId = null) => {
    const modal = document.getElementById('goalModal');
    if (modal) {
        let hiddenId = document.getElementById('g-edit-id');
        if (!hiddenId) {
            hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.id = 'g-edit-id';
            document.getElementById('goal-form').appendChild(hiddenId);
        }
        hiddenId.value = editId || '';

        const title = modal.querySelector('h2');
        title.textContent = editId ? 'Edit Savings Goal' : 'New Savings Goal';

        if (editId) {
            const g = globalSavings.find(x => x.id === editId);
            if (g) {
                document.getElementById('g-name').value = g.name;
                document.getElementById('g-target').value = g.target_amount;
                document.getElementById('g-current').value = g.current_amount;
                document.getElementById('g-deadline').value = g.deadline;
            }
        } else {
            document.getElementById('g-name').value = '';
            document.getElementById('g-target').value = '';
            document.getElementById('g-current').value = '';
            document.getElementById('g-deadline').value = '';
        }

        modal.classList.add('active');
    }
};
window.hideGoalModal = () => document.getElementById('goalModal')?.classList.remove('active');
