import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  clearVersions,
  listVersions,
  recordVersionSnapshot,
} from "../src/lib/versionHistory";
import VersionHistoryCard from "../src/components/common/VersionHistoryCard";

describe("Configuration Version History", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("stores bounded snapshots and triggers onRestoreVersion callback on click", () => {
    recordVersionSnapshot(
      "safety-profile",
      { phoneNumber: "+919800000001", height: 175 },
      { label: "Initial baseline", now: 1_700_000_000_000 },
    );
    const updated = recordVersionSnapshot(
      "safety-profile",
      { phoneNumber: "+919800000002", height: 176 },
      { label: "Updated contact", now: 1_700_000_060_000 },
    );

    expect(updated).toHaveLength(2);
    expect(listVersions("safety-profile")[0].label).toBe("Updated contact");

    const onRestore = vi.fn();
    render(<VersionHistoryCard versions={updated} onRestoreVersion={onRestore} />);

    expect(screen.getByText("2 snapshots")).toBeInTheDocument();
    const restoreButtons = screen.getAllByRole("button", { name: /Restore/i });
    fireEvent.click(restoreButtons[1]);

    expect(onRestore).toHaveBeenCalledWith(
      expect.objectContaining({
        label: "Initial baseline",
        snapshot: { phoneNumber: "+919800000001", height: 175 },
      }),
    );

    clearVersions("safety-profile");
    expect(listVersions("safety-profile")).toEqual([]);
  });
});
