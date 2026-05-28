FROM node:22-alpine
WORKDIR /app

# Salin package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Salin semua source code
COPY . .

# NEXT_PUBLIC_* harus di-bake ke JS bundle saat build time.
# Ini adalah public/anon keys — AMAN untuk di-hardcode di Dockerfile.
# Secret keys (SERVICE_ROLE, GEMINI) di-inject via --set-env-vars (runtime only).
ENV NEXT_PUBLIC_SUPABASE_URL=https://thquqkbrgzkytbtyhwtz.supabase.co
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRocXVxa2JyZ3preXRidHlod3R6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2OTU1OTcsImV4cCI6MjA5NTI3MTU5N30.ZcsMia3TlKn6DxvTAg-7K6Rxs9EWDu04a0Vpgq2ktrM

# Build Next.js production
RUN npm run build

# Cloud Run inject PORT=8080 secara otomatis
ENV PORT=8080
EXPOSE 8080

CMD ["node_modules/.bin/next", "start", "-p", "8080"]
