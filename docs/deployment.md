# Production deployment on AWS or Oracle Cloud

This repository is prepared for a single Ubuntu VM running Docker Compose. The same image set works on AMD64 and ARM64, but AMD64 is the safest first choice because mediasoup includes native components. A practical starting estimate for the API, PostgreSQL, Redis, ML worker, and media worker together is 4 vCPU, 16 GB RAM, and at least 80 GB of SSD storage. Measure real CPU, memory, disk, and call load before resizing.

For higher availability, move PostgreSQL and Redis to managed services and run application containers separately. The bundled database and Redis are intended for the initial single-host deployment.

## 1. Create the host and a stable public address

Choose one path:

- **AWS:** Create an EC2 Ubuntu instance in a public subnet, allocate an Elastic IP, and associate it with the instance. Attach an EBS volume large enough for Docker images, PostgreSQL, Redis, Caddy certificates, logs, and model caches.
- **Oracle Cloud:** Create an Ubuntu Compute instance in a public regional subnet and assign a reserved public IPv4 address. A reserved address survives instance replacement and can be reassigned.

Use SSH keys, disable password authentication, install security updates, and restrict SSH ingress to the administrator's IP.

Install Docker Engine, Buildx, and the Compose plugin from Docker's official repository. Clone this repository onto the VM; the VM does not build application images, but it needs the Compose file, Caddyfile, scripts, and production environment files.

## 2. Configure the cloud firewall

Create an AWS security group or OCI network security group with these inbound rules:

| Protocol | Port | Source | Purpose |
| --- | ---: | --- | --- |
| TCP | 22 | Administrator IP only | SSH |
| TCP | 80 | `0.0.0.0/0` and `::/0` when using IPv6 | ACME HTTP challenge and HTTPS redirect |
| TCP | 443 | `0.0.0.0/0` and `::/0` when using IPv6 | HTTPS and WebSocket signaling |
| UDP | 443 | `0.0.0.0/0` and `::/0` when using IPv6 | HTTP/3 |
| UDP | 40000-40100 | `0.0.0.0/0` | WebRTC media |
| TCP | 40000-40100 | `0.0.0.0/0` | WebRTC media fallback |

Do not expose ports 3000, 5432, 6379, or 8080. They are private Compose-network ports. Keep the media range synchronized between the cloud firewall, `docker-compose.prod.yml`, and `MEDIASOUP_MIN_PORT` / `MEDIASOUP_MAX_PORT`.

If a host firewall is also enabled, add equivalent rules there. Be aware that Docker-published ports interact directly with iptables; verify the effective rules rather than relying only on UFW's displayed status.

## 3. Configure DNS and HTTPS

At Route 53, OCI DNS, or another authoritative DNS provider, create:

```text
Type: A
Name: pingpong (or @ for the zone apex)
Value: <reserved-public-ip>
```

Create an AAAA record only if the VM and firewall are actually configured for IPv6. Remove stale AAAA records because certificate validation can reach the wrong address.

Set these values in the root `.env.production`:

```dotenv
DOCKER_USERNAME=your-real-docker-hub-account
IMAGE_TAG=sha-0123abc
APP_DOMAIN=pingpong.example.org
ACME_EMAIL=operations@example.org
```

The Caddy service reads `deploy/Caddyfile`, terminates TLS, redirects HTTP to HTTPS, and proxies the application. Its `caddy_data` volume must be retained because it stores certificate state.

## 4. Configure runtime environment files

Run `./scripts/prod.sh --setup-only` once to create missing files, then replace every placeholder.

Important backend values in `server/.env.production` are:

```dotenv
NODE_ENV=production
SERVER_URL=https://pingpong.example.org/api
CLIENT_URL=https://pingpong.example.org
GOOGLE_CALLBACK_URL=https://pingpong.example.org/api/auth/google/callback
MEDIASOUP_LISTEN_IP=0.0.0.0
MEDIASOUP_ANNOUNCED_IP=<reserved-public-ip-or-public-hostname>
MEDIASOUP_MIN_PORT=40000
MEDIASOUP_MAX_PORT=40100
```

Set strong, independent JWT secrets and real database, Redis, Cloudinary, mail, OAuth, and Sentry credentials. Keep all `.env.production` files mode `600` and outside Git.

For the bundled database, keep `DATABASE_URL` and `SQLALCHEMY_DB_URL` pointed at `postgres`, and Redis URLs pointed at `redis`. When moving to managed services, use TLS-enabled provider URLs and remove the unused local database or Redis service from a private deployment override.

## 5. Publish and deploy a release

Configure these GitHub repository secrets:

- `DOCKER_USERNAME`
- `DOCKER_PASSWORD` (prefer a scoped Docker Hub access token)

Optionally configure the public repository variables `VITE_SENTRY_DSN` and `VITE_SENTRY_TRACES_SAMPLE_RATE`. Push to `main` or manually run **Docker Build and Push**. Wait for all four images—server, migration, client, and ML worker—to publish successfully, then copy the `sha-*` tag from the workflow summary into `.env.production`.

On the VM:

```bash
docker login
./scripts/prod.sh --setup-only
./scripts/prod.sh
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

The migration container must complete successfully before the backend starts. Inspect failures with:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs migrate backend edge
```

## 6. Verify externally

Verify all of these from outside the cloud network:

1. `https://<APP_DOMAIN>` has a trusted certificate and HTTP redirects to HTTPS.
2. Registration, login, token refresh, OAuth callback, uploads, and API requests work.
3. Socket.IO messages and notifications work through the HTTPS origin.
4. Voice/video works between clients on different networks, including a mobile network. This validates the announced media address and UDP rules.
5. A new post is processed by the ML worker.
6. Containers recover after a VM reboot.

## 7. Back up and roll back

Schedule encrypted PostgreSQL backups outside the VM and test a restore. Snapshot the persistent disk as a second layer, but do not treat an untested volume snapshot as the only database backup.

To roll back application code, set `IMAGE_TAG` to the previous successful `sha-*` release and run `./scripts/prod.sh` again. Database migrations must remain backward-compatible with the previous application during a rollback. Back up the database before destructive migrations.

## Provider notes

- On AWS, use an Elastic IP so DNS and `MEDIASOUP_ANNOUNCED_IP` do not change when the instance stops. Route 53 uses an A record to map the application hostname to that IPv4 address.
- On OCI, use a reserved rather than ephemeral public IP, attach a network security group to the VNIC, and create a public DNS A record pointing at that address.
- For either provider, consider a managed PostgreSQL offering only after confirming it supports the `vector` extension required by this project.

## Official references

- [Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https)
- [AWS Route 53 record types](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/ResourceRecordTypes.html)
- [OCI networking and reserved public IPs](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm)
- [OCI DNS record types](https://docs.oracle.com/en-us/iaas/Content/DNS/Reference/supporteddnsresource.htm)
- [mediasoup transport listen configuration](https://mediasoup.org/documentation/v3/mediasoup/api/#TransportListenInfo)
