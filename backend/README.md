# CareQueue Backend

## Prerequisites

- Java 17+
- MySQL 8+

## Database setup

Create the database once in MySQL:

```sql
CREATE DATABASE carequeue_db;
```

The application uses these environment variables:

| Variable | Default |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/carequeue_db` |
| `DB_USERNAME` | `root` |
| `DB_PASSWORD` | empty |

Example on Windows PowerShell:

```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
cd backend
.\mvnw.cmd spring-boot:run
```

The API runs at `http://localhost:8080`. `spring.jpa.hibernate.ddl-auto=update` creates and updates tables automatically.

## Verification

Use the Maven Wrapper so a global Maven installation is not required:

```powershell
cd backend
.\mvnw.cmd test-compile
```

## API endpoints

- `GET /api/doctors`
- `POST /api/doctors`
- `GET /api/appointments?date=YYYY-MM-DD&doctorId=1`
- `POST /api/appointments`
- `PATCH /api/appointments/{id}/status`
- `GET /api/medicines`
- `POST /api/medicines`
- `PATCH /api/medicines/{id}/stock`
- `GET /api/medicines/alerts`
