# Guía de Migración a Otro Servidor Compartido (Multi-Proyecto)

Este documento detalla el procedimiento completo para trasladar **Church Platform** a un nuevo servidor Linux (Debian/Ubuntu) donde convivirá con otras aplicaciones web y bases de datos.

---

## 1. Inventario de Artefactos a Respaldar desde el Servidor Origen

Antes de aprovisionar el nuevo servidor, respalda únicamente los 4 elementos con estado persistente del servidor actual (el código compilado se despliega automáticamente vía GitHub Actions):

| Elemento | Ruta en servidor origen | Propósito |
| :--- | :--- | :--- |
| Base de datos PostgreSQL | Base `church_platform` | Usuarios, roles, sermones, series, transmisiones, analíticas, horarios y tareas. |
| Imágenes WebP subidas | `/var/lib/church_platform/uploads/` | Portadas de sermones y series cargadas desde el panel administrativo. |
| Configuración y secretos | `/etc/church_platform/appsettings.Production.json` | Cadena de conexión, `Jwt:SecretKey`, credenciales SMTP (`Email`), `YouTubeApi` y `DailySalt`. |
| Certificados TLS | `/etc/ssl/church_platform/origin.crt` y `origin.key` | Certificado Origin CA de Cloudflare (o sustitúyelos por Certbot/Let's Encrypt). |

### Comandos de exportación en el servidor origen

```bash
# 1. Dump binario comprimido de PostgreSQL 17
sudo -u postgres pg_dump -Fc -d church_platform -f /tmp/church_platform.dump

# 2. Empaquetar portadas WebP subidas
sudo tar -czf /tmp/church_uploads.tar.gz -C /var/lib/church_platform uploads

# 3. Transferir los artefactos al equipo local o directamente al servidor destino (scp/rsync)
# Nota: copiar también /etc/church_platform/appsettings.Production.json y /etc/ssl/church_platform/origin.{crt,key}
```

> [!CAUTION]
> Elimina `/tmp/church_platform.dump` y `/tmp/church_uploads.tar.gz` en ambos servidores inmediatamente después de verificar la migración.

---

## 2. Aprovisionamiento del Nuevo Servidor Linux

### 2.1 Paquetes del sistema requeridos

Instala únicamente las dependencias nativas (sin Docker):

- **ASP.NET Core Runtime 10.0 (`aspnetcore-runtime-10.0`)** desde el repositorio oficial de Microsoft para Debian/Ubuntu.
- **PostgreSQL 17** (`postgresql-17`) — puede compartirse con otros proyectos usando un usuario y base de datos dedicados.
- **Nginx**, **`webp` (`cwebp`)** (para conversión de portadas públicas a WebP <= 10 MiB, sin necesidad de `ffmpeg`) y **rsync**:

```bash
sudo apt-get update
sudo apt-get install -y nginx webp rsync postgresql-17 aspnetcore-runtime-10.0
```

### 2.2 Usuario de sistema, directorios y permisos

```bash
# Usuario dedicado sin shell interactivo
sudo useradd --system --no-create-home --shell /usr/sbin/nologin churchapp

# Directorios de aplicación, estáticos, configuración y subidas WebP
sudo mkdir -p /opt/church_platform/backend \
              /var/www/church_platform \
              /etc/church_platform \
              /etc/ssl/church_platform \
              /var/lib/church_platform/uploads

sudo chown -R churchapp:churchapp /opt/church_platform/backend
sudo chown -R www-data:www-data /var/www/church_platform
sudo chown -R churchapp:www-data /var/lib/church_platform/uploads
sudo chmod -R g+rX /var/lib/church_platform/uploads
sudo chmod g+s /var/lib/church_platform/uploads
```

### 2.3 Permisos `sudoers` para el usuario de despliegue CI/CD

El workflow [deploy-lightsail.yml](../../.github/workflows/deploy-lightsail.yml) sincroniza binarios y reinicia servicios mediante SSH usando el usuario definido en el secreto `LIGHTSAIL_USER`. Si ese usuario no tiene `sudo` sin contraseña, crea una regla granular con `sudo visudo -f /etc/sudoers.d/church_platform_deploy` (reemplaza `<deploy_user>`):

```sudoers
<deploy_user> ALL=(root) NOPASSWD: /usr/bin/mkdir, /usr/bin/rsync, /usr/bin/chown, /usr/bin/chmod, /usr/bin/systemctl restart church_platform_api, /usr/bin/systemctl reload nginx, /usr/sbin/nginx -t
```

---

## 3. Restauración de Datos y Configuración

### 3.1 Base de datos PostgreSQL 17

```bash
# Crear rol y base de datos dedicados para Church Platform
sudo -u postgres psql <<'SQL'
CREATE USER church_admin WITH PASSWORD '<CONTRASENA_SEGURA>';
CREATE DATABASE church_platform OWNER church_admin;
SQL

# Restaurar el respaldo desde el servidor origen
sudo -u postgres pg_restore --no-owner --role=church_admin -d church_platform /tmp/church_platform.dump
```

### 3.2 Archivos de subidas, configuración y TLS

```bash
# 1. Restaurar imágenes WebP públicas
sudo tar -xzf /tmp/church_uploads.tar.gz -C /var/lib/church_platform
sudo chown -R churchapp:www-data /var/lib/church_platform/uploads
sudo chmod -R g+rX /var/lib/church_platform/uploads
sudo chmod g+s /var/lib/church_platform/uploads

# 2. Colocar configuración de producción (basada en deploy/lightsail/appsettings.Production.example.json)
sudo chown root:churchapp /etc/church_platform/appsettings.Production.json
sudo chmod 640 /etc/church_platform/appsettings.Production.json

# 3. Colocar certificados TLS
sudo chown root:root /etc/ssl/church_platform/origin.crt /etc/ssl/church_platform/origin.key
sudo chmod 644 /etc/ssl/church_platform/origin.crt
sudo chmod 600 /etc/ssl/church_platform/origin.key
```

---

## 4. Ajustes Críticos para Convivir con Otros Proyectos

Antes de activar los servicios en un servidor compartido, revisa estos **4 puntos** para evitar conflictos con otras aplicaciones:

### 4.1 Puerto interno de Kestrel (por defecto `127.0.0.1:5000`)

Verifica si el puerto `5000` ya está ocupado en el nuevo servidor con `ss -tlnp | grep 5000`. Si está en uso, elige otro puerto libre (por ejemplo `5010`) y actualízalo exactamente en estos **3 archivos**:

1. [church_platform_api.service](../../deploy/lightsail/church_platform_api.service): `Environment=ASPNETCORE_URLS=http://127.0.0.1:5010`
2. [nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf): `proxy_pass http://127.0.0.1:5010;` en `location ^~ /api/` y `location = /health`
3. [deploy-lightsail.yml](../../.github/workflows/deploy-lightsail.yml): las 3 líneas de verificación `curl ... http://127.0.0.1:5010/...`

### 4.2 Virtual Host de Nginx (sin catch-all `_`)

Al copiar [nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf) a `/etc/nginx/sites-available/church_platform` y enlazarlo en `/etc/nginx/sites-enabled/`:

- **Elimina el wildcard `_`** de `server_name` en ambos bloques (`80` y `443`) para que Nginx no capture tráfico de otros dominios alojados en el mismo servidor:
  ```nginx
  server_name ibss-ec.com www.ibss-ec.com;
  ```
- Si otro sitio en Nginx ya controla `worker_processes` en `/etc/nginx/nginx.conf`, respeta la configuración global del nuevo servidor (`auto` o el número acorde a la cantidad de vCPU).

### 4.3 PostgreSQL compartido

- El perfil de bajo consumo documentado en [Entorno Local, Variables y Despliegue](01-entorno-local-y-variables.md) (`shared_buffers = 64MB`, `max_connections = 35`) está dimensionado para un VPS de 1 GB dedicado.
- En un servidor compartido con más proyectos sobre la misma instancia de PostgreSQL, ajusta `max_connections` (por ejemplo `60` a `100`) y `shared_buffers` (~25% de la RAM del nuevo VPS), manteniendo siempre un usuario y una base de datos aislados por proyecto.

### 4.4 Cuotas de systemd para la API `.NET 10`

La unidad [church_platform_api.service](../../deploy/lightsail/church_platform_api.service) ya incorpora aislamiento por cgroup para que Church Platform nunca afecte a los proyectos vecinos:

- `DOTNET_gcServer=0`, `DOTNET_GCConserveMemory=9`, `DOTNET_GCHeapHardLimit=0x10000000` (heap máximo de 256 MiB)
- `MemoryHigh=320M`, `MemoryMax=480M`, `CPUQuota=75%`

### 4.5 Consideraciones para Servidores ARM64 / `aarch64` (ej. Oracle Cloud Always Free Ampere A1)

Si el servidor destino utiliza arquitectura **ARM64 (`aarch64`)** (por ejemplo, una instancia Oracle Cloud Ampere A1 de 4 vCPU y 24 GB RAM):

1. **Workflow de publicación ([deploy-lightsail.yml](../../.github/workflows/deploy-lightsail.yml)):** reemplaza `-r linux-x64` por `-r linux-arm64` (o elimina la bandera `-r` para publicar un binario framework-dependent portable entre `x64` y `arm64`).
2. **Runtime `.NET 10`:** instala el paquete `aspnetcore-runtime-10.0` correspondiente a `arm64` desde los repositorios oficiales de Microsoft o mediante `dotnet-install.sh --runtime aspnetcore --channel 10.0 --architecture arm64`.
3. **Firewall en Oracle Cloud (OCI):** abre los puertos TCP `80` y `443` tanto en la **Security List / Network Security Group (NSG)** de la consola de OCI como en el firewall interno del sistema operativo (`iptables`/`nftables`, ya que las imágenes Ubuntu/Debian de OCI bloquean tráfico entrante por defecto).
4. **PostgreSQL en servidor compartido de 24 GB RAM:** ajusta los parámetros de PostgreSQL al tamaño del nuevo equipo (por ejemplo `shared_buffers = 1GB` o `2GB`, `effective_cache_size = 6GB`, `max_connections = 100`), manteniendo un rol y una base de datos independientes por proyecto y conservando las cuotas `systemd` de la API para aislar cada aplicación.

Activa la unidad y Nginx en el nuevo servidor:

```bash
sudo ln -sf /etc/nginx/sites-available/church_platform /etc/nginx/sites-enabled/church_platform
sudo systemctl daemon-reload
sudo systemctl enable church_platform_api
sudo /usr/sbin/nginx -t
sudo systemctl reload nginx
```

---

## 5. Actualización de GitHub Actions, DNS y Verificación Final

1. **Actualizar secretos en GitHub (`Settings > Secrets and variables > Actions`):**
   - `LIGHTSAIL_HOST`: IP o hostname del nuevo servidor.
   - `LIGHTSAIL_USER`: usuario SSH de despliegue.
   - `LIGHTSAIL_SSH_KEY`: llave privada SSH autorizada en `~/.ssh/authorized_keys` del nuevo servidor.
2. **Disparar despliegue inicial:** ejecutar manualmente el workflow `Deploy to AWS Lightsail` (`workflow_dispatch`) desde la pestaña **Actions** de GitHub.
3. **Verificación previa al cambio de DNS (en el nuevo servidor):**
   ```bash
   systemctl is-active church_platform_api nginx postgresql
   curl -fsS http://127.0.0.1:5000/health
   curl -k -fsS -I -H "Host: ibss-ec.com" https://127.0.0.1/ | head -n 10
   curl -k -fsS -H "Host: ibss-ec.com" https://127.0.0.1/api/public/sermons/featured?recentCount=3 > /dev/null && echo "OK"
   ```
4. **Cambio de DNS:** actualizar el registro `A` de `ibss-ec.com` (y `www.ibss-ec.com`) en Cloudflare apuntando a la IP del nuevo servidor y validar el acceso HTTPS público, inicio de sesión (JWT/Passkeys), carga de una imagen WebP y visualización del mapa 3D en `/visitanos`.
