# 🚀 Database Sync Tool - Deployment Guide

## 📋 Pre-Deployment Checklist

- [ ] All features tested locally
- [ ] Database connections working (MySQL/PostgreSQL)
- [ ] Environment variables configured
- [ ] Build process tested
- [ ] Production database ready (if needed)

---

## 🎯 Deployment Options

### Option 1: **VPS/Cloud Server (Recommended)** ⭐
Best for: Full control, custom configuration, connecting to external databases

**Supported Platforms:**
- DigitalOcean Droplet
- AWS EC2
- Google Cloud Compute Engine
- Linode
- Vultr
- Your Hostinger VPS

**Steps:**

#### 1️⃣ **Build Your Application**

```bash
# Install dependencies
npm install

# Build frontend and backend
npm run build
```

This creates:
- `dist/public/` - Built React frontend
- `dist/index.js` - Bundled Express backend

#### 2️⃣ **Prepare Server Files**

Create a `.env` file for production:

```env
NODE_ENV=production
PORT=5000

# Optional: If using database for app state (currently file-based)
# DATABASE_URL=postgresql://user:pass@host:5432/dbname
```

#### 3️⃣ **Upload to Server**

Upload these files/folders to your VPS:
```
dist/                 # Built files
server/data/          # Connection configs (or create empty)
node_modules/         # Or run npm install on server
package.json
package-lock.json
.env
```

**OR** upload entire project and build on server:
```bash
# On server
git clone <your-repo>
cd DbSyncTool
npm install
npm run build
```

#### 4️⃣ **Install Node.js on Server**

```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify
node --version  # Should be v20.x or higher
```

#### 5️⃣ **Install PM2 (Process Manager)**

```bash
sudo npm install -g pm2

# Start your app
cd /path/to/DbSyncTool
pm2 start dist/index.js --name "dbsync-tool"

# Configure auto-start on reboot
pm2 startup
pm2 save
```

#### 6️⃣ **Setup Nginx Reverse Proxy**

```bash
sudo apt install nginx

# Create config
sudo nano /etc/nginx/sites-available/dbsync
```

Add this configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;  # or your server IP

    # Frontend
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Enable and start:

```bash
sudo ln -s /etc/nginx/sites-available/dbsync /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 7️⃣ **Setup SSL (Optional but Recommended)**

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

#### 8️⃣ **Configure Firewall**

```bash
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

**Access:** `http://your-domain.com` or `http://your-server-ip`

---

### Option 2: **Vercel (Frontend + Serverless)** 🌐

Best for: Quick deployment, serverless functions

⚠️ **Limitation:** Serverless functions have timeout limits (10s free, 60s pro). Database operations might timeout.

#### Steps:

1. **Install Vercel CLI:**
```bash
npm install -g vercel
```

2. **Create `vercel.json`:**

```json
{
  "version": 2,
  "builds": [
    {
      "src": "client/src/**",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist/public"
      }
    },
    {
      "src": "server/index.ts",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server/index.ts"
    },
    {
      "src": "/(.*)",
      "dest": "dist/public/$1"
    }
  ]
}
```

3. **Deploy:**
```bash
vercel --prod
```

---

### Option 3: **Railway** 🚂

Best for: Easy deployment, built-in database support

#### Steps:

