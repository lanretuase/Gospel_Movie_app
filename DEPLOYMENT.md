# 🚀 Deployment Guide

This guide covers different deployment options for the Gospel Movies streaming platform.

## Table of Contents
- [Local Development](#local-development)
- [Docker Deployment](#docker-deployment)
- [Production Deployment](#production-deployment)
- [Cloud Platforms](#cloud-platforms)
- [Database Setup](#database-setup)
- [Environment Variables](#environment-variables)
- [SSL/HTTPS Setup](#sslhttps-setup)

## Local Development

### Prerequisites
- Python 3.8 or higher
- pip
- Git

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/lanretuase/Gospel_Movie_app.git
   cd Gospel_Movie_app
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configurations
   ```

5. **Run the application**
   ```bash
   python main.py
   ```

6. **Access the application**
   ```
   http://localhost:5000
   ```

## Docker Deployment

### Using Docker Compose (Recommended)

1. **Prerequisites**
   - Docker
   - Docker Compose

2. **Build and run**
   ```bash
   docker-compose up -d
   ```

3. **View logs**
   ```bash
   docker-compose logs -f
   ```

4. **Stop services**
   ```bash
   docker-compose down
   ```

### Manual Docker Deployment

1. **Build the image**
   ```bash
   docker build -t gospel-movies:latest .
   ```

2. **Run the container**
   ```bash
   docker run -d \
     -p 5000:5000 \
     -e SECRET_KEY="your-secret-key" \
     -e DATABASE_URL="postgresql://user:pass@host:5432/dbname" \
     --name gospel-movies \
     gospel-movies:latest
   ```

3. **Check logs**
   ```bash
   docker logs -f gospel-movies
   ```

## Production Deployment

### Prerequisites
- Ubuntu 20.04 LTS or later (recommended)
- PostgreSQL 13+
- Nginx
- Domain name with DNS configured
- SSL certificate (Let's Encrypt recommended)

### Step-by-Step Production Setup

#### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install required packages
sudo apt install -y python3-pip python3-venv nginx postgresql postgresql-contrib certbot python3-certbot-nginx redis-server
```

#### 2. Database Setup

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE DATABASE gospel_movies;
CREATE USER gospel_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE gospel_movies TO gospel_user;
\q
```

#### 3. Application Setup

```bash
# Clone repository
cd /var/www
sudo git clone https://github.com/lanretuase/Gospel_Movie_app.git gospel-movies
cd gospel-movies

# Set ownership
sudo chown -R $USER:$USER /var/www/gospel-movies

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
pip install gunicorn psycopg2-binary
```

#### 4. Configure Environment

```bash
# Create .env file
cp .env.example .env
nano .env
```

**Production .env configuration:**
```env
SECRET_KEY=your-very-secure-random-secret-key
FLASK_ENV=production
DATABASE_URL=postgresql://gospel_user:your_secure_password@localhost:5432/gospel_movies
REDIS_URL=redis://localhost:6379/0

# Stripe
STRIPE_PUBLISHABLE_KEY=pk_live_your_key
STRIPE_SECRET_KEY=sk_live_your_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Email
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password

# Security
FORCE_HTTPS=true
SESSION_COOKIE_SECURE=true
```

#### 5. Create Systemd Service

```bash
sudo nano /etc/systemd/system/gospel-movies.service
```

**Service configuration:**
```ini
[Unit]
Description=Gospel Movies Gunicorn Application
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/gospel-movies
Environment="PATH=/var/www/gospel-movies/venv/bin"
ExecStart=/var/www/gospel-movies/venv/bin/gunicorn -w 4 -b 127.0.0.1:8000 main:app

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl enable gospel-movies
sudo systemctl start gospel-movies
sudo systemctl status gospel-movies
```

#### 6. Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/gospel-movies
```

**Nginx configuration:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /static {
        alias /var/www/gospel-movies/static;
        expires 30d;
    }

    location /uploads {
        alias /var/www/gospel-movies/static/uploads;
        expires 30d;
    }

    client_max_body_size 500M;
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/gospel-movies /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 7. SSL Setup with Let's Encrypt

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

#### 8. Setup Celery for Background Tasks

```bash
sudo nano /etc/systemd/system/celery.service
```

```ini
[Unit]
Description=Celery Service
After=network.target

[Service]
Type=forking
User=www-data
Group=www-data
WorkingDirectory=/var/www/gospel-movies
Environment="PATH=/var/www/gospel-movies/venv/bin"
ExecStart=/var/www/gospel-movies/venv/bin/celery -A main.celery worker --loglevel=info

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable celery
sudo systemctl start celery
```

## Cloud Platforms

### Heroku Deployment

1. **Install Heroku CLI**
   ```bash
   curl https://cli-assets.heroku.com/install.sh | sh
   ```

2. **Login and create app**
   ```bash
   heroku login
   heroku create gospel-movies-app
   ```

3. **Add PostgreSQL**
   ```bash
   heroku addons:create heroku-postgresql:hobby-dev
   ```

4. **Set environment variables**
   ```bash
   heroku config:set SECRET_KEY=your-secret-key
   heroku config:set FLASK_ENV=production
   ```

5. **Deploy**
   ```bash
   git push heroku main
   ```

### AWS Deployment

1. **EC2 Instance Setup**
   - Launch Ubuntu 20.04 instance
   - Configure security groups (ports 80, 443, 22)
   - Follow production deployment steps above

2. **RDS Database**
   - Create PostgreSQL RDS instance
   - Update DATABASE_URL in .env

3. **S3 for Media Storage**
   - Create S3 bucket
   - Configure AWS credentials
   - Update CDN_URL in .env

### DigitalOcean Deployment

1. **Create Droplet**
   - Ubuntu 20.04
   - At least 2GB RAM
   - Follow production deployment steps

2. **Managed Database**
   - Create PostgreSQL database
   - Update connection string

## Database Setup

### PostgreSQL Production

```sql
-- Connect to PostgreSQL
psql -U postgres

-- Create database
CREATE DATABASE gospel_movies;

-- Create user
CREATE USER gospel_user WITH PASSWORD 'secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE gospel_movies TO gospel_user;

-- Enable extensions
\c gospel_movies
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### Database Migration

```bash
# Backup existing database
pg_dump gospel_movies > backup.sql

# Restore to new database
psql gospel_movies_new < backup.sql
```

## Environment Variables

### Required Variables

```env
SECRET_KEY=                 # Flask secret key
FLASK_ENV=                  # development/production
DATABASE_URL=               # Database connection string
```

### Optional Variables

```env
REDIS_URL=                  # Redis connection
STRIPE_PUBLISHABLE_KEY=     # Stripe public key
STRIPE_SECRET_KEY=          # Stripe secret key
MAIL_SERVER=                # Email server
MAIL_USERNAME=              # Email username
MAIL_PASSWORD=              # Email password
CDN_URL=                    # CDN URL for static files
AWS_ACCESS_KEY_ID=          # AWS access key
AWS_SECRET_ACCESS_KEY=      # AWS secret key
```

## SSL/HTTPS Setup

### Let's Encrypt (Free)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Manual SSL Certificate

1. Place certificate files in `/etc/ssl/certs/`
2. Update Nginx configuration
3. Restart Nginx

## Monitoring & Maintenance

### Log Management

```bash
# Application logs
sudo journalctl -u gospel-movies -f

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Database Backup

```bash
# Automated backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump gospel_movies > /backups/gospel_movies_$DATE.sql
```

### Updates

```bash
# Pull latest changes
cd /var/www/gospel-movies
git pull origin main

# Update dependencies
source venv/bin/activate
pip install -r requirements.txt

# Restart application
sudo systemctl restart gospel-movies
```

## Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   sudo lsof -i :5000
   sudo kill -9 <PID>
   ```

2. **Database connection failed**
   - Check DATABASE_URL
   - Verify PostgreSQL is running
   - Check firewall rules

3. **Static files not loading**
   - Check Nginx configuration
   - Verify file permissions
   - Clear browser cache

4. **500 Internal Server Error**
   - Check application logs
   - Verify environment variables
   - Check database connectivity

## Security Checklist

- [ ] Strong SECRET_KEY set
- [ ] Database credentials secured
- [ ] HTTPS enabled
- [ ] Firewall configured
- [ ] Regular backups scheduled
- [ ] Monitoring setup
- [ ] Error logging configured
- [ ] Rate limiting enabled
- [ ] CSRF protection active
- [ ] SQL injection prevention verified

## Support

For deployment issues:
- Email: support@gospelmovies.com
- GitHub Issues: https://github.com/lanretuase/Gospel_Movie_app/issues

---

**Last Updated:** 2024
