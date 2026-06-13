# Infrastructure

## Local Dev
- `docker-compose.yml` starts MongoDB and Redis.
- `docker-compose.dev.yml` adds Mongo Express and Redis Commander.

## Production
- `docker-compose.prod.yml` runs MongoDB, Redis, API, Web, Nginx, and Certbot.
- Update `docker/nginx/conf.d/*.conf` with your domain names and cert paths.

## Notes
- Set environment variables in `.env` before running production compose.
- Use `MONGODB_URI` or `MONGO_*` variables to connect the API.