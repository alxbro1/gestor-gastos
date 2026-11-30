---
name: deploy
description: Instrucciones y procedimientos para el despliegue del backend en Ubuntu (DonWeb) con Docker y el frontend en Vercel.
---

# Procedimiento de Despliegue en Producción

## 1. Backend en Servidor Ubuntu (DonWeb)

### Requisitos Previos en el Servidor
- Servidor Ubuntu 22.04 / 24.04 con Docker Engine y Docker Compose instalados.
- Nginx instalado como reverse proxy.
- Certbot instalado para emisión de certificados SSL gratuitos con Let's Encrypt.
- Dominio o subdominio apuntando a la IP pública del servidor (ej. `api.tudominio.com`).

### Pasos de Despliegue
1. Clonar el repositorio en el servidor o copiar la carpeta del proyecto.
2. Crear el archivo `infra/.env` completando las contraseñas reales y secretos a partir de `infra/.env.example`:
   ```bash
   cp infra/.env.example infra/.env
   nano infra/.env
   ```
3. Construir e iniciar los contenedores de MySQL y la API:
   ```bash
   cd infra
   docker compose up -d --build
   ```
   El contenedor de la API ejecutará automáticamente las migraciones pendientes y el seed inicial al iniciar de forma segura y saludable.
4. Configurar Nginx copiando `infra/nginx/gastos.conf` a `/etc/nginx/sites-available/api.tudominio.com`:
   ```bash
   sudo cp infra/nginx/gastos.conf /etc/nginx/sites-available/api.tudominio.com
   sudo ln -s /etc/nginx/sites-available/api.tudominio.com /etc/nginx/sites-enabled/
   sudo certbot --nginx -d api.tudominio.com
   sudo systemctl reload nginx
   ```

## 2. Frontend en Vercel

1. Importar el repositorio Git en la plataforma de Vercel.
2. Configurar la carpeta raíz del proyecto (Root Directory) en `apps/web`.
3. Vercel detectará automáticamente Next.js y el gestor pnpm.
4. Definir la variable de entorno de producción:
   - `API_URL`: Dirección HTTPS pública del servidor Ubuntu configurado en el paso anterior (ej. `https://api.tudominio.com`).
5. Realizar el despliegue.

## 3. Almacenamiento en AWS S3

1. Crear un bucket privado en AWS S3 (ej. `gestor-gastos-comprobantes`).
2. Configurar las reglas de CORS en la pestaña de permisos del bucket utilizando el archivo `infra/s3/cors.json`.
3. Crear una política de IAM restringida utilizando la plantilla `infra/s3/iam-policy.json` y asociarla a un usuario con credenciales programáticas que se inyectarán en el archivo `.env` del servidor.
