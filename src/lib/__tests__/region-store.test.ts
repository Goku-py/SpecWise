import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/actions", () => ({ setRegion: vi.fn() }));

import { setRegion } from "@/app/actions";
import { setClientRegion } from "@/lib/region-store";

const mockedSetRegion = vi.mocked(setRegion);

describe("setClientRegion rollback", () => {
  beforeEach(() => {
    mockedSetRegion.mockReset();
  });

  it("returns true when the cookie write succeeds", async () => {
    mockedSetRegion.mockResolvedValueOnce(undefined);
    await expect(setClientRegion("GB")).resolves.toBe(true);
  });

  it("returns false and does not throw when the action fails", async () => {
    mockedSetRegion.mockRejectedValueOnce(new Error("cookie blocked"));
    await expect(setClientRegion("DE")).resolves.toBe(false);
  });
});
