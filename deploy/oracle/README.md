# Oracle + Vercel Deployment

This is the lowest-cost deployment path for the current codebase:

- `Vercel` hosts the frontend
- one `Oracle Cloud Always Free` VM runs:
  - the Express API
  - local Redis
  - the ingestor every 5 minutes via `cron`

## Assumptions

- OS: Oracle Linux 9 on the Oracle VM
- Default SSH user: `opc`
- Repo path on the VM: `/opt/situation-console/app`
- Backend env file: `/etc/situation-console/api.env`
- Public API domain: `https://api.example.com`
- Vercel frontend domain: `https://your-project.vercel.app`

Adjust those values if you use different paths or domains.

## 0. Fix Networking First

If the instance was created without a public IP, assign one first:

1. Open the instance in Oracle Cloud.
2. Open the primary VNIC.
3. Open the private IP `10.x.x.x`.
4. Assign an `Ephemeral public IPv4 address`.

Then allow inbound traffic in the subnet security list:

- TCP `22` from your own IP only
- TCP `80` from `0.0.0.0/0`
- TCP `443` from `0.0.0.0/0`

You do not need to expose port `3001` publicly because Nginx will proxy to it locally.

## 1. VM Packages And Node

Install the base packages:

```bash
sudo dnf update -y
sudo dnf install -y git nginx redis curl
```

Install Node 20 or newer system-wide so `node` is available to `systemd` and `cron`:

```bash
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install -y nodejs
```

Check versions:

```bash
node -v
npm -v
```

If `firewalld` is active on the VM, allow web traffic:

```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --reload
```

## 2. Clone And Install

```bash
sudo mkdir -p /opt/situation-console
sudo chown -R "$USER":"$USER" /opt/situation-console
git clone git@github.com:andy0056/dubaialerts.git /opt/situation-console/app
cd /opt/situation-console/app
npm ci
```

## 3. Backend Environment File

Copy the example file:

```bash
sudo mkdir -p /etc/situation-console
sudo cp deploy/oracle/api.env.example /etc/situation-console/api.env
sudo chown root:root /etc/situation-console/api.env
sudo chmod 640 /etc/situation-console/api.env
```

Then edit `/etc/situation-console/api.env` and set:

- `ALLOWED_ORIGINS=https://your-project.vercel.app`
- or a comma-separated list including your custom Vercel domain

If you later add a Vercel custom domain, update both:

- `ALLOWED_ORIGINS`
- `VITE_API_BASE_URL` in Vercel

## 4. Start Local Redis

```bash
sudo systemctl enable redis --now
sudo systemctl enable nginx --now
```

The example env file already points the app at local Redis:

- `REDIS_URL=redis://127.0.0.1:6379`

## 5. API As A systemd Service

Copy the unit file:

```bash
sudo cp deploy/oracle/systemd/situation-console-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable situation-console-api
sudo systemctl start situation-console-api
```

Check status:

```bash
sudo systemctl status situation-console-api
curl http://127.0.0.1:3001/healthz
```

## 6. Ingestor Every 5 Minutes

Make the runner executable:

```bash
chmod +x deploy/oracle/scripts/run-ingestor.sh
```

Install the cron entry:

```bash
sudo cp deploy/oracle/cron/situation-console-ingestor /etc/cron.d/situation-console-ingestor
sudo chmod 644 /etc/cron.d/situation-console-ingestor
```

Run one manual ingest immediately so the API has data:

```bash
cd /opt/situation-console/app
./deploy/oracle/scripts/run-ingestor.sh
```

Then verify:

```bash
curl http://127.0.0.1:3001/api/status
curl http://127.0.0.1:3001/api/console
```

## 7. Nginx Reverse Proxy

Copy the site config:

```bash
sudo cp deploy/oracle/nginx/situation-console-api.conf /etc/nginx/conf.d/situation-console-api.conf
sudo setsebool -P httpd_can_network_connect 1
sudo nginx -t
sudo systemctl reload nginx
```

Update the `server_name` in the Nginx file before reloading.

Add HTTPS separately for your domain. Once that is done, your public API base should look like:

- `https://api.example.com/api`

## 8. Vercel Project Settings

In Vercel, set:

- `VITE_API_BASE_URL=https://api.example.com/api`
- `VITE_ENABLE_LEGACY_API_FALLBACK=false`

Then redeploy the frontend.

## 9. Ongoing Updates

To deploy a new backend version:

```bash
cd /opt/situation-console/app
git pull
npm ci
sudo systemctl restart situation-console-api
./deploy/oracle/scripts/run-ingestor.sh
```

## Notes

- This is the cheapest path, not the most resilient.
- The VM is a single point of failure.
- Redis is self-hosted here, not managed.
- If you outgrow this setup, move the backend to a managed platform or to the Kubernetes manifests already in this repo.
