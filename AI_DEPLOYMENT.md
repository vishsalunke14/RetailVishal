# AI Service Production Deployment Guide

This guide explains how to deploy the AI service to your production server (`ai.retailbilling.ltd`).

## ✅ Pre-Deployment Checklist

- [ ] Server has Python 3.8+ installed
- [ ] PostgreSQL database is accessible from server
- [ ] Nginx is configured for WebSocket support
- [ ] SSL certificate is installed (`ai.retailbilling.ltd`)

---

## 📦 Step 1: Install Dependencies

SSH into your production server and navigate to the AI service directory:

```bash
cd /path/to/your/project/ai
```

Install all required packages:

```bash
pip install -r requirements.txt
```

Or if using a virtual environment (recommended):

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

**Required packages:**
- `psycopg2-binary>=2.9.11` - PostgreSQL driver
- `SpeechRecognition==3.10.0` - Speech recognition
- `gTTS==2.5.1` - Text-to-speech
- `pygame==2.6.1` - Audio playback
- `python-dotenv==1.0.1` - Environment variables
- `fastapi` - Web framework
- `uvicorn[standard]` - ASGI server with WebSocket support
- `websockets` - WebSocket library
- `audioop-lts` - Audio operations (for Python 3.13+)

---

## ⚙️ Step 2: Configure Environment Variables

Create a `.env` file in the `ai/` directory:

```bash
cd ai
nano .env  # or use your preferred editor
```

Add your production database credentials:

```bash
# Production Database Configuration
DB_HOST=your-production-db-host
DB_PORT=5432
DB_NAME=RetailBilling
DB_USER=your_production_user
DB_PASSWORD=your_production_password

# Environment
ENV=production
```

**Important:** Make sure `.env` is in `.gitignore` and never commit it to git!

---

## 🚀 Step 3: Run the Service

### Option A: Direct Run (Development/Testing)

```bash
cd ai
uvicorn api:app --host 0.0.0.0 --port 8000
```

### Option B: Production with Multiple Workers (Recommended)

```bash
cd ai
uvicorn api:app --host 0.0.0.0 --port 8000 --workers 4
```

### Option C: Using systemd Service (Recommended for Production)

Create a systemd service file:

```bash
sudo nano /etc/systemd/system/ai-service.service
```

Add the following content:

```ini
[Unit]
Description=Retail Billing AI Service
After=network.target

[Service]
Type=simple
User=your-username
WorkingDirectory=/path/to/your/project/ai
Environment="PATH=/path/to/venv/bin"
ExecStart=/path/to/venv/bin/uvicorn api:app --host 0.0.0.0 --port 8000 --workers 4
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable ai-service
sudo systemctl start ai-service
sudo systemctl status ai-service
```

---

## 🔧 Step 4: Configure Nginx for WebSocket Support

Your Nginx configuration should include WebSocket support. Here's the recommended configuration:

```nginx
server {
    server_name ai.retailbilling.ltd;
    listen 443 ssl;
    
    ssl_certificate /etc/letsencrypt/live/ai.retailbilling.ltd/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/ai.retailbilling.ltd/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # WebSocket routes (MUST come before location /)
    location /ws/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        
        # WebSocket upgrade headers
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        # Standard proxy headers
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket timeouts (longer than default)
        proxy_read_timeout 86400;
        proxy_send_timeout 86400;
        
        # CRITICAL for audio: Disable buffering for real-time WebSocket streaming
        proxy_buffering off;
        
        # Increase buffer sizes for large base64-encoded audio messages
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 512k;
        
        # Maximum body size for HTTP upgrade request
        client_max_body_size 10M;
    }

    # Default API routes
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Standard timeouts
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        
        # For regular HTTP requests (if needed)
        client_max_body_size 10M;
    }
}

# HTTP to HTTPS redirect
server {
    listen 80;
    server_name ai.retailbilling.ltd;
    return 301 https://$host$request_uri;
}
```

**Important Notes:**
1. **Order matters**: `/ws/` location block MUST come before `/` location block
2. **WebSocket headers**: `Upgrade` and `Connection` headers are essential
3. **Timeouts**: WebSocket connections need longer timeouts (86400 seconds = 24 hours)

After updating Nginx config:

