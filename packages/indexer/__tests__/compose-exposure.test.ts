/**
 * Postgres must only be reachable on the internal Docker network.
 *
 * The web and indexer containers connect to it by service name
 * (`postgres:5432`), so publishing the port on the host only adds an
 * internet-facing database listener. Admin access goes through
 * `docker exec -it degov-postgres-1 psql -U postgres`.
 */
import * as fs from "fs";
import * as path from "path";
import { parse } from "yaml";

const ROOT = path.resolve(__dirname, "../../..");
const compose = parse(
  fs.readFileSync(path.join(ROOT, "docker-compose.yml"), "utf8")
);
const services = compose.services;

describe("docker-compose postgres exposure", () => {
  it("does not publish the postgres port on the host", () => {
    expect(services.postgres).toBeDefined();
    expect(services.postgres.ports ?? []).toEqual([]);
  });

  it("web reaches postgres over the internal network", () => {
    expect(services.web.environment.DATABASE_URL).toMatch(/@postgres(:5432)?\//);
  });

  it("indexer reaches postgres over the internal network", () => {
    expect(services.indexer.environment.DB_HOST).toBe("postgres");
    expect(String(services.indexer.environment.DB_PORT)).toBe("5432");
  });

  it.each([".env.example", "ansible/roles/degov/templates/env.j2"])(
    "%s no longer defines a host port for postgres",
    (file) => {
      const src = fs.readFileSync(path.join(ROOT, file), "utf8");
      expect(src).not.toMatch(/^DEGOV_DB_PORT=/m);
    }
  );
});
