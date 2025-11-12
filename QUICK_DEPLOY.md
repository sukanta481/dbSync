# 🚀 Quick Deploy Commands

## Local Testing (Windows)

```bash
# Build
npm run build

# Start production server
npm start
```

Access at: http://localhost:5000

---

## VPS Deployment (Ubuntu/Debian)

### Option A: Automated Script

1. **Upload files to server:**
```bash
# On your local machine
scp -r * root@your-server-ip:/var/www/dbsync-tool/
```

2. **Run deployment script:**
```bash
# SSH into server
ssh root@your-server-ip

# Run script
cd /var/www/dbsync-tool
chmod +x deploy.sh
./deploy.sh
```

### Option B: Manual Steps

```bash
# SSH into server
ssh root@your-server-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Navigate to app directory
cd /var/www/dbsync-tool

# Install dependencies and build
npm install
npm run build

# Install PM2
sudo npm install -g pm2

# Start app
pm2 start dist/index.js --name dbsync-tool
pm2 save
pm2 startup

# Install and configure Nginx (optional)
sudo apt install nginx
# Edit /etc/nginx/sites-available/default to proxy to port 5000
sudo systemctl restart nginx

# Configure firewall
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 22
sudo ufw enable
```

---

## Docker Deployment

### Local Docker

```bash
# Build image
docker build -t dbsync-tool .

# Run container
docker run -p 5000:5000 -v %cd%\server\data:/app/server/data dbsync-tool
```

### Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## Cloud Platform Deployments

### Railway.app

1. Push code to GitHub
2. Go to https://railway.app
3. Click "New Project" → "Deploy from GitHub"
4. Select repository
5. Environment variables will be auto-detected
6. Deploy!

### Render.com

1. Connect GitHub repository
2. Create "Web Service"
3. **Build Command:** `npm install && npm run build`
4. **Start Command:** `npm start`
5. Deploy!

### Vercel

```bash
npm install -g vercel
vercel --prod
```

### Heroku

```bash
# Create Procfile with: web: npm start
echo "web: npm start" > Procfile

# Deploy
heroku login
heroku create your-app-name
git push heroku main
```

---

## Post-Deployment

### 1. Whitelist Server IP in Hostinger

1. Login to Hostinger cPanel
2. Go to "Remote MySQL"
3. Add your server's IP address
4. Save

### 2. Test Connection

Visit: `http://your-server-ip/` or `http://your-domain.com/`

### 3. Setup SSL (Optional)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## Useful Commands

### PM2 Management

```bash
pm2 status              # Check status
pm2 logs dbsync-tool    # View logs
pm2 restart dbsync-tool # Restart
pm2 stop dbsync-tool    # Stop
pm2 delete dbsync-tool  # Remove
pm2 save                # Save current processes
```

### Nginx

```bash
sudo nginx -t                  # Test configuration
sudo systemctl restart nginx   # Restart
sudo systemctl status nginx    # Check status
```

### Docker

```bash
docker ps                           # List running containers
docker logs <container-id>          # View logs
docker exec -it <container-id> sh   # Enter container
docker-compose restart              # Restart all services
```

---

## Troubleshooting

### Can't connect to database
- Check firewall: `sudo ufw status`
- Whitelist server IP in database host
- Verify port 3306/5432 is open

### Port already in use
```bash
# Find process
lsof -i :5000

# Kill process
kill -9 <PID>
```

### Permission denied on server/data
```bash
chmod -R 755 server/data
chown -R $USER:$USER server/data
```
