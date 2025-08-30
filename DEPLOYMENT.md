# Deployment Configuration Guide

## API-Driven Architecture

This application has been restructured to be completely API-driven, allowing for separate frontend and backend deployment.

## Deployment Options

### Option 1: Single Server Deployment (Current Setup)
- Both frontend and backend on the same Next.js server
- API Base URL: `http://localhost:3000` (development) or your domain (production)
- Suitable for: Small to medium applications, cost-effective hosting

### Option 2: Separate Server Deployment
- Frontend: Static build deployed on CDN/static hosting (Vercel, Netlify, etc.)
- Backend: API routes deployed on separate server (Railway, Render, AWS, etc.)

## Configuration for Separate Deployment

### Frontend Server (.env.local)
```bash
# Point to your backend API server
NEXT_PUBLIC_API_BASE_URL=https://your-backend-api-server.com
```

### Backend Server (.env.local)
```bash
# Database and external service configurations
DATABASE_URL=your_database_url
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key

# CORS configuration for frontend domain
CORS_ORIGIN=https://your-frontend-domain.com
```

## API Endpoints Available

### Mortgage API
- `POST /api/mortgage/calculate` - Calculate mortgage scenarios
- `POST /api/mortgage/export` - Generate Excel report

### Mutual Fund API
- `POST /api/mf/analyze` - Analyze mutual fund data
- `POST /api/mf/upload` - Upload fund data files
- `POST /api/mf/compare` - Compare multiple funds

## Frontend Features

### Completely API-Driven
- ✅ No client-side calculations
- ✅ All data processing via backend APIs
- ✅ Single Excel export button
- ✅ Proper error handling
- ✅ Loading states
- ✅ Auto-refresh on parameter changes

### Deployment Ready
- ✅ Environment-based API configuration
- ✅ CORS-ready for separate deployment
- ✅ Clean separation of concerns
- ✅ Scalable architecture

## Backend Features

### Robust API Design
- ✅ TypeScript interfaces for type safety
- ✅ Comprehensive error handling
- ✅ Excel generation with multiple sheets
- ✅ Efficient data processing
- ✅ Ready for horizontal scaling

## Testing Instructions

1. **Local Development**: APIs work on same server
2. **Separate Testing**: 
   - Deploy backend to staging server
   - Update `NEXT_PUBLIC_API_BASE_URL` in frontend
   - Test all API operations
3. **Production**: Deploy to separate servers with proper environment variables

## Benefits of This Architecture

1. **Scalability**: Frontend and backend can be scaled independently
2. **Performance**: Static frontend can be served from CDN
3. **Maintenance**: Easier to update and maintain separate codebases
4. **Cost Effective**: Frontend can be hosted on free static hosting
5. **Security**: API keys and sensitive data stay on backend server only
