# HostelOps — Deployment Documentation
## Smart Hostel Complaint & Maintenance Management System

---

## 1. Architecture Diagram (Text)

```
┌─────────────────────────────────────────────────────┐
│                    HOST MACHINE                      │
│                                                     │
│   Firewall: Only Port 80 open to internet           │
│                                                     │
│  ┌──────────────────────────────────────────────┐   │
│  │         Docker Internal Network (bridge)      │   │
│  │                                              │   │
│  │  ┌──────────┐   Port 80    ┌─────────────┐  │   │
│  │  │  CLIENT  │─────────────▶│    NGINX    │  │   │
│  │  │ (Browser)│              │ (container) │  │   │
│  │  └──────────┘              └──────┬──────┘  │   │
│  │                                   │         │   │
│  │              ┌────────────────────┤         │   │
│  │              │                    │         │   │
│  │        /api/* │           /*       │         │   │
│  │              ▼                    ▼         │   │
│  │  ┌──────────────────┐  ┌──────────────────┐ │   │
│  │  │    BACKEND       │  │    FRONTEND      │ │   │
│  │  │  Node/Express    │  │   React + Nginx  │ │   │
│  │  │  Port 5000       │  │   Port 80        │ │   │
│  │  │  (container)     │  │  (container)     │ │   │
│  │  └────────┬─────────┘  └──────────────────┘ │   │
│  │           │                                  │   │
│  │           ▼ Port 27017                       │   │
│  │  ┌──────────────────┐                        │   │
│  │  │    MONGODB       │                        │   │
│  │  │  (container)     │                        │   │
│  │  │  Data persisted  │                        │   │
│  │  │  via volume      │                        │   │
│  │  └──────────────────┘                        │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘

Port Exposure Summary:
  Host Port 80 → Nginx (ONLY public port)
  Internal 5000 → Backend (Docker network only)
  Internal 27017 → MongoDB (Docker network only)
  Internal 80 → Frontend container (Docker network only)
```

---

## 2. Project Structure

```
hostelops/
├── docker-compose.yml          ← Orchestrates all services
├── .env.example                ← Environment variable template
├── .gitignore
│
├── backend/
│   ├── Dockerfile
│   ├── server.js               ← Express app entry point
│   ├── package.json
│   ├── models/
│   │   ├── User.js             ← Student/Admin schema
│   │   └── Complaint.js        ← Complaint schema
│   ├── routes/
│   │   ├── auth.js             ← /api/auth/register, /api/auth/login
│   │   └── complaints.js       ← /api/complaints (CRUD)
│   └── middleware/
│       └── auth.js             ← JWT protect + adminOnly guards
│
├── frontend/
│   ├── Dockerfile              ← Multi-stage: build React → serve via Nginx
│   ├── nginx-spa.conf          ← SPA fallback (React Router support)
│   ├── package.json
│   └── src/
│       ├── App.js              ← Routes + protected route logic
│       ├── api.js              ← Axios with JWT interceptor
│       ├── context/
│       │   └── AuthContext.js  ← Global auth state
│       └── pages/
│           ├── Login.js
│           ├── Register.js
│           ├── StudentDashboard.js
│           └── AdminDashboard.js
│
└── nginx/
    ├── Dockerfile
    └── nginx.conf              ← Reverse proxy: routes /api/* and /*
```

---

## 3. How to Run

### Prerequisites
- Docker Desktop installed (includes docker-compose)
- Port 80 available on host machine

### Step 1 — Clone & Configure
```bash
git clone <your-repo-url>
cd hostelops
cp .env.example .env
# Edit .env and set a strong JWT_SECRET
```

### Step 2 — Build & Start All Containers
```bash
docker-compose up --build -d
```
This command:
1. Builds images for backend, frontend (React production build), and nginx
2. Pulls official MongoDB 6.0 image
3. Creates a Docker bridge network called `internal`
4. Starts all 4 containers with `restart: unless-stopped`

