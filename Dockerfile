# Étape 1 : Build de l'application Vite + React + Tailwind v4
# Utilisation de node:22-slim (glibc) pour une compatibilité fiable x86_64 et ARM64
# avec les binaires natifs de Tailwind v4 (Oxide / LightningCSS).
FROM node:22-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Étape 2 : Serveur statique Nginx léger
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
