import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react", () => ({ useEffect: () => {}, useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot() }));

vi.mock("@/app/actions", () => ({ setRegion: vi.fn() }));

import { getRegion } from "@/lib/regions";
import { setRegion } from "@/app/actions";
import { setClientRegion, useClientRegion } from "@/lib/region-store";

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


describe("browser refusal of a resolved cookie action", () => {
  it("rolls the displayed region back when the cookie was not persisted", async () => {
    vi.stubGlobal("document", { cookie: "region=US" });
    mockedSetRegion.mockResolvedValue(undefined);
    await setClientRegion("US");
    expect(useClientRegion(getRegion("US")).code).toBe("US");
    await expect(setClientRegion("IN")).resolves.toBe(false);
    expect(useClientRegion(getRegion("US")).code).toBe("US");
    vi.unstubAllGlobals();
  });
});