### Step 3 — Access the Application
Open browser: `http://localhost` (port 80)

### Step 4 — Create Admin Account
Admin accounts are created via API (security measure — no UI registration for admin):
```bash
curl -X POST http://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@hostel.com","password":"Admin@1234","role":"admin"}'
```

### Useful Commands
```bash
# View logs of all containers
docker-compose logs -f

# View logs of specific service
docker-compose logs -f backend

# Stop everything
docker-compose down

# Stop and remove volumes (DELETES all data)
docker-compose down -v

# Restart single service
docker-compose restart backend

# Check container status
docker-compose ps
```

---

## 4. Nginx Configuration Explained

```nginx
upstream backend  { server backend:5000;  }   # Docker DNS resolves service names
upstream frontend { server frontend:80;   }

server {
    listen 80;
    server_name _;    # Accept any hostname

    location /api/ {
        proxy_pass http://backend;             # All /api/* → Express container
        proxy_set_header X-Real-IP $remote_addr;   # Pass client IP
        proxy_set_header X-Forwarded-For ...;
    }

    location / {
        proxy_pass http://frontend;            # Everything else → React app
    }
}
```

**Request Flow:**

```
Browser → GET http://yourserver/api/complaints
         → Nginx receives on Port 80
         → Matches location /api/
         → Forwards to backend container on port 5000
         → Express handles, queries MongoDB
         → Response returns to Nginx → sent to browser

Browser → GET http://yourserver/
         → Nginx receives on Port 80
         → Matches location /
         → Forwards to frontend container (Nginx serving React build)
         → Returns index.html → React Router handles client-side routing
```

**Why Nginx as Reverse Proxy?**
- Single public entry point (Port 80) — simplifies firewall rules
- Hides internal service topology from clients
- Can add SSL termination, rate limiting, and caching at one place
- Decouples routing logic from application code

---

## 5. Dockerfile Explanations

### Backend Dockerfile (Multi-stage)
```dockerfile
FROM node:18-alpine AS builder   # Lightweight Alpine Linux image
WORKDIR /app
COPY package*.json ./
RUN npm install --production     # Only production dependencies
COPY . .

FROM node:18-alpine              # Fresh minimal image (no build tools)
WORKDIR /app
COPY --from=builder /app .       # Copy only what's needed
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser                     # Run as non-root for security
EXPOSE 5000
CMD ["node", "server.js"]
```

**Key points:**
- Multi-stage keeps final image small
- Non-root user reduces attack surface
- `--production` skips dev dependencies (nodemon etc.)
- Alpine Linux base = ~5MB vs ~300MB for full Debian

### Frontend Dockerfile (Multi-stage)
```dockerfile
FROM node:18-alpine AS builder
RUN npm run build               # Creates optimized production build

FROM nginx:alpine               # Serve static files with Nginx
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf
```

**Key points:**
- Node.js (used only to build) is NOT in the final image
- Final image only contains Nginx + static HTML/JS/CSS files
- `try_files $uri /index.html` enables React Router navigation

---

## 6. Networking & Firewall Strategy

### Docker Internal Network
All containers are connected to a single bridge network named `internal`. Docker's embedded DNS resolver maps service names to container IPs automatically. This means `backend` resolves to the backend container's IP within the network.

### Port Exposure Strategy

| Service   | Internal Port | Host Exposed | Reason                              |
|-----------|---------------|--------------|-------------------------------------|
| Nginx     | 80            | ✅ Port 80   | Only public entry point             |
| Backend   | 5000          | ❌ No        | Accessed only by Nginx internally   |
| Frontend  | 80            | ❌ No        | Accessed only by Nginx internally   |
| MongoDB   | 27017         | ❌ No        | Accessed only by Backend internally |

### Firewall Rules (UFW on Ubuntu)
```bash
# Install UFW if not present
sudo apt install ufw

# Set default: deny all incoming, allow all outgoing
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH (so you don't lock yourself out!)
sudo ufw allow 22/tcp

# Allow only HTTP on port 80 (our app)
sudo ufw allow 80/tcp

# If adding HTTPS later:
# sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Verify
sudo ufw status verbose
```

