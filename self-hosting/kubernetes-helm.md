# Kubernetes + Helm

> This guide will help you deploy Databasement on Kubernetes using Helm.

[![Artifact Hub](https://img.shields.io/endpoint?url=https://artifacthub.io/badge/repository/databasement)](https://artifacthub.io/packages/search?repo=databasement)

## Installation

### 1. Add the Helm Repository

```bash
helm repo add databasement https://david-crty.github.io/databasement
helm repo update
```

### 2. Generate an Application Key

Before deploying, generate an application encryption key:

```bash
docker run --rm davidcrty/databasement:1 php artisan key:generate --show
```

Copy the output (e.g., `base64:abc123...`) for use in your values file.

### 3. Create a Values File

#### Minimal Configuration (SQLite)

For simple deployments using SQLite:

```yaml title="values.yaml"
app:
  url: https://backup.yourdomain.com
  appKey:
    value: "base64:your-generated-key-here"

ingress:
  enabled: true
  className: nginx
  host: backup.yourdomain.com
  # For HTTPS using cert-manager:
  # tlsSecretName: databasement-tls
  # annotations:
  #   cert-manager.io/cluster-issuer: letsencrypt-prod
```

#### Production Configuration (External Database)

For production, we recommend using MySQL or PostgreSQL instead of SQLite (see [supported versions](https://david-crty.github.io/databasement/self-hosting/intro.md#supported-application-database-versions)):

```yaml title="values.yaml"
# ... other app config

database:
  connection: mysql  # or pgsql
  host: your-mysql-host.example.com
  port: 3306
  name: databasement
  username: databasement
  password:
    value: "your-secure-password"

ingress:
  enabled: true
  className: nginx
  host: backup.yourdomain.com
```

#### Using Existing Secrets

For sensitive values, you can reference existing Kubernetes secrets instead of storing them in your values file:

```yaml title="values.yaml"
app:
  appKey:
    fromSecret:
      secretName: "my-app-secret"
      secretKey: "APP_KEY"

database:
  connection: mysql
  host: mysql.example.com
  name: databasement
  username: databasement
  password:
    fromSecret:
      secretName: "my-db-secret"
      secretKey: "password"
```

### 4. Install the Chart

```bash
helm upgrade --install databasement databasement/databasement -f values.yaml
```

See [Versioning](https://david-crty.github.io/databasement/self-hosting/versioning.md) for available chart versions. The chart version matches the application version.

## Configuration

For the full list of configurable parameters, see the [values.yaml](https://github.com/david-crty/databasement/blob/main/helm/databasement/values.yaml) file.

For all available environment variables, see the [Configuration](./configuration) page.

### Custom Environment Variables

Use `extraEnv` to pass additional environment variables:

```yaml
extraEnv:
  AWS_ACCESS_KEY_ID: "your-access-key"
  AWS_SECRET_ACCESS_KEY: "your-secret-key"
  AWS_DEFAULT_REGION: "us-east-1"
```

:::tip S3 Storage
To store backups in AWS S3 or S3-compatible storage (MinIO, DigitalOcean Spaces, etc.), see the [S3 Storage Configuration](https://david-crty.github.io/databasement/self-hosting/configuration/backup.md#s3-storage) section for all available options.
:::

### Environment Variables from Secrets/ConfigMaps

Use `extraEnvFrom` to load environment variables from existing secrets or configmaps:

```yaml
extraEnvFrom:
  - secretRef:
      name: aws-credentials
  - configMapRef:
      name: app-config
```

This is useful for injecting credentials managed by external secret management tools (e.g., External Secrets Operator, Sealed Secrets).

### Persistence

By default, persistence is enabled with a 10Gi volume:

```yaml
persistence:
  enabled: true
  storageClass: ""  # Uses default storage class
  size: 10Gi
  accessModes:
    - ReadWriteOnce
```

### Worker Configuration

The queue worker runs as a sidecar container by default. You can customize its resources:

```yaml
worker:
  enabled: true
  resources:
    limits:
      cpu: 500m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 256Mi
```

For high-availability setups with an external database, you can run the worker as a separate deployment:

```yaml
worker:
  separateDeployment: true
  replicaCount: 2
```

:::note
Separate worker deployment requires either ReadWriteMany storage or AWS S3 storage + an external database (MySQL/PostgreSQL).
:::

### Remote Agents

The chart can also run [remote agents](https://david-crty.github.io/databasement/user-guide/agents.md), one Deployment per enabled entry under `agents`. Set `app.enabled: false` to deploy only the agents, for example in the cluster that hosts your databases:

```yaml title="values.yaml"
app:
  enabled: false

agents:
  main:
    enabled: true
    url: https://backup.yourdomain.com
    token:
      value: "token-shown-when-creating-the-agent"
      # Or reference an existing secret instead:
      # fromSecret:
      #   secretName: databasement-agents
      #   secretKey: main
    # pollInterval: 5
    # resources: {}
    # extraEnv: {}
    # extraEnvFrom: []
    # extraVolumeMounts: []
    # extraVolumes: []
```

Agents do not inherit the top-level `extraEnv`, `extraEnvFrom`, `extraVolumeMounts` or `extraVolumes`, which configure the app and worker and often carry their credentials. Set them per agent instead.

## Updating

Update the `--version` flag and run the same install command. Migrations run automatically on startup.

```bash
helm repo update
helm upgrade --install databasement databasement/databasement --version 1.0.1 -f values.yaml
```

See [Versioning](https://david-crty.github.io/databasement/self-hosting/versioning.md) for available versions.

## Troubleshooting

For additional troubleshooting options including debug mode and configuration issues, see the [Configuration Troubleshooting](https://david-crty.github.io/databasement/self-hosting/configuration/application.md#troubleshooting) section.
