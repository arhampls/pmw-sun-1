from flask import Flask, request, jsonify
from flask_cors import CORS
import data_manager

app = Flask(__name__)
CORS(app)

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    user_id = data_manager.verify_user(email, password)
    if user_id:
        return jsonify({'success': True, 'user_id': user_id})
    else:
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    user_id = data_manager.add_user(email, password)
    if user_id:
        return jsonify({'success': True, 'user_id': user_id})
    else:
        return jsonify({'success': False, 'message': 'User already exists'}), 400

@app.route('/api/dashboard', methods=['GET'])
def get_dashboard():
    user_id = request.args.get('user_id')
    if not user_id:
        return jsonify({'error': 'User ID required'}), 400
        
    transactions = data_manager.get_transactions(user_id)
    
    total_income = sum(t['amount'] for t in transactions if t['type'] == 'income')
    total_expenses = sum(t['amount'] for t in transactions if t['type'] == 'expense')
    total_balance = total_income - total_expenses
    
    # Sort transactions by date descending and get recent 5
    recent_transactions = sorted(transactions, key=lambda x: x['date'], reverse=True)[:5]
    
    return jsonify({
        'total_balance': total_balance,
        'total_income': total_income,
        'total_expenses': total_expenses,
        'recent_transactions': recent_transactions,
        'all_transactions': transactions # for chart
    })

@app.route('/api/income', methods=['GET', 'POST'])
def handle_income():
    if request.method == 'GET':
        user_id = request.args.get('user_id')
        transactions = data_manager.get_transactions(user_id)
        income = [t for t in transactions if t['type'] == 'income']
        return jsonify(income)
        
    elif request.method == 'POST':
        data = request.json
        data_manager.add_transaction(
            data['user_id'], 
            data['date'], 
            data['description'], 
            data['category'], 
            data['amount'], 
            'income'
        )
        return jsonify({'success': True})

@app.route('/api/expenses', methods=['GET', 'POST'])
def handle_expenses():
    if request.method == 'GET':
        user_id = request.args.get('user_id')
        transactions = data_manager.get_transactions(user_id)
        expenses = [t for t in transactions if t['type'] == 'expense']
        return jsonify(expenses)
        
    elif request.method == 'POST':
        data = request.json
        data_manager.add_transaction(
            data['user_id'], 
            data['date'], 
            data['description'], 
            data['category'], 
            data['amount'], 
            'expense'
        )
        return jsonify({'success': True})

@app.route('/api/savings', methods=['GET', 'POST'])
def handle_savings():
    if request.method == 'GET':
        user_id = request.args.get('user_id')
        savings = data_manager.get_savings(user_id)
        return jsonify(savings)
        
    elif request.method == 'POST':
        data = request.json
        data_manager.add_saving_goal(
            data['user_id'],
            data['name'],
            data['current_amount'],
            data['target_amount'],
            data['deadline']
        )
        return jsonify({'success': True})

@app.route('/api/transactions/<trans_id>', methods=['PUT', 'DELETE'])
def modify_transaction(trans_id):
    if request.method == 'PUT':
        data = request.json
        if data_manager.update_transaction(trans_id, data):
            return jsonify({'success': True})
        return jsonify({'success': False, 'message': 'Not found'}), 404
    elif request.method == 'DELETE':
        if data_manager.delete_transaction(trans_id):
            return jsonify({'success': True})
        return jsonify({'success': False, 'message': 'Not found'}), 404

@app.route('/api/savings/<goal_id>', methods=['PUT', 'DELETE'])
def modify_saving(goal_id):
    if request.method == 'PUT':
        data = request.json
        if data_manager.update_saving_goal(goal_id, data):
            return jsonify({'success': True})
        return jsonify({'success': False, 'message': 'Not found'}), 404
    elif request.method == 'DELETE':
        if data_manager.delete_saving_goal(goal_id):
            return jsonify({'success': True})
        return jsonify({'success': False, 'message': 'Not found'}), 404

if __name__ == '__main__':
    app.run(debug=True, port=5000)
