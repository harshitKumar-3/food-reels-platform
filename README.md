# 🍽️ Food Reels Platform

> A full-stack food discovery and online ordering platform built with the MERN stack (MongoDB, Express, React, Node.js), Socket.IO, and ImageKit CDN.

[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/atlas)
[![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?style=for-the-badge&logo=nodedotjs)](https://nodejs.org/)
[![GitHub](https://img.shields.io/badge/Source%20Code-GitHub-black?style=for-the-badge&logo=github)](https://github.com/harshitKumar-3/food-reels-platform)

---

## 🌟 Overview

**Food Reels** combines short-form vertical food videos with online food ordering. Customers can discover dishes through an immersive reel feed, like and save their favorite food items, interact through comments, and place orders directly from food reels.

Food partners can showcase their food items, manage their listings, and handle customer orders through a dedicated dashboard.

---

## ✨ Key Features

### 👤 Customer Experience (User Role)

- **Interactive Reel Feed:** Full-screen vertical video feed with smooth scrolling, automatic play/pause using `IntersectionObserver`, and sound controls.
- **Engagement System:** Like and bookmark food reels with persistent state.
- **Interactive Comments:** Read customer comments, share feedback, and delete your own comments.
- **Food Partner Discovery:** Navigate from food reels to a food partner's dedicated storefront and menu catalog.
- **Direct Ordering:**
  - Instant **Order Now** modal directly from a reel.
  - Multi-item cart with quantity adjustments and subtotal calculation.
  - Delivery details collection with country code phone selection.
- **Order Tracking:** Dedicated Orders page to view order history and status updates (**Placed → Preparing → Delivered / Cancelled**) using Socket.IO.

### 👨‍🍳 Food Partner Experience (Partner Role)

- **Creator Studio & Dashboard:** Manage food listings, view kitchen statistics, and access customer orders.
- **Cloud Media Uploads:** Video upload pipeline powered by **Multer** and **ImageKit CDN**.
- **Order Management:**
  - View incoming customer orders through the partner dashboard.
  - Update order statuses: **Preparing**, **Delivered**, and **Cancelled**.
  - Delivered and Cancelled orders are treated as terminal states.
- **Content Ownership:** Food partners can edit or delete their own food reels and manage comments with associated cleanup.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router, Axios, Socket.IO Client, CSS3 |
| **Backend** | Node.js, Express.js, Socket.IO, Multer, ImageKit Node SDK, Cookie-Parser |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **Authentication** | JWT (JSON Web Tokens), Bcrypt.js, HTTP-Only Cookies |
| **Media Storage** | ImageKit CDN |
| **Hosting** | Vercel (Frontend), Render (Backend), GitHub |

---

## 🔐 Security & Engineering Highlights

- **Role-Based Access Control (RBAC):** Separation between `user` and `food-partner` permissions.
- **Protected APIs:** Authentication middleware verifies user access before allowing protected operations.
- **Authentication:** JWT-based authentication with HTTP-only cookies.
- **Media Management:** ImageKit integration for food reel media uploads.
- **Real-Time Communication:** Socket.IO integration for order status updates.

---

## 📁 Repository Structure

```text
food-reels-platform/
├── Backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── db/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── styles/
│   │   └── utils/
│   ├── vercel.json
│   ├── package.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

---

## 📡 REST API Reference

### Authentication Routes (`/api/auth`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/user/register` | Register customer account |
| `POST` | `/api/auth/user/login` | Authenticate customer |
| `GET` | `/api/auth/user/logout` | Logout customer |
| `POST` | `/api/auth/food-partner/register` | Register food partner |
| `POST` | `/api/auth/food-partner/login` | Authenticate food partner |
| `GET` | `/api/auth/food-partner/logout` | Logout food partner |
| `GET` | `/api/auth/food-partner/profile` | Get partner profile |
| `GET` | `/api/auth/me` | Fetch authenticated profile and role |

### Food & Reels Routes (`/api/food`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/food` | Fetch food reels feed |
| `POST` | `/api/food` | Upload food reel |
| `DELETE` | `/api/food/:id` | Delete own food reel |
| `POST` | `/api/food/like` | Toggle like status |
| `POST` | `/api/food/save` | Toggle bookmark status |
| `GET` | `/api/food/save` | Retrieve saved reels |
| `GET` | `/api/food/food-partner/:id` | Fetch partner details and reels |
| `POST` | `/api/food/:id/comment` | Add a comment |
| `DELETE` | `/api/food/:id/comment/:commentId` | Delete own comment |

### Order Routes (`/api/orders`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/orders` | Place single or multi-item order |
| `GET` | `/api/orders/my-orders` | Fetch customer order history |
| `GET` | `/api/orders/partner-orders` | Fetch partner's incoming orders |
| `PATCH` | `/api/orders/:id/status` | Update order status |

Supported order statuses: `placed`, `preparing`, `delivered`, `cancelled`.

---

## ⚡ Local Development Setup

### Prerequisites

- Node.js (v18 or higher)
- npm
- MongoDB Atlas cluster connection string
- ImageKit account (Public Key, Private Key, URL Endpoint)

### 1. Clone Repository

```bash
git clone https://github.com/harshitKumar-3/food-reels-platform.git
cd food-reels-platform
```

### 2. Backend Configuration

```bash
cd Backend
npm install
```

Create a `.env` file inside the `Backend/` directory:

```env
PORT=3000
NODE_ENV=development
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret_key
CLIENT_URL=http://localhost:5173
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint
```

Start the backend:

```bash
npm start
```

Backend runs at `http://localhost:3000`.

### 3. Frontend Configuration

Open a separate terminal:

```bash
cd Frontend
npm install
```

Create a `.env` file inside the `Frontend/` directory:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## 🚀 Production Deployment Guide

### Deploying the Backend (Render)

1. Log in to [Render](https://render.com).
2. Select **New + → Web Service**.
3. Connect the GitHub repository: `harshitKumar-3/food-reels-platform`.
4. Configure the service:

   - **Root Directory:** `Backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

5. Add environment variables in the Render dashboard:

   - `NODE_ENV` = `production`
   - `MONGO_URI` = Your MongoDB Atlas connection string
   - `JWT_SECRET` = Your production secret
   - `CLIENT_URL` = Your deployed Vercel frontend URL
   - `IMAGEKIT_PUBLIC_KEY` = Your ImageKit public key
   - `IMAGEKIT_PRIVATE_KEY` = Your ImageKit private key
   - `IMAGEKIT_URL_ENDPOINT` = Your ImageKit URL endpoint

6. Click **Create Web Service**.
7. After successful deployment, copy your backend service URL.

Render automatically provides the `PORT` environment variable.

### Deploying the Frontend (Vercel)

1. Log in to [Vercel](https://vercel.com).
2. Select **Add New → Project**.
3. Import the `harshitKumar-3/food-reels-platform` repository.
4. Configure the project:

   - **Framework Preset:** Vite
   - **Root Directory:** `Frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

5. Add the environment variable:

   - `VITE_API_URL` = Your deployed Render backend URL

6. Click **Deploy**.
7. After deployment, update the Render `CLIENT_URL` with your actual Vercel frontend URL.

---

## 👨‍💻 Author

**Harshit Kumar**

- GitHub: [@harshitKumar-3](https://github.com/harshitKumar-3)
- Project Repository: [food-reels-platform](https://github.com/harshitKumar-3/food-reels-platform)

---

## 📄 License

This project is licensed under the MIT License.
