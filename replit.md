# BIMS Parent Portal

## Overview
A mobile parent portal for Bethel India Mission School (BIMS) that allows parents to check their child's attendance status and history by authenticating with the student's UID and their registered phone number.

## Architecture
- **Frontend**: Expo React Native app (port 8081)
- **Backend**: Express.js API server (port 5000)
- **Database**: External Aiven PostgreSQL (connected via `AIVEN_DATABASE_URL` secret)

## Database Tables (External - Aiven PostgreSQL)
- `students`: uid, name, parent_phone, department
- `attendance_system`: student_uid, scanned_at, status (Present/Late), scan_type (IN/OUT)

## Key Files
- `server/db.ts` - PostgreSQL pool connection to Aiven
- `server/routes.ts` - API endpoints (login, latest attendance, history)
- `lib/auth-context.tsx` - React context for authentication state with AsyncStorage persistence
- `app/index.tsx` - Login screen (UID + phone verification)
- `app/dashboard.tsx` - Dashboard with live status and attendance history
- `constants/colors.ts` - Red & white BIMS theme (#D32F2F primary)

## API Endpoints
- `POST /api/auth/login` - Verify student UID + parent phone
- `GET /api/attendance/latest/:uid` - Latest attendance record
- `GET /api/attendance/history/:uid` - Full attendance history

## Theme
- Primary: #D32F2F (Red)
- Background: White
- Branding: Bethel India Mission School

## Environment Secrets
- `AIVEN_DATABASE_URL` - External Aiven PostgreSQL connection string
