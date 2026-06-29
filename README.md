# Financer Web App

A beautiful, full-stack personal finance tracking application built with a Flask backend, Pandas data layer, and Vanilla HTML/CSS/JS frontend.

## Features
- **Personal Finance Tracking**: Single-user personal mode with zero login friction.
- **Dashboard**: High-level overview of total balance, income, expenses, and recent transactions.
- **Income & Expenses**: Detailed tracking and breakdown by category with editing and deletion support.
- **Savings Goals**: Track your progress towards financial goals with visual progress bars.

## Prerequisites
- Python 3.8+
- `pip`

## How to Run Locally

1. **Install Dependencies**
   Navigate to the project directory and install the required Python packages:
   ```bash
   pip install Flask pandas flask-cors
   ```
   *(Note: depending on your system, you may need to use `python -m pip install ...` or `pip3`)*

2. **Start the Backend Server**
   Start the Flask API server:
   ```bash
   python financer/backend/app.py
   ```
   The server will start running at `http://127.0.0.1:5000`.

3. **Open the Application**
   Open `financer/frontend/index.html` directly in your web browser to immediately access your personal finance dashboard!


## Architecture
- **Backend**: Python Flask REST API (`app.py`), Pandas data manager (`data_manager.py`). Data is persisted in CSV files located in `financer/backend/data/`.
- **Frontend**: Standard HTML, CSS (with CSS variables and modern layout techniques), and Vanilla JavaScript for asynchronous API fetching and DOM manipulation. Chart.js is used for data visualization.
