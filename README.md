# CareQueue

CareQueue is a full-stack clinic queue, appointment, doctor, and medicine inventory application.

## Project structure

- `backend/`: Spring Boot REST API with MySQL
- `frontend/`: React + Vite dashboard

## Quick start

1. Create the MySQL database:
   ```sql
   CREATE DATABASE carequeue_db;
   ```
2. Start the backend:
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
3. Start the frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.
