# FastShelf

> A modern, full-stack product inventory workbench built with **FastAPI**, **PostgreSQL**, **React 19**, **Vite**, and **Tailwind CSS v4** — featuring a split-pane command console, live stock telemetry, and scannable **Code 128** SKU barcodes.

![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=flat-square&logo=sqlalchemy&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=0E1013)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Database Setup](#1-database-setup)
  - [2. Backend Setup (FastAPI)](#2-backend-setup-fastapi)
  - [3. Frontend Setup (React + Vite)](#3-frontend-setup-react--vite)
- [API Reference](#api-reference)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Configuration & Security Notes](#configuration--security-notes)
- [Known Integration Notes](#known-integration-notes)
- [Roadmap](#roadmap)
- [License](#license)

---

## Overview

**FastShelf** pairs a lightweight Python REST API backed by PostgreSQL with a high-contrast, matte carbon-ink & signal chartreuse inventory console. It is designed for fast keyboard-driven SKU management, instant stock adjustments, and real-time visibility into inventory health and valuation.

When the backend is unreachable, the frontend gracefully falls back to an **in-memory Demo Catalog**, allowing you to explore every view, filter, modal, and barcode interaction before starting PostgreSQL or FastAPI.

---

## Features

### Inventory Workbench (Frontend)
- **Split-Pane Master–Detail Layout:** Persistent left navigation rail (`All Inventory`, `In Stock`, `Low Stock`, `Depleted`), scrollable catalog view, and contextual right-hand **Inspector Panel** (slide-over on mobile).
- **Scannable Code 128 Barcodes:** Live SVG barcodes generated via `jsbarcode` in high-contrast black-on-white labels with proper quiet zones, updating dynamically as you enter a SKU ID.
- **Dual View Modes:** Switch seamlessly between a hairline **Index Table** (sortable columns, inline stock bars, hover actions) and **Spec Tiles** (compact technical cards with embedded barcodes).
- **Live Telemetry:** Sidebar valuation counter, total unit count, and segmented stock-health breakdown (`In Stock` / `Low Stock` / `Depleted`).
- **Inline Stock Stepper:** Adjust quantities directly from the Inspector with `-1` / `+1` and `-5` / `+5` controls and tactile visual feedback.
- **Keyboard-First Navigation:** Step through items, open the search bar, create SKUs, and dismiss modals without touching the mouse.
- **Fast Filtering & Sorting:** Instant search across SKU code, numeric ID, product name, and description; sort by ID, name, price, or stock level.
- **Resilient UX:** Loading skeletons, empty states, custom confirmation modals, animated toast notifications with progress bars, and `prefers-reduced-motion` support.

### REST API (Backend)
- **FastAPI + Pydantic v2:** Type-safe request validation via the `Product` schema (`id`, `name`, `description`, `price`, `quantity`).
- **SQLAlchemy ORM:** PostgreSQL table creation on startup via `metadata.create_all(bind=engine)` and dependency-injected database sessions (`Depends(get_db)`).
- **Interactive API Docs:** Built-in Swagger UI at `/docs` and ReDoc at `/redoc`.

---

## Architecture

During development, the Vite dev server proxies all `/products` requests to FastAPI on port `8000`, keeping frontend requests on the same origin and avoiding CORS issues.

```mermaid
flowchart LR
    Browser["Browser (React 19 UI)"] -->|"/products/*"| Vite["Vite Dev Server (:5173)"]
    Vite -->|"proxy → :8000"| API["FastAPI Backend (:8000)"]
    API --> ORM["SQLAlchemy Session"]
    ORM --> DB[("PostgreSQL (:5432/fastshelf)")]
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | FastAPI, Uvicorn, Pydantic v2 |
| **ORM & Database** | SQLAlchemy, psycopg2, PostgreSQL |
| **Frontend Framework** | React 19, Vite 8 |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) |
| **Barcodes** | JsBarcode (`CODE128` SVG rendering) |
| **Typography** | Space Grotesk, Instrument Sans, IBM Plex Mono |
| **Linting** | ESLint 10 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) |

---

## Project Structure

```text
FastShelf/
├── main.py                      # FastAPI application, DB dependency, and CRUD routes
├── models.py                    # Pydantic request/response schema (Product)
├── database.py                  # SQLAlchemy engine & session factory (PostgreSQL)
├── database_models.py           # SQLAlchemy ORM model (table: "product")
├── .gitignore
├── README.md
└── frontend/
    ├── index.html               # Entry HTML & Google Fonts
    ├── vite.config.js           # Vite config + /products dev proxy → :8000
    ├── package.json
    ├── eslint.config.js
    └── src/
        ├── App.jsx              # Split-pane workbench, state, keyboard shortcuts
        ├── main.jsx             # React root mount
        ├── index.css            # Tailwind v4 @theme tokens & motion keyframes
        ├── components/
        │   ├── AnimatedNumber.jsx
        │   ├── Barcode.jsx      # Scannable Code 128 SVG barcode component
        │   ├── DeleteModal.jsx
        │   ├── Icons.jsx
        │   ├── ProductInspector.jsx
        │   ├── ProductModal.jsx
        │   └── ToastStack.jsx
        ├── data/
        │   └── sampleProducts.js # Demo catalog for offline preview mode
        ├── services/
        │   └── productsApi.js   # Native fetch CRUD API client
        └── utils/
            └── format.js        # Currency, SKU formatting & stock status helpers
```

---

## Getting Started

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and `npm`
- **PostgreSQL** 14+ running locally

### 1. Database Setup

Create the `fastshelf` database in PostgreSQL:

```sql
CREATE DATABASE fastshelf;
```

Update the connection string in `database.py` to match your local PostgreSQL credentials:

```python
db_url = "postgresql+psycopg2://<username>:<password>@localhost:5432/fastshelf"
```

### 2. Backend Setup (FastAPI)

From the project root:

```powershell
# Create a virtual environment (if not already present)
python -m venv fastshelf-venv

# Activate it (Windows PowerShell)
.\fastshelf-venv\Scripts\Activate.ps1
# macOS / Linux:
# source fastshelf-venv/bin/activate

# Install backend dependencies
pip install fastapi uvicorn sqlalchemy psycopg2-binary

# Start the development server
uvicorn main:app --reload
```

Verify the API is running:
- API Root: `http://localhost:8000/`
- Products List: `http://localhost:8000/products`
- Interactive Swagger Docs: `http://localhost:8000/docs`

### 3. Frontend Setup (React + Vite)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`). When FastAPI is reachable, the sidebar status indicator turns green and reads **API Live**.

#### Useful Frontend Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR and `/products` proxy |
| `npm run build` | Build production bundle to `frontend/dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the frontend codebase |

---

## API Reference

### Product Schema (`models.py`)

```json
{
  "id": 201,
  "name": "Machined Aluminum Dock",
  "description": "CNC-milled dual-bay USB-C desk hub with braided coaxial lead.",
  "price": 129.0,
  "quantity": 22
}
```

### Endpoints (`main.py`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health / welcome message (`"Welcome to FastShelf"`) |
| `GET` | `/products` | Retrieve all products from PostgreSQL |
| `GET` | `/products/{id}` | Retrieve a single product by ID |
| `POST` | `/products` | Create a new product record |
| `PATCH` | `/products/{id}` | Update an existing product *(see integration notes below)* |
| `DELETE` | `/products/{id}` | Delete a product *(see integration notes below)* |

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `/` | Focus search filter |
| `↑` / `↓` | Navigate and inspect previous / next SKU |
| `N` | Open **Register new product** modal |
| `ESC` | Close active modal or dialog |

---

## Configuration & Security Notes

- **Database Credentials:** Move `db_url` in `database.py` to an environment variable (e.g., `DATABASE_URL` loaded via `.env` and `os.getenv`) before pushing to a public repository.
- **Recommended `.gitignore` additions:** Ensure virtual environments, node modules, and environment files stay untracked:
  ```gitignore
  __pycache__/
  *.py[cod]
  fastshelf-venv/
  node_modules/
  frontend/dist/
  .env
  ```
- **Production CORS:** Vite's proxy only runs in development. When serving the built frontend separately from FastAPI, configure `CORSMiddleware` in `main.py` with your allowed frontend origin(s).

---

## Known Integration Notes

Before relying on full end-to-end updates and deletions against PostgreSQL, note these minor items in the current `main.py`:

1. **HTTP method mismatch on Update:** `frontend/src/services/productsApi.js` sends `PUT /products/{id}` and expects the updated product JSON object, while `main.py` currently defines `@app.patch("/products/{id}")` returning a plain string. Align the method and return `db_product` after `db.refresh(db_product)`.
2. **Unregistered Delete route:** `@app.delete("/products/{id}")` in `main.py` is currently indented inside `update_product`, so FastAPI does not register it at startup. Unindent `delete_product` to the top level.
3. **HTTP status codes:** Returning `"Product not found"` sends `200 OK`. Raise `HTTPException(status_code=404, detail="Product not found")` so client error handling catches missing records cleanly.
4. **Seed helper (`init_db`):** Replace `db.query(database_models.Product(**p.model_dump()))` with `db.add(...)`, close the session, and call `init_db()` on startup if you want automatic sample seeding.

---

## Roadmap

- [ ] Align `PUT /products/{id}` and top-level `DELETE /products/{id}` with proper `404` responses
- [ ] Environment-based configuration via `DATABASE_URL` / `.env`
- [ ] Printable barcode label export (SVG / PNG)
- [ ] USB/camera barcode scanner search input
- [ ] Automated backend tests (`pytest` + FastAPI `TestClient`)
- [ ] Database migrations with Alembic

---

## License

This project is released under the [MIT License](LICENSE).
