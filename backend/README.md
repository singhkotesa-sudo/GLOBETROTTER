# GlobeTrotter Backend
1. Copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`.
2. Run `npm install`.
3. Run `npm run dev`.
4. API base URL: `http://localhost:5000/api`.

## Endpoints
- POST `/auth/register`
- POST `/auth/login`
- GET `/auth/me`
- GET/POST `/trips`
- GET/PUT/PATCH/DELETE `/trips/:id`
- POST `/trips/:id/stops`
- DELETE `/trips/:id/stops/:stopId`
- POST `/trips/:id/stops/:stopId/activities`
- PATCH/DELETE `/trips/:id/stops/:stopId/activities/:activityId`
- GET `/trips/stats`

Protected routes require `Authorization: Bearer <token>`.