### Why NOT expose MongoDB or Backend directly?
- Exposing MongoDB publicly (port 27017) would allow attackers to query the database directly — a critical security risk
- Exposing the backend directly bypasses Nginx and any security headers or rate limiting configured there
- Defense in depth: even if the backend container is compromised, the attacker cannot reach the database from outside Docker's internal network

---

## 7. Production Readiness Checklist

### ✅ Container Lifecycle
- `restart: unless-stopped` ensures containers auto-restart on crash
- Named volumes (`mongo_data`) survive container restarts without data loss
- `depends_on` ensures correct startup order

### ✅ Logging Visibility
```bash
# View all logs live
docker-compose logs -f

# Backend logs with timestamps
docker-compose logs --timestamps backend

# Last 50 lines of nginx access log
docker exec hostelops-nginx tail -50 /var/log/nginx/hostelops_access.log
```

### ✅ Crash Resilience
- MongoDB: Mongoose reconnects automatically
- Backend: `restart: unless-stopped` + graceful error handling
- Nginx: Acts as buffer — if backend is temporarily down, Nginx returns 502 without crashing

### ✅ Environment-Based Configuration
All sensitive values are externalized:
```yaml
environment:
  JWT_SECRET: ${JWT_SECRET}   # Read from .env file, never hardcoded
  MONGO_URI: mongodb://mongo:27017/hostelops
  NODE_ENV: production
```

---

## 8. API Reference

### Auth Endpoints
| Method | Endpoint             | Access  | Description        |
|--------|----------------------|---------|--------------------|
| POST   | /api/auth/register   | Public  | Register new user  |
| POST   | /api/auth/login      | Public  | Login, get JWT     |
| GET    | /api/health          | Public  | Health check       |

### Complaint Endpoints
| Method | Endpoint                | Access     | Description              |
|--------|-------------------------|------------|--------------------------|
| POST   | /api/complaints         | Student    | Submit complaint         |
| GET    | /api/complaints/my      | Student    | View own complaints      |
| GET    | /api/complaints         | Admin      | View all + filter        |
| PUT    | /api/complaints/:id     | Admin      | Update status/note       |

**Auth Header:** `Authorization: Bearer <token>`

**Complaint Filters (Admin GET):**
- `?category=Plumbing`
- `?status=Pending`
- `?category=Electrical&status=In+Progress`

---

## 9. Serverful vs Serverless Comparison

| Aspect               | Serverful (This Project)               | Serverless (e.g. AWS Lambda)          |
|----------------------|----------------------------------------|---------------------------------------|
| **Deployment**       | Docker containers on a VM/VPS          | Functions deployed to cloud provider  |
| **Server management**| You manage OS, Docker, uptime          | Provider manages all infrastructure   |
| **Cost model**       | Fixed cost (pay for server 24/7)       | Pay per invocation (cost-effective for low traffic) |
| **Cold starts**      | No cold start — always running         | Cold start delay on first request     |
| **State**            | Stateful — containers persist in memory| Stateless — no shared memory          |
| **Database**         | MongoDB container on same host         | Must use managed DB (RDS, DynamoDB)   |
| **Scaling**          | Manual or container orchestration      | Auto-scales automatically             |
| **Suitable for**     | Predictable load, full control needed  | Event-driven, variable/unpredictable traffic |
| **Debugging**        | Direct SSH access, docker logs         | Cloud-provider observability tools    |
| **This project fit** | ✅ Ideal — college hostel = predictable load, learning DevOps | ❌ Overkill — adds complexity without benefit at this scale |

**Conclusion:** For this project, serverful deployment with Docker is the right choice. It gives full control, teaches core DevOps concepts (containers, networking, reverse proxy), and is cost-effective for a fixed user base like a college hostel.
