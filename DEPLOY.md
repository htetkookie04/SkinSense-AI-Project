# Deploying SkinSense

## Quick start: LightNode (or any Ubuntu VPS)

1. In the LightNode console, create an instance with **Ubuntu 24.04** and at
   least **2 GB RAM** (the setup adds swap on smaller plans). Note its IP.
2. Connect: `ssh root@<server-ip>`. Optional but safer: make a normal user
   (`adduser skinsense && usermod -aG sudo skinsense && su - skinsense`).
3. Get the code and run the setup script:

   ```bash
   sudo apt-get update && sudo apt-get install -y git
   git clone https://github.com/htetkookie04/SkinSense-AI-Project.git skinsense
   cd skinsense
   bash scripts/check-server.sh     # read-only: does it fit? what else runs here?
   bash scripts/setup-ubuntu.sh     # shows the same check, then asks before changing anything
   ```

   With a domain whose A record points to the server, use
   `DOMAIN=your.domain bash scripts/setup-ubuntu.sh` instead (nginx on port 80).

The script installs Node.js, Python and the CPU build of PyTorch, adds swap if
RAM is low, picks free ports (5000 and 8000, or the next free ones), builds the
website, starts everything with PM2, opens the firewall (keeping SSH open) and
prints the address of the site. It takes about 5–10 minutes. Run it again after
`git pull` to update.

If the site does not open, check whether the LightNode control panel has a
firewall for the instance and allow the website port there too.

### Size and effect on other projects

| Resource | SkinSense uses (measured) |
|---|---|
| Download (`git clone`) | about 22 MB |
| Disk after setup | about 1.5 GB (PyTorch CPU and Python libraries about 1.2 GB, models 17 MB, Node packages about 10 MB) |
| RAM | web server about 60 MB; AI service about 0.5 GB at peak, up to about 1 GB reserved |
| CPU | about 0.4–1.1 s per analysis, at most 2 threads (`AI_THREADS` in `server/.env`) |

On a server shared with other projects, the setup script:

- installs nothing system-wide except missing packages; it does not run a system upgrade;
- never replaces an existing Node.js (it stops if Node is older than 18);
- keeps Python libraries in its own `ai-service/.venv`;
- picks ports that are free and only manages its own PM2 apps (`skinsense-web`, `skinsense-ai`);
- never turns the firewall on and never removes other nginx sites;
- restarts its own apps if they pass their memory limits (1.5 GB and 400 MB).

The sections below explain the same steps by hand, for other servers.

## What runs where

SkinSense has three parts. In production only two processes run, because the
Express server also serves the built website.

| Part | Folder | Language / framework | Port (default) | Reachable from |
|---|---|---|---|---|
| Website | `client/` | JavaScript, React 18 + Vite (built to static files) | served by Express | — |
| Web server + API | `server/` | JavaScript, Node.js + Express | `PORT` = **5000** | the internet (or nginx) |
| AI service | `ai-service/` | Python, FastAPI + PyTorch, scikit-learn, OpenCV | `AI_PORT` = **8000** | the same machine only |

So you need **one public port** (Express) and **one private port** (AI service).
If you put nginx in front, nginx takes 80/443 and both ports stay private.

Requirements: Node.js 18+ (tested with 24) and Python 3.11+ (tested with 3.14,
PyTorch 2.16 CPU, scikit-learn 1.9; model M1 was saved with scikit-learn 1.9,
which needs Python 3.11 or newer, so prefer Ubuntu 24.04 over 22.04). About 2 GB RAM for PyTorch. No GPU and no
database are needed. The trained models are in git (`ai-service/models/`).

## 1. Pick free ports

On the server, from the project folder:

```bash
bash scripts/check-ports.sh            # checks 80, 443, 3000, 5000, 8000, 8080, ...
bash scripts/check-ports.sh 5000 8000  # or only the ports you want
```

(Windows server: `powershell -ExecutionPolicy Bypass -File scripts\check-ports.ps1`.)

Use the defaults if 5000 and 8000 are free. Otherwise pick free ones and set
them in step 3.

## 2. Install

```bash
git clone https://github.com/htetkookie04/SkinSense-AI-Project.git skinsense
cd skinsense

# AI service
cd ai-service
python3 -m venv .venv
# CPU-only PyTorch (the default Linux wheel downloads several GB of CUDA)
.venv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
.venv/bin/pip install -r requirements.txt
cd ..

# Web server and website
npm run install:all
npm run build          # builds the website into client/dist
```

## 3. Configure ports

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

- `PORT`: the public port from step 1.
- `AI_SERVICE_URL`: `http://127.0.0.1:<AI port>`.
- `HOST`: keep `0.0.0.0`, or use `127.0.0.1` when nginx is in front.

`ecosystem.config.cjs` reads the AI port from `AI_SERVICE_URL`, so
`server/.env` is the only place to change ports.

`CLIENT_ORIGIN` and `VITE_API_URL` are not needed: the website and the API
share one origin.

## 4. Start (and keep running)

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup            # follow the printed command so it starts after a reboot
```

Check: `curl http://localhost:5000/api/health` should return
`"SkinSense backend is running!"`, and `http://<server-ip>:5000` should show
the website. Logs: `pm2 logs`.

Without PM2, run these in two terminals instead:

```bash
cd ai-service && AI_PORT=8000 .venv/bin/python main.py
cd server && npm start
```

## 5. Open the port

Open only the public port (or 80/443 with nginx). Never open the AI port.
If `sudo ufw status` says `active`:

```bash
sudo ufw allow 5000/tcp      # or: sudo ufw allow 'Nginx Full'
```

If ufw is inactive, do not just enable it on a shared server: first allow SSH
and every port the other projects use, or it will cut them off.

On a cloud VM (AWS, Azure, GCP, ...) also allow the port in its security group
or firewall rules.

## Optional: nginx with a domain

Set `HOST=127.0.0.1` in `server/.env`, then:

```nginx
server {
    listen 80;
    server_name skinsense.example.com;
    client_max_body_size 6m;          # uploads are limited to 5 MB

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Add HTTPS with `sudo certbot --nginx -d skinsense.example.com`.

## Updating

```bash
git pull
npm run install:all && npm run build
ai-service/.venv/bin/pip install -r ai-service/requirements.txt
pm2 restart all
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `Port 5000 is already in use` | Run `scripts/check-ports.sh`, set a free `PORT` in `server/.env`. |
| Analysis fails with a 500 error | The AI service is not running or `AI_SERVICE_URL` has the wrong port: `pm2 logs skinsense-ai`. |
| Site loads but shows "Welcome to SkinSense API!" | The website was not built: run `npm run build`. |
| Upload fails behind nginx (413) | Raise `client_max_body_size`. |

## Local development (unchanged)

Run the AI service (`python main.py`), the server (`npm run dev` in `server/`)
and Vite (`npm run dev` in `client/`), then open http://localhost:5173. Vite
forwards `/api` and `/uploads` to Express on port 5000; change this with
`DEV_API_TARGET` and `DEV_PORT` in `client/.env` (see `client/.env.example`).
