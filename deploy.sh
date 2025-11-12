#!/bin/bash

# 🚀 DbSync Tool - Automated VPS Deployment Script
# Run this on your Ubuntu/Debian VPS

set -e  # Exit on error

echo "🚀 Starting DbSync Tool deployment..."
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Update system
echo -e "${YELLOW}📦 Updating system packages...${NC}"
sudo apt update
sudo apt upgrade -y

# Step 2: Install Node.js
echo -e "${YELLOW}📥 Installing Node.js 20.x...${NC}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    echo -e "${GREEN}✓ Node.js already installed${NC}"
fi

echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"

# Step 3: Install PM2
echo -e "${YELLOW}🔧 Installing PM2...${NC}"
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
else
    echo -e "${GREEN}✓ PM2 already installed${NC}"
fi

# Step 4: Install Nginx
echo -e "${YELLOW}🌐 Installing Nginx...${NC}"
if ! command -v nginx &> /dev/null; then
    sudo apt install -y nginx
else
    echo -e "${GREEN}✓ Nginx already installed${NC}"
fi

# Step 5: Create app directory
echo -e "${YELLOW}📁 Creating application directory...${NC}"
APP_DIR="/var/www/dbsync-tool"
sudo mkdir -p $APP_DIR
sudo chown -R $USER:$USER $APP_DIR

# Step 6: Navigate to app directory
cd $APP_DIR

# Step 7: Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
if [ -f "package.json" ]; then
    npm install
else
    echo -e "${RED}✗ package.json not found. Please upload your project files first.${NC}"
    exit 1
fi

# Step 8: Build application
echo -e "${YELLOW}🔨 Building application...${NC}"
npm run build

# Step 9: Create data directory
echo -e "${YELLOW}📂 Creating data directory...${NC}"
mkdir -p server/data

# Step 10: Create .env file if not exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📝 Creating .env file...${NC}"
    cat > .env << EOF
NODE_ENV=production
PORT=5000
EOF
    echo -e "${GREEN}✓ .env file created${NC}"
else
    echo -e "${GREEN}✓ .env file already exists${NC}"
fi

# Step 11: Start with PM2
echo -e "${YELLOW}🚀 Starting application with PM2...${NC}"
pm2 delete dbsync-tool 2>/dev/null || true
pm2 start dist/index.js --name "dbsync-tool" --time
pm2 save

# Step 12: Configure PM2 startup
echo -e "${YELLOW}⚡ Configuring PM2 startup...${NC}"
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp /home/$USER
pm2 save

# Step 13: Configure Nginx
echo -e "${YELLOW}🌐 Configuring Nginx...${NC}"
NGINX_CONFIG="/etc/nginx/sites-available/dbsync"

sudo tee $NGINX_CONFIG > /dev/null << 'EOF'
server {
    listen 80;
    server_name _;

    client_max_body_size 100M;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts for long-running migrations
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }
}
EOF

# Enable site
sudo ln -sf $NGINX_CONFIG /etc/nginx/sites-enabled/dbsync
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload Nginx
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx

# Step 14: Configure Firewall
echo -e "${YELLOW}🔥 Configuring firewall...${NC}"
if command -v ufw &> /dev/null; then
    sudo ufw allow 22/tcp   # SSH
    sudo ufw allow 80/tcp   # HTTP
    sudo ufw allow 443/tcp  # HTTPS
    sudo ufw --force enable
    echo -e "${GREEN}✓ Firewall configured${NC}"
else
    echo -e "${YELLOW}⚠ UFW not found, skipping firewall configuration${NC}"
fi

# Step 15: Get server info
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}🎉 Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "📍 Application running at:"
echo -e "   ${GREEN}http://$(curl -s ifconfig.me)${NC}"
echo -e "   ${GREEN}http://localhost:5000${NC}"
echo ""
echo -e "📊 PM2 Status:"
pm2 status
echo ""
echo -e "🔧 Useful Commands:"
echo -e "   ${YELLOW}pm2 status${NC}          - Check app status"
echo -e "   ${YELLOW}pm2 logs dbsync-tool${NC} - View logs"
echo -e "   ${YELLOW}pm2 restart dbsync-tool${NC} - Restart app"
echo -e "   ${YELLOW}pm2 stop dbsync-tool${NC} - Stop app"
echo ""
echo -e "🔒 Next Steps:"
echo -e "   1. Whitelist this server IP in your Hostinger MySQL"
echo -e "   2. Configure domain (optional): Edit /etc/nginx/sites-available/dbsync"
echo -e "   3. Setup SSL: sudo certbot --nginx -d yourdomain.com"
echo -e "   4. Add authentication for security"
echo ""
echo -e "${GREEN}✨ Your database sync tool is now live!${NC}"
