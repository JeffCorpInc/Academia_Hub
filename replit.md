# Academia Hub

## Overview

Academia Hub is a full-stack academic productivity application designed for students to manage their academic life. It provides task management, note-taking, resource organization, and lecture file management features with a clean, modern interface. The application uses a React frontend with Express backend, PostgreSQL database, and session-based authentication supporting both local accounts and Google (Replit Auth) login.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers
- **Build Tool**: Vite with path aliases (@/ for client/src, @shared/ for shared)

The frontend follows a pages-based structure with reusable components. Protected routes check authentication status via the /api/user endpoint. Dark mode preference is persisted in localStorage.

### Backend Architecture
- **Framework**: Express 5 on Node.js with TypeScript
- **Authentication**: Passport.js with Local Strategy and session-based auth
- **Session Storage**: PostgreSQL-backed sessions via connect-pg-simple
- **Password Security**: Scrypt hashing with timing-safe comparison
- **API Design**: RESTful endpoints with Zod schema validation

The server uses a storage layer pattern (IStorage interface) that abstracts database operations, making it easier to test and swap implementations.

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: shared/schema.ts (shared between frontend and backend)
- **Migrations**: Drizzle Kit with migrations output to ./migrations
- **Connection**: Node-postgres (pg) pool

Tables: users_local (with role, gender, social links), tasks, notes, resources, lectures, replit_users (for Google auth), sessions - all with proper foreign key relationships to userId.

File uploads stored in `uploads/lectures/{userId}/` and `uploads/avatars/` directories. Multer handles multipart file uploads with 100MB limit for lectures and 5MB for avatars. PDFs open inline in browser; other formats trigger download.

### Shared Code
- **Location**: /shared directory
- **Purpose**: Contains database schema (schema.ts) and API route definitions (routes.ts)
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod

### Build System
- **Development**: tsx for TypeScript execution, Vite dev server with HMR
- **Production**: Custom build script using esbuild for server bundling, Vite for client
- **Output**: dist/public for client assets, dist/index.cjs for server

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via DATABASE_URL environment variable
- **Session Store**: PostgreSQL table for session persistence (auto-created)

### Authentication
- **Session Secret**: SESSION_SECRET environment variable (fallback provided for development)
- **Cookie Duration**: 30 days

### UI Components
- **Radix UI**: Headless component primitives for accessibility
- **Lucide React**: Icon library
- **date-fns**: Date formatting and manipulation
- **embla-carousel-react**: Carousel functionality
- **vaul**: Drawer component
- **cmdk**: Command palette
- **recharts**: Chart components

### Development Tools
- **Replit Plugins**: Runtime error overlay, cartographer, dev banner (Replit-specific)
- **TypeScript**: Strict mode enabled with bundler module resolution