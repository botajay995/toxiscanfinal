# ToxiScan AI

ToxiScan AI is a polished, modern, single-page web application designed for predicting molecular toxicity and mutagenicity using simulated Multi-Task Graph Neural Networks (GNNs). It features an immersive, dark scientific dashboard with an interactive background particle network and real-time force-directed 2D molecular graph visualization.

## 📁 Project Structure

```text
toxiscan/
├── backend/
│   ├── main.py             # FastAPI backend with validation and deterministic mock GNN seeding
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Structure & Page Content (Hero, Prediction Panel, Pipeline, About)
│   ├── style.css           # Premium glassmorphic design system
│   ├── app.js              # State logic, background canvas animation & force-directed layout
│   └── package.json        # Frontend local serving script configuration
└── README.md               # User & setup guide
```

---

## ⚙️ Backend Setup (FastAPI)

The backend provides molecular validation and generates GNN prediction stubs deterministically via a SHA-256 seed hashing method.

### Prerequisites

- Python 3.8+
- `pip` package manager

### Running the Backend

1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```

2. Install python packages:
   ```bash
   pip install -r requirements.txt
   ```

3. Start the FastAPI development server:
   ```bash
   uvicorn main:app --reload
   ```

The backend server will run locally at `http://127.5.5.1:8000` (or `http://localhost:8000`).

- **Interactive API Documentation (Swagger UI)**: `http://localhost:8000/docs`
- **Predict Endpoint**: `POST http://localhost:8000/predict`

---

## 🎨 Frontend Setup (HTML / CSS / JS)

The frontend offers a responsive dark theme, SVG-driven radial probability gauges, click-to-fill example SMILES configurations, and interactive graph simulations.

### Option A: Direct Launch (Recommended for Quick Testing)

You can run the frontend instantly without installing any dependencies by opening the static HTML page directly:

- **Double-click** on [index.html](file:///c:/Users/srini/toxiscan/frontend/index.html) or open it with any web browser of your choice.

### Option B: Local Static Server (via Node.js)

1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```

2. Start the local server:
   ```bash
   npm start
   ```

This launches a development static server on `http://localhost:3000`.

---

## 🧪 Quick Test Examples

Try entering these standard chemical SMILES identifiers in the input dashboard:

- **Benzene (Safe / Non-Toxic)**: `C1=CC=CC=C1`
- **Caffeine**: `CN1C=NC2=C1C(=O)N(C(=O)N2C)C`
- **Aspirin**: `CC(=O)OC1=CC=CC=C1C(=O)O`
- **Ethanol (Alcohol)**: `CCO`
- **Nicotine**: `CN1CCCC1C2=CN=CC=C2`
