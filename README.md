# Compose Inventory Check

Checks that a repository scanner agrees with its own configuration inventory on
conventional root-level Docker and Compose names. Designed for controlled scanner
fixtures, where no file is expected to be skipped by a size or access policy.

```sh
node compose-inventory-check.mjs ./fixture ./report.json
```

The JSON report contains a boolean `has_docker` and an object
`config_contents` keyed by root filename. Values are ignored and never printed.
To adapt another scanner, project its result into those two fields.

Checks Dockerfile plus `compose.yaml`, `compose.yml`, `docker-compose.yaml`
and `docker-compose.yml`. File contents, nested directories, links, overrides and
custom `-f` paths are outside scope. This tool neither runs Docker nor evaluates
Compose configuration. Exit 0 is agreement; 1 is a mismatch; 2 is invalid input.

`node --test compose-inventory-check.test.mjs` (Node 20+)

See [Docker's default filename conventions](https://docs.docker.com/compose/intro/compose-application-model/#the-compose-file).
