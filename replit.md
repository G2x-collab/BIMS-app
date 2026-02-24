# BIMS Parent Portal

## Overview
A mobile parent portal for Bethel India Mission School (BIMS) that allows parents to check their child's attendance status and history by authenticating with email and an 8-digit password.

## Architecture
- **Frontend**: Expo React Native app (port 8081)
- **Backend**: Express.js API server (port 5000)
- **Database**: External Aiven PostgreSQL (connected via `AIVEN_DATABASE_URL` + `AIVEN_CA_CERT` secrets)

## Database Tables (External - Aiven PostgreSQL)
- `students`: uid, name, parent_phone, parent_email, password, department
- `attendance_system`: student_uid, scanned_at, status (Present/Late), scan_type (IN/OUT)

## Database Connection
- SSL connection using CA certificate from `AIVEN_CA_CERT` secret
- The `sslmode` param is stripped from URL and SSL is configured manually with `rejectUnauthorized: false` + CA cert
- Certificate is reformatted from single-line (spaces) to proper PEM format in `server/db.ts`

## Key Files
- `server/db.ts` - PostgreSQL pool connection to Aiven with SSL/CA cert handling
- `server/routes.ts` - API endpoints (login, health, latest attendance, history)
- `lib/auth-context.tsx` - React context for authentication state with AsyncStorage persistence
- `app/index.tsx` - Login screen (email + 8-digit password)
- `app/dashboard.tsx` - Dashboard with live status and attendance history
- `constants/colors.ts` - Red & white BIMS theme (#D32F2F primary)

## API Endpoints
- `GET /api/health` - Database connection health check
- `POST /api/auth/login` - Verify parent email + 8-digit password
- `GET /api/attendance/latest/:uid` - Latest attendance record
- `GET /api/attendance/history/:uid` - Full attendance history

## Theme
- Primary: #D32F2F (Red)
- Background: White
- Branding: Bethel India Mission School

## Environment Secrets
- `AIVEN_DATABASE_URL` - External Aiven PostgreSQL connection string
- `AIVEN_CA_CERT` - Aiven CA certificate for SSL (stored as single-line, reformatted at runtime)
