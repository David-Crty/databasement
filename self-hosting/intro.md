# Introduction

> Welcome to the **Self-Hosting** section of the **Databasement documentation**!

# Introduction

Welcome to the **Self-Hosting** section of the **Databasement documentation**!

Databasement is a web application for managing database server backups. It allows you to register database servers (MySQL, PostgreSQL, MariaDB, Microsoft SQL Server, MongoDB, SQLite, Firebird, Redis/Valkey), test connections, schedule automated backups, and restore snapshots to any registered server.

## Getting Started

We provide guides to deploy Databasement using:

- [**Docker**](./docker.md) - Single container deployment, the quickest way to get started
- [**Docker Compose**](./docker-compose.md) - Multi-container setup with a dedicated database container (recommended for production)
- [**Kubernetes + Helm**](./kubernetes-helm.md) - For Kubernetes clusters
- [**Native Ubuntu**](./native-ubuntu.md) - Traditional installation without Docker

See [Versioning](./versioning.md) for available Docker image tags and Helm chart versions.

## Requirements

The only external requirement is a database for the application itself:
- **SQLite** (simplest, built into the container)
- **MySQL/MariaDB** or **PostgreSQL** (recommended for production)

### Supported Application Database Versions

| Engine     | Minimum Version | Recommended |
|------------|-----------------|-------------|
| SQLite     | 3.26+           | Latest      |
| MySQL      | 5.7+            | 8.x         |
| MariaDB    | 10.3+           | 11.x        |
| PostgreSQL | 10.0+           | 16+         |

These are the databases Databasement uses to store its own configuration, users, and backup metadata – not the databases you back up (see [Supported Versions](../user-guide/database-servers.md#supported-versions) for that).

## Quick Start

The fastest way to try Databasement:

```bash
docker run -d \
  --name databasement \
  -p 2226:2226 \
  -e DB_CONNECTION=sqlite \
  -e DB_DATABASE=/data/database.sqlite \
  -e ENABLE_QUEUE_WORKER=true \
  -v ./databasement-data:/data \
  davidcrty/databasement:1
```

Then open http://localhost:2226 in your browser and create your first admin account.

:::note
This quick start uses SQLite for the application database. For production deployments, see the [Docker Compose guide](./docker-compose.md) for recommended configurations.
:::

## Support

If you encounter issues with self-hosting, please open an issue on [GitHub](https://github.com/David-Crty/databasement/issues).