1. Push code to GitHub
2. Go to [railway.app](https://railway.app)
3. Click "New Project" → "Deploy from GitHub"
4. Select your repository
5. Railway auto-detects Node.js and deploys

**Configure:**
- Add environment variables in Railway dashboard
- Set start command: `npm start`

---

### Option 4: **Render** 🎨

Best for: Free tier available, simple setup

#### Steps:

1. Go to [render.com](https://render.com)
2. Create "Web Service"
3. Connect GitHub repository
4. Configure:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Environment:** Node

---

### Option 5: **Heroku** 💜

#### Steps:

1. **Install Heroku CLI:**
```bash
npm install -g heroku
```

2. **Create Procfile:**
```
web: npm start
```

3. **Deploy:**
```bash
heroku login
heroku create your-app-name
git push heroku main
```

---

### Option 6: **Docker Container** 🐳

Best for: Consistent environments, containerized deployment

#### Create `Dockerfile`:

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy built files
COPY dist ./dist
COPY server/data ./server/data

# Expose port
EXPOSE 5000

# Start app
CMD ["npm", "start"]
```

#### Create `.dockerignore`:

```
node_modules
client/src
server
*.ts
*.md
.git
.env
```

#### Build and Run:

```bash
# Build
npm run build
docker build -t dbsync-tool .

# Run
docker run -p 5000:5000 -v $(pwd)/server/data:/app/server/data dbsync-tool
```

#### Deploy to Cloud:
- **Docker Hub** → Pull on any server
- **AWS ECS** → Elastic Container Service
- **Google Cloud Run** → Serverless containers
- **Azure Container Instances**

---

## 🔧 Production Optimizations

### 1. Environment Variables

Create `.env.production`:

```env
NODE_ENV=production
PORT=5000
LOG_LEVEL=error

# If using database for storage
DATABASE_URL=postgresql://...

# Security
SESSION_SECRET=your-random-secret-here
```

### 2. Update `package.json` Scripts

```json
{
  "scripts": {
    "dev": "NODE_ENV=development tsx server/index.ts",
    "build": "vite build && esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist",
    "start": "NODE_ENV=production node dist/index.js",
    "check": "tsc"
  }
}
```

### 3. Add Logging (Optional)

Install Winston:
```bash
npm install winston
```

### 4. Security Headers

Add to `server/index.ts`:

```typescript
import helmet from 'helmet';
app.use(helmet());
```

---

## 🎯 Recommended Approach for Your Use Case

Given that your tool connects to **external databases** (Hostinger MySQL, local MySQL), I recommend:

### ✅ **Best Choice: VPS Deployment (Option 1)**

**Why?**
- Full control over network configuration
- Can whitelist server IP in Hostinger MySQL
- No timeout limits on database operations
- Can connect to any external database
- Persistent file storage for `server/data/`

**Recommended VPS Providers:**
1. **DigitalOcean** - $6/month droplet (easiest)
2. **Hostinger VPS** - Since you already use Hostinger for MySQL
3. **Linode** - Good performance, simple pricing
4. **Vultr** - Multiple datacenter locations

### 📝 Quick Start with DigitalOcean:

1. Create $6/month droplet (Ubuntu 24.04)
2. SSH into server
3. Run deployment script (I'll create this for you)
4. Access via `http://your-droplet-ip:5000`
5. Optional: Point domain and setup SSL

---

## 🚨 Important Security Notes

### ⚠️ Database Credentials Security

Your tool stores database credentials in `server/data/connections.json`. For production:

**Option A: Encrypt credentials**
- Add encryption for stored passwords
- Use `crypto` module to encrypt/decrypt

**Option B: Environment variables**
- Store sensitive connections as env vars
- Don't commit `server/data/` to git

**Option C: Use secrets manager**
- AWS Secrets Manager
- HashiCorp Vault
- Doppler

### 🔒 Access Control

Currently no authentication. Consider adding:
- Basic HTTP authentication
- JWT tokens
- OAuth providers

---

## 📊 Post-Deployment Checklist

- [ ] Test all database connections from deployed server
- [ ] Verify Hostinger MySQL IP whitelist includes server IP
- [ ] Test schema comparison functionality
- [ ] Test migration execution
- [ ] Test rollback functionality
- [ ] Test data transfer
- [ ] Setup monitoring (PM2 monitoring, UptimeRobot, etc.)
- [ ] Setup backups for `server/data/`
- [ ] Configure HTTPS/SSL
- [ ] Test on mobile devices
- [ ] Document the deployed URL

---

## 🆘 Troubleshooting

### Issue: "Cannot connect to MySQL"
- Whitelist your server's IP in Hostinger/cPanel
- Check firewall rules: `sudo ufw status`
- Verify MySQL port 3306 is accessible

### Issue: "ENOENT: no such file or directory"
- Ensure `server/data/` directory exists
- Check file permissions: `chmod 755 server/data`

### Issue: "Port 5000 already in use"
- Find process: `lsof -i :5000`
- Kill process: `kill -9 <PID>`
- Or change port in `.env`

---

## 📱 Need Help?

Want me to:
- Create an automated deployment script?
- Setup Docker Compose with database?
- Configure specific platform (Vercel/Railway/etc)?
- Add authentication layer?

Just let me know! 🚀
