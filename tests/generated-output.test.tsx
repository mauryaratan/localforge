import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HashGeneratorPage from "@/app/(tools)/hash-generator/page";
import QRCodePage from "@/app/(tools)/qr-code/page";
import type { AllHashesResult } from "@/lib/hash-generator";
import { flushScheduledStorageWrites } from "@/lib/utils";

afterEach(() => {
  cleanup();
  flushScheduledStorageWrites();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("ignores a late digest after clearing the input", async () => {
  vi.stubGlobal("localStorage", undefined);
  const pending = Promise.withResolvers<AllHashesResult>();
  const generate = vi
    .spyOn(await import("@/lib/hash-generator"), "generateAllHashes")
    .mockReturnValue(pending.promise);
  render(<HashGeneratorPage />);
  fireEvent.change(screen.getByLabelText("Text to hash"), {
    target: { value: "old" },
  });
  expect(generate).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByLabelText("Clear input"));
  await act(async () => {
    pending.resolve({
      md5: "stale",
      sha1: "",
      sha256: "",
      sha384: "",
      sha512: "",
    });
    await pending.promise;
  });
  expect(screen.queryByText("stale")).toBeNull();
  expect(
    screen.getByLabelText<HTMLButtonElement>("Copy MD5 hash").disabled
  ).toBe(true);
});

it("regenerates the QR preview when returning from the reader", async () => {
  vi.stubGlobal("localStorage", undefined);
  const generate = vi
    .spyOn(await import("@/lib/qr-code"), "generateQRCodeToElement")
    .mockImplementation((element, content) => {
      element.append(document.createElement("canvas"));
      return Promise.resolve({ success: true, dataUrl: content });
    });
  const { container } = render(<QRCodePage />);
  fireEvent.change(screen.getByLabelText("QR code content"), {
    target: { value: "test" },
  });
  await waitFor(() => expect(container.querySelector("canvas")).toBeTruthy());
  fireEvent.click(screen.getByLabelText("Read QR Code tab"));
  fireEvent.click(screen.getByLabelText("Generate QR Code tab"));
  await waitFor(() => expect(generate).toHaveBeenCalledTimes(2));
  expect(container.querySelector("canvas")).toBeTruthy();
});
