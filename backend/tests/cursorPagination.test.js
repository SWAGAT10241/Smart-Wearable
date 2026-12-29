process.env.NODE_ENV = "test";

const mongoose = require("mongoose");
const {
  encodeCursor,
  decodeCursor,
  buildCursorFilter,
  formatCursorPage,
  normalizeLimit,
} = require("../utils/cursorPagination");

describe("cursorPagination utility", () => {
  test("round-trips keyset cursor and builds $lt keyset Mongo filter", () => {
    const id = new mongoose.Types.ObjectId();
    const token = encodeCursor({ timestamp: "2026-12-29T08:00:00.000Z", id });
    const decoded = decodeCursor(token);

    expect(decoded.timestamp.toISOString()).toBe("2026-12-29T08:00:00.000Z");
    expect(String(decoded.id)).toBe(String(id));
    expect(decodeCursor("malformed-cursor")).toBeNull();

    const filter = buildCursorFilter({ deviceId: "SWAAS-01" }, token);
    expect(filter.deviceId).toBe("SWAAS-01");
    expect(filter.$or).toHaveLength(2);
  });

  test("formats paginated slices with nextCursor and enforces limit bounds", () => {
    expect(normalizeLimit(9999)).toBe(200);
    expect(normalizeLimit(-5, 25)).toBe(25);

    const rows = [
      { _id: "id-3", timestamp: "2026-12-29T03:00:00.000Z" },
      { _id: "id-2", timestamp: "2026-12-29T02:00:00.000Z" },
      { _id: "id-1", timestamp: "2026-12-29T01:00:00.000Z" },
    ];

    const page = formatCursorPage(rows, 2);
    expect(page.items).toHaveLength(2);
    expect(page.hasMore).toBe(true);
    expect(decodeCursor(page.nextCursor).id).toBe("id-2");

    const lastPage = formatCursorPage(rows.slice(0, 2), 2);
    expect(lastPage.hasMore).toBe(false);
    expect(lastPage.nextCursor).toBeNull();
  });
});