```bash
sudo nginx -t  # Test configuration
sudo systemctl reload nginx  # Reload if test passes
```

---

## ✅ Step 5: Verify Deployment

### 1. Check HTTP Endpoint

```bash
curl https://ai.retailbilling.ltd/
```

Expected response:
```json
{"message":"Voice Billing API is running!"}
```

### 2. Check WebSocket Connection

You can test WebSocket using `wscat` (install with `npm install -g wscat`):

```bash
wscat -c wss://ai.retailbilling.ltd/ws/add_item/en-IN
```

Or use a browser console:

```javascript
const ws = new WebSocket('wss://ai.retailbilling.ltd/ws/add_item/en-IN');
ws.onopen = () => console.log('Connected!');
ws.onmessage = (e) => console.log('Message:', e.data);
ws.send(JSON.stringify({ user_id: 1 }));
```

### 3. Check Service Status

If using systemd:

```bash
sudo systemctl status ai-service
```

Check logs:

```bash
sudo journalctl -u ai-service -f  # Follow logs
sudo journalctl -u ai-service -n 100  # Last 100 lines
```

---

## 🔍 Troubleshooting

### WebSocket Connection Fails

1. **Check Nginx logs:**
   ```bash
   sudo tail -f /var/log/nginx/error.log
   ```

2. **Check if service is running:**
   ```bash
   sudo systemctl status ai-service
   curl http://127.0.0.1:8000/  # Should work locally
   ```

3. **Verify WebSocket headers:**
   - Make sure `Upgrade` and `Connection` headers are set in Nginx config
   - Check that `/ws/` location comes before `/` location

4. **Check firewall:**
   ```bash
   sudo ufw status
   # Make sure ports 80 and 443 are open
   ```

### Database Connection Errors

1. **Check database credentials in `.env`:**
   ```bash
   cat ai/.env  # Verify credentials
   ```

2. **Test database connection:**
   ```bash
   psql -h your-db-host -U your-user -d newTti
   ```

3. **Check if database allows connections from server IP**

### Audio/Speech Recognition Issues

1. **On server, pygame might not work (no audio device):**
   - This is normal - pygame mixer will fail gracefully
   - The service will still work for speech recognition

2. **If speech recognition fails:**
   - Check internet connection (uses Google Speech Recognition API)
   - Verify microphone permissions (if testing locally)

---

## 📊 Production Recommendations

### Performance Optimization

1. **Use multiple workers:**
   ```bash
   uvicorn api:app --host 0.0.0.0 --port 8000 --workers 4
   ```

2. **Monitor resource usage:**
   ```bash
   htop  # Monitor CPU/RAM
   ```

3. **Set up log rotation:**
   - Configure systemd log rotation
   - Or use a logging service like CloudWatch, Datadog, etc.

### Security

1. **Restrict CORS origins** (in `api.py`):
   ```python
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["https://retailbilling.ltd", "https://www.retailbilling.ltd"],
       allow_credentials=True,
       allow_methods=["*"],
       allow_headers=["*"],
   )
   ```

2. **Keep dependencies updated:**
   ```bash
   pip install --upgrade -r requirements.txt
   ```

3. **Use environment variables for secrets** (never hardcode)

---

## 🔄 Updating the Service

1. **Pull latest code:**
   ```bash
   cd /path/to/project
   git pull
   ```

2. **Install/update dependencies:**
   ```bash
   cd ai
   pip install -r requirements.txt
   ```

3. **Restart service:**
   ```bash
   sudo systemctl restart ai-service
   ```

4. **Verify it's running:**
   ```bash
   sudo systemctl status ai-service
   curl https://ai.retailbilling.ltd/
   ```

---

## 📝 Summary

Your AI service will work on production server with:
- ✅ All dependencies installed (`websockets`, `uvicorn[standard]`)
- ✅ Production database credentials in `.env`
- ✅ Nginx configured for WebSocket support
- ✅ Service running on port 8000
- ✅ SSL certificate configured

The WebSocket endpoint will be available at:
- **Production**: `wss://ai.retailbilling.ltd/ws/add_item/{lang_code}`
- **Development**: `ws://localhost:8000/ws/add_item/{lang_code}` (or `ws://YOUR_IP:8000` on mobile)

Both environments use the same code - only configuration differs!

