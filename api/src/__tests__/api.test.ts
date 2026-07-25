/**
 * Tests API — Routes publiques & lecture (phase 7.2).
 *
 * Ces tests frappent la vraie base PostgreSQL (dev Docker sur :5443).
 * Assurez-vous que le container DB tourne avant de lancer :
 *   bun run test
 */
import { describe, it, expect, afterAll } from "vitest";
import { app } from "../app";
import { pool } from "../db";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function request(path: string, init?: RequestInit): Promise<{ status: number; json: () => Promise<any> }> {
  const req = new Request(`http://localhost${path}`, init ?? {});
  return app.fetch(req) as any;
}

function get(path: string, headers?: Record<string, string>) {
  return request(path, headers ? { headers } : undefined);
}

afterAll(async () => {
  await pool.end();
});

// ─── HEALTH ──────────────────────────────────────────────

describe("GET /health", () => {
  it("returns ok", async () => {
    const res = await get("/health");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });
});

// ─── ENTITIES ────────────────────────────────────────────

describe("GET /entities", () => {
  it("returns paginated entities with data array", async () => {
    const res = await get("/entities?page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.meta.total).toBeGreaterThan(600);
  });

  it("filters by country", async () => {
    const res = await get("/entities?country=CI&page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
    for (const e of body.data) {
      expect(e.country).toBe("CI");
    }
  });

  it("searches by text", async () => {
    const res = await get("/entities?search=spatial&page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
  });
});

describe("GET /entities/:slug", () => {
  it("returns a single entity by slug", async () => {
    const list = await get("/entities?page=1");
    const { data } = await list.json();
    const slug = data[0].slug;

    const res = await get(`/entities/${slug}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.slug).toBe(slug);
    expect(body.name).toBeTruthy();
  });

  it("returns 404 for unknown slug", async () => {
    const res = await get("/entities/nonexistent-slug-xyz");
    expect(res.status).toBe(404);
  });
});

// ─── EVENTS ──────────────────────────────────────────────

describe("GET /events", () => {
  it("returns paginated events with data array", async () => {
    const res = await get("/events?page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
  });

  it("each event has required fields", async () => {
    const res = await get("/events?page=1");
    const body = await res.json();
    for (const evt of body.data) {
      expect(evt.id).toBeTruthy();
      expect(evt.title).toBeTruthy();
      expect(evt.type).toBeTruthy();
    }
  });
});

// ─── BAROMETRE ───────────────────────────────────────────

describe("GET /barometre", () => {
  it("returns barometre metrics", async () => {
    const res = await get("/barometre");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.metrics)).toBe(true);
    expect(body.metrics.length).toBeGreaterThanOrEqual(5);
  });
});

// ─── TEAM MEMBERS (nested under entity) ──────────────────

describe("GET /entities/:id/team", () => {
  it("returns team members for an entity", async () => {
    const list = await get("/entities?page=1");
    const { data } = await list.json();
    const entityId = data[0].id;

    const res = await get(`/entities/${entityId}/team`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
  });
});

// ─── PUBLICATIONS ────────────────────────────────────────

describe("GET /publications", () => {
  it("returns publications list", async () => {
    const res = await get("/publications?page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  it("returns 404 for unknown id", async () => {
    const res = await get("/publications/nonexistent-id");
    expect(res.status).toBe(404);
  });

  it("returns 401 for POST without auth", async () => {
    const res = await request("/publications", { method: "POST" });
    expect(res.status).toBe(401);
  });

  it("returns 401 for PATCH without auth", async () => {
    const res = await request("/publications/some-id", { method: "PATCH" });
    expect(res.status).toBe(401);
  });
});

describe("GET /publications/:id", () => {
  it("returns a publication by id", async () => {
    const list = await get("/publications?page=1");
    const { data } = await list.json();
    if (data.length > 0) {
      const res = await get(`/publications/${data[0].id}`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(data[0].id);
    }
  });
});

// ─── PROGRAMS ────────────────────────────────────────────

describe("GET /programs", () => {
  it("returns programs list", async () => {
    const res = await get("/programs?page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });
});

// ─── DISCOVERIES ─────────────────────────────────────────

describe("GET /discoveries", () => {
  it("returns discoveries list", async () => {
    const res = await get("/discoveries?page=1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  it("returns 401 for POST without auth", async () => {
    const res = await request("/discoveries", { method: "POST" });
    expect(res.status).toBe(401);
  });
});

// ─── CONTACT REQUESTS ────────────────────────────────────

describe("GET /contact-requests", () => {
  it("returns 401 without auth", async () => {
    const res = await get("/contact-requests");
    expect(res.status).toBe(401);
  });
});

describe("POST /contact-requests", () => {
  it("returns 401 without auth", async () => {
    const res = await request("/contact-requests", { method: "POST" });
    expect(res.status).toBe(401);
  });
});

// ─── ENTITY FOLLOWERS ────────────────────────────────────

describe("POST /entities/:id/follow", () => {
  it("returns 401 without auth", async () => {
    const res = await request("/entities/some-id/follow", { method: "POST" });
    expect(res.status).toBe(401);
  });
});

describe("GET /entities/:id/followers", () => {
  it("returns follower count", async () => {
    const list = await get("/entities?page=1");
    const { data } = await list.json();
    if (data.length > 0) {
      const res = await get(`/entities/${data[0].id}/followers`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(typeof body.count).toBe("number");
    }
  });
});

// ─── CLAIMS ───────────────────────────────────────────────

describe("POST /claims", () => {
  it("returns 401 without auth", async () => {
    const res = await request("/claims", { method: "POST" });
    expect(res.status).toBe(401);
  });
});

describe("GET /claims/mine", () => {
  it("returns 401 without auth", async () => {
    const res = await get("/claims/mine");
    expect(res.status).toBe(401);
  });
});

describe("GET /claims/pending", () => {
  it("returns 401 without auth", async () => {
    const res = await get("/claims/pending");
    expect(res.status).toBe(401);
  });
});

// ─── MISSIONS ─────────────────────────────────────────────

describe("GET /entities/:entityId/missions", () => {
  it("returns missions for an entity", async () => {
    const list = await get("/entities?page=1");
    const { data } = await list.json();
    if (data.length > 0) {
      const res = await get(`/entities/${data[0].id}/missions`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
    }
  });

  it("returns 401 for POST without auth", async () => {
    const res = await request(`/entities/some-id/missions`, { method: "POST" });
    expect(res.status).toBe(401);
  });
});

// ─── EVENTS (detail) ──────────────────────────────────────

describe("GET /events/:id", () => {
  it("returns an event by id", async () => {
    const list = await get("/events?page=1");
    const { data } = await list.json();
    if (data.length > 0) {
      const res = await get(`/events/${data[0].id}`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(data[0].id);
    }
  });

  it("returns 404 for unknown id", async () => {
    const res = await get("/events/nonexistent-id");
    expect(res.status).toBe(404);
  });
});

// ─── NICHE ────────────────────────────────────────────────

describe("GET /niche", () => {
  it("returns 401 without auth", async () => {
    const res = await get("/niche");
    expect(res.status).toBe(401);
  });
});

// ─── ADMIN ────────────────────────────────────────────────

describe("GET /admin/stats", () => {
  it("returns 401 without auth", async () => {
    const res = await get("/admin/stats");
    expect(res.status).toBe(401);
  });
});

describe("GET /admin/users", () => {
  it("returns 401 without auth", async () => {
    const res = await get("/admin/users");
    expect(res.status).toBe(401);
  });
});

// ─── PUBLIC API v1 (requires token) ──────────────────────

describe("GET /api/v1/entities (no token)", () => {
  it("returns 401 without Bearer token", async () => {
    const res = await get("/api/v1/entities");
    expect(res.status).toBe(401);
  });
});

describe("GET /api/v1/entities (invalid token)", () => {
  it("returns 401 with invalid token", async () => {
    const res = await get("/api/v1/entities", {
      Authorization: "Bearer invalid-token-123",
    });
    expect(res.status).toBe(401);
  });
});
