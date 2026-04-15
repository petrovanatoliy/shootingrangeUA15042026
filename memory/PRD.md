# Shooting Range UA - PRD

## Original Problem Statement
Deploy Shooting Range mobile app backend on Emergent platform. Connect Expo Go mobile app to the backend via HTTPS URL. Fix exp:// vs exps:// protocol issues and port accessibility problems for Expo Go.

## Architecture
- **Backend**: FastAPI (Python) on port 8001 with MongoDB
- **Frontend**: React Native / Expo SDK 54 mobile app  
- **Proxy**: Custom Node.js proxy on port 3000 that forwards to Metro (port 8081) and rewrites manifest URLs
- **Database**: MongoDB (local, no auth needed)
- **External URL**: `https://4b609c9b-18f9-49e4-9650-c5b9be14d1a1.preview.emergentagent.com`

## What's Been Implemented (2026-04-15)
1. Backend deployed with proper .env (MONGO_URL, DB_NAME)
2. Frontend .env created with EXPO_PUBLIC_BACKEND_URL pointing to Emergent preview URL
3. Custom expo-proxy.js that:
   - Starts Metro bundler on port 8081
   - Runs proxy on port 3000 (Emergent expects this)
   - Rewrites manifest URLs to remove port numbers
   - Handles WebSocket upgrade for hot reload
4. All hardcoded fallback URLs updated to correct Emergent preview URL
5. Demo seed data loaded (4 catalogs, 3 products, 3 services, 2 masters, 4 loyalty rules)
6. 100% backend test pass rate (12/12 tests)

### Bug Fix (2026-04-15): Logout не працював
- **Проблема**: `router.replace('/')` з вкладених навігаторів (Tabs/Stack) не виходив на головний екран
- **Виправлення**:
  - `user/profile.tsx`: Додано `router.dismissAll()` перед `router.replace('/')` + `AsyncStorage.multiRemove`
  - `admin/dashboard.tsx`: Аналогічне виправлення для адмін-логауту
  - `index.tsx`: Замінено `useEffect` + `checked` flag на `useFocusEffect` — тепер auth перевіряється кожен раз при фокусі на екрані
  - Конвертовано всі `.tsx`/`.ts` файли з Windows CRLF в Unix LF

## User Personas
- **Admin**: Manages catalogs, products, services, masters, settings
- **User**: Browses products/services, adds to cart, places orders

## Core Requirements
- Backend API accessible via HTTPS ✅
- Expo Go compatible manifest (no port in URLs) ✅
- Mobile app connects to deployed backend ✅

## Prioritized Backlog
- P0: ✅ All done
- P1: Test on actual Expo Go device
- P2: Production deployment configuration
- P3: Push notifications, payment integration

## Next Tasks
1. User tests on phone with Expo Go
2. Fix any issues found during real device testing
3. Add features based on user feedback
