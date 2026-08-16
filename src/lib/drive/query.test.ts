import { describe, it, expect } from "vitest";
import { escapeDriveQueryValue } from "./query";

describe("escapeDriveQueryValue", () => {
  it("シングルクォートをエスケープする", () => {
    expect(escapeDriveQueryValue("O'Brien")).toBe("O\\'Brien");
  });

  it("バックスラッシュをエスケープする", () => {
    expect(escapeDriveQueryValue("a\\b")).toBe("a\\\\b");
  });

  it("バックスラッシュとシングルクォートが混在する場合、それぞれ独立にエスケープする", () => {
    expect(escapeDriveQueryValue("a\\'b")).toBe("a\\\\\\'b");
  });

  it("エスケープ不要な文字列はそのまま返す", () => {
    expect(escapeDriveQueryValue("2026-08.json")).toBe("2026-08.json");
  });

  it("空文字列を渡してもエラーにならない", () => {
    expect(escapeDriveQueryValue("")).toBe("");
  });

  it("複数のシングルクォートをすべてエスケープする", () => {
    expect(escapeDriveQueryValue("it's a 'test'")).toBe("it\\'s a \\'test\\'");
  });
});
