// @vitest-environment node

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { createLocalForgeMcpServer } from "@/lib/api/mcp/server";

const closeCallbacks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeCallbacks.splice(0).map((close) => close()));
});

const connectClient = async () => {
  const server = createLocalForgeMcpServer();
  const client = new Client({ name: "localforge-test", version: "1.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();

  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  closeCallbacks.push(async () => {
    await client.close();
    await server.close();
  });
  return client;
};

describe("LocalForge MCP server", () => {
  it("advertises only the approved tools", async () => {
    const client = await connectClient();
    const result = await client.listTools();

    expect(result.tools.map((tool) => tool.name)).toEqual([
      "inspect_pdf",
      "extract_pdf_markdown",
      "optimize_image",
      "generate_web_asset_bundle",
    ]);
  });

  it("returns an optimized image artifact", async () => {
    const client = await connectClient();
    const source = await sharp({
      create: {
        width: 32,
        height: 16,
        channels: 3,
        background: "#2288cc",
      },
    })
      .png()
      .toBuffer();
    const result = await client.callTool({
      name: "optimize_image",
      arguments: {
        dataBase64: source.toString("base64"),
        filename: "sample.png",
        format: "webp",
        width: 16,
      },
    });

    expect(result.isError).not.toBe(true);
    expect(result.content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "image", mimeType: "image/webp" }),
      ])
    );
    expect(result.structuredContent).toMatchObject({
      filename: "sample.webp",
      width: 16,
      height: 8,
    });
  });
});
