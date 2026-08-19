import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { NavHeader } from "./NavHeader";

const usePathnameMock = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
}));

afterEach(() => {
  cleanup();
  usePathnameMock.mockReset();
});

describe("NavHeader: アクティブタブの切り替え", () => {
  it("pathname='/' のとき「記録」タブがアクティブになる", () => {
    usePathnameMock.mockReturnValue("/");
    render(<NavHeader />);

    const recordTab = screen.getByRole("link", { name: "記録" });
    const dashboardTab = screen.getByRole("link", { name: "ダッシュボード" });

    expect(recordTab).toHaveAttribute("aria-current", "page");
    expect(dashboardTab).not.toHaveAttribute("aria-current");
  });

  it("pathname='/dashboard' のとき「ダッシュボード」タブがアクティブになる", () => {
    usePathnameMock.mockReturnValue("/dashboard");
    render(<NavHeader />);

    const recordTab = screen.getByRole("link", { name: "記録" });
    const dashboardTab = screen.getByRole("link", { name: "ダッシュボード" });

    expect(dashboardTab).toHaveAttribute("aria-current", "page");
    expect(recordTab).not.toHaveAttribute("aria-current");
  });

  it("既知のいずれのルートとも一致しないpathnameでは、どちらのタブもアクティブにならない（クラッシュしない）", () => {
    usePathnameMock.mockReturnValue("/unknown");
    render(<NavHeader />);

    const recordTab = screen.getByRole("link", { name: "記録" });
    const dashboardTab = screen.getByRole("link", { name: "ダッシュボード" });

    expect(recordTab).not.toHaveAttribute("aria-current");
    expect(dashboardTab).not.toHaveAttribute("aria-current");
  });

  it("タブのリンク先(href)が正しいルートを指す", () => {
    usePathnameMock.mockReturnValue("/");
    render(<NavHeader />);

    expect(screen.getByRole("link", { name: "記録" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "ダッシュボード" })).toHaveAttribute(
      "href",
      "/dashboard"
    );
  });

  it("ルート遷移後の再レンダリング（pathnameの変化）でアクティブタブが正しく切り替わる", () => {
    usePathnameMock.mockReturnValue("/");
    const { rerender } = render(<NavHeader />);
    expect(screen.getByRole("link", { name: "記録" })).toHaveAttribute("aria-current", "page");

    usePathnameMock.mockReturnValue("/dashboard");
    rerender(<NavHeader />);

    expect(screen.getByRole("link", { name: "ダッシュボード" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "記録" })).not.toHaveAttribute("aria-current");
  });
});
