# Inventory Management System

Full-stack inventory management app.

**Stack:** React + TypeScript + Vite + Tailwind + Framer Motion (frontend) ·
Node.js + Express (backend) · MongoDB + Mongoose · JWT + bcrypt (auth)



## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env:
#   MONGODB_URI   -> your MongoDB Atlas connection string
#   JWT_SECRET    -> generate with: openssl rand -hex 32
npm run dev
```


### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

