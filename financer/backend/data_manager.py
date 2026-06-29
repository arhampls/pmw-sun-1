import pandas as pd
import os
import uuid

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')

# Ensure data directory exists
os.makedirs(DATA_DIR, exist_ok=True)

# File paths
USERS_FILE = os.path.join(DATA_DIR, 'users.csv')
TRANSACTIONS_FILE = os.path.join(DATA_DIR, 'transactions.csv')
SAVINGS_FILE = os.path.join(DATA_DIR, 'savings.csv')

def _initialize_csv(file_path, columns):
    if not os.path.exists(file_path):
        df = pd.DataFrame(columns=columns)
        df.to_csv(file_path, index=False)

def init_db():
    _initialize_csv(USERS_FILE, ['id', 'email', 'password'])
    # Pre-populate a user for easy testing
    users_df = pd.read_csv(USERS_FILE)
    if users_df.empty:
        add_user('user@example.com', 'password123')
        
    _initialize_csv(TRANSACTIONS_FILE, ['id', 'user_id', 'date', 'description', 'category', 'amount', 'type'])
    _initialize_csv(SAVINGS_FILE, ['id', 'user_id', 'name', 'current_amount', 'target_amount', 'deadline'])

# --- User Operations ---
def add_user(email, password):
    df = pd.read_csv(USERS_FILE)
    if email in df['email'].values:
        return None # User exists
    user_id = str(uuid.uuid4())
    new_user = pd.DataFrame([{'id': user_id, 'email': email, 'password': password}])
    df = pd.concat([df, new_user], ignore_index=True)
    df.to_csv(USERS_FILE, index=False)
    return user_id

def verify_user(email, password):
    df = pd.read_csv(USERS_FILE)
    user = df[(df['email'] == email) & (df['password'] == password)]
    if not user.empty:
        return user.iloc[0]['id']
    return None

# --- Transaction Operations ---
def get_transactions(user_id):
    df = pd.read_csv(TRANSACTIONS_FILE)
    return df[df['user_id'] == user_id].to_dict('records')

def add_transaction(user_id, date, description, category, amount, trans_type):
    df = pd.read_csv(TRANSACTIONS_FILE)
    trans_id = str(uuid.uuid4())
    new_trans = pd.DataFrame([{
        'id': trans_id, 
        'user_id': user_id, 
        'date': date, 
        'description': description, 
        'category': category, 
        'amount': float(amount), 
        'type': trans_type
    }])
    df = pd.concat([df, new_trans], ignore_index=True)
    df.to_csv(TRANSACTIONS_FILE, index=False)
    return trans_id

# --- Savings Operations ---
def get_savings(user_id):
    df = pd.read_csv(SAVINGS_FILE)
    return df[df['user_id'] == user_id].to_dict('records')

def add_saving_goal(user_id, name, current_amount, target_amount, deadline):
    df = pd.read_csv(SAVINGS_FILE)
    goal_id = str(uuid.uuid4())
    new_goal = pd.DataFrame([{
        'id': goal_id, 
        'user_id': user_id, 
        'name': name, 
        'current_amount': float(current_amount), 
        'target_amount': float(target_amount), 
        'deadline': deadline
    }])
    df = pd.concat([df, new_goal], ignore_index=True)
    df.to_csv(SAVINGS_FILE, index=False)
    return goal_id

def update_transaction(trans_id, data):
    df = pd.read_csv(TRANSACTIONS_FILE)
    idx = df.index[df['id'] == trans_id]
    if not idx.empty:
        for key, value in data.items():
            if key in df.columns and key != 'id' and key != 'user_id':
                df.at[idx[0], key] = float(value) if key == 'amount' else value
        df.to_csv(TRANSACTIONS_FILE, index=False)
        return True
    return False

def delete_transaction(trans_id):
    df = pd.read_csv(TRANSACTIONS_FILE)
    df = df[df['id'] != trans_id]
    df.to_csv(TRANSACTIONS_FILE, index=False)
    return True

def update_saving_goal(goal_id, data):
    df = pd.read_csv(SAVINGS_FILE)
    idx = df.index[df['id'] == goal_id]
    if not idx.empty:
        for key, value in data.items():
            if key in df.columns and key != 'id' and key != 'user_id':
                df.at[idx[0], key] = float(value) if key in ['current_amount', 'target_amount'] else value
        df.to_csv(SAVINGS_FILE, index=False)
        return True
    return False

def delete_saving_goal(goal_id):
    df = pd.read_csv(SAVINGS_FILE)
    df = df[df['id'] != goal_id]
    df.to_csv(SAVINGS_FILE, index=False)
    return True

# Initialize on import
init_db()
