import { createJupiterApiClient, SwapApi, Configuration } from "src";
import { describe, expect, it } from "vitest";

const base = {
  inputMint: "So11111111111111111111111111111111111111112",
  outputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  amount: 100000000,
};

async function quoteUrl(extra: Record<string, unknown>, config: Record<string, unknown> = {}) {
  let url = "";
  const client = createJupiterApiClient({
    ...config,
    fetchApi: async (input: any) => {
      url = String(input);
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    },
  } as any);
  await client.quoteGet({ ...base, ...extra } as any).catch(() => undefined);
  return url;
}

describe("dexes/excludeDexes query serialization (#21)", () => {
  it("comma-joins excludeDexes instead of repeating the key", async () => {
    const url = await quoteUrl({ excludeDexes: ["Openbook", "Whirlpool"] });
    expect(url).toContain("excludeDexes=Openbook,Whirlpool");
    expect(url).not.toContain("excludeDexes=Openbook&excludeDexes=");
  });

  it("comma-joins dexes and percent-encodes each label", async () => {
    const url = await quoteUrl({ dexes: ["Raydium", "Orca V2"] });
    expect(url).toContain("dexes=Raydium,Orca%20V2");
  });

  it("encodes & and = inside a label so they cannot smuggle params", async () => {
    const url = await quoteUrl({ excludeDexes: ["A&B=C"] });
    expect(url).toContain("excludeDexes=A%26B%3DC");
    expect(url).not.toContain("&B=");
  });

  it("direct SwapApi users also get one comma-joined value, not repeated keys", async () => {
    let url = "";
    const client = new SwapApi(
      new Configuration({
        fetchApi: async (input: any) => {
          url = String(input);
          return new Response(JSON.stringify({}), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      } as any),
    );
    await client
      .quoteGet({ ...base, excludeDexes: ["Openbook", "Whirlpool"] } as any)
      .catch(() => undefined);
    expect(decodeURIComponent(url)).toContain("excludeDexes=Openbook,Whirlpool");
    expect(url).not.toContain("excludeDexes=Openbook&excludeDexes=");
  });

  it("single element and absent params are unchanged", async () => {
    expect(await quoteUrl({ dexes: ["Raydium"] })).toContain("dexes=Raydium");
    const absent = await quoteUrl({});
    expect(absent).not.toContain("dexes=");
    expect(absent).not.toContain("excludeDexes=");
  });

  it("empty array emits no param", async () => {
    const url = await quoteUrl({ dexes: [], excludeDexes: [] });
    expect(url).not.toContain("dexes=");
    expect(url).not.toContain("excludeDexes=");
  });

  it("other params are untouched", async () => {
    const url = await quoteUrl({ slippageBps: 50, onlyDirectRoutes: true });
    expect(url).toContain("slippageBps=50");
    expect(url).toContain("onlyDirectRoutes=true");
  });

  it("a caller-supplied queryParamsStringify still wins", async () => {
    const url = await quoteUrl(
      { excludeDexes: ["Openbook", "Whirlpool"] },
      { queryParamsStringify: () => "custom=1" },
    );
    expect(url).toContain("?custom=1");
  });
});
