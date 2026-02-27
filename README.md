# 🏠 HostelOps
### Smart Hostel Complaint & Maintenance Management System
> Production Deployment — DevOps Milestone Project

---

## Quick Start

```bash
# 1. Configure environment
cp .env.example .env
# Set JWT_SECRET in .env

# 2. Build and start all services
docker-compose up --build -d

# 3. Create admin account
curl -X POST http://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@hostel.com","password":"Admin@1234","role":"admin"}'

# 4. Open browser
open http://localhost
```

## Tech Stack
- **Frontend**: React 18 (production build served by Nginx)
- **Backend**: Node.js + Express + JWT auth
- **Database**: MongoDB 6.0
- **Reverse Proxy**: Nginx
- **Containerization**: Docker + Docker Compose

## Features
- Student: Register, Login, Submit complaints (category + description + priority), Track status
- Admin: View all complaints, filter by category/status, update status with notes

## Architecture
See `docs/ARCHITECTURE.md` for full documentation including:
- Architecture diagram
- Nginx configuration explanation
- Dockerfile breakdown
- Networking & firewall strategy
- Serverful vs Serverless comparison
