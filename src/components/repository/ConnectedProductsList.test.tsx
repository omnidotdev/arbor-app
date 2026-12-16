import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  mock,
  test,
} from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";

// The DOM is registered for this file only, as in DeleteRepositoryDialog.test;
// Testing Library and the component load after registration
type TestingLibrary = typeof import("@testing-library/react/pure");
let tl: TestingLibrary;
let mod: typeof import("./ConnectedProductsList");

beforeAll(async () => {
  GlobalRegistrator.register();
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  tl = await import("@testing-library/react/pure");
  mod = await import("./ConnectedProductsList");
});

afterEach(() => {
  tl.cleanup();
});

afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const body = () => tl.within(document.body);

const halcyon = {
  rowId: "grant-1",
  productName: "Halcyon",
  refPatterns: ["refs/heads/halcyon/**"],
  landWhenChecksPass: true,
};

describe("connected product copy", () => {
  test("reads branch patterns as branch names", () => {
    expect(mod.productBranchNames(["refs/heads/halcyon/**"])).toBe(
      "halcyon/...",
    );
    expect(mod.productBranchNames(["refs/heads/a/*", "refs/heads/b"])).toBe(
      "a/..., b",
    );
  });

  test("says what the product may do, with and without merging", () => {
    expect(mod.connectedProductAbilities(halcyon)).toBe(
      "Push branches named halcyon/..., open pull requests, and merge them when every required check passes.",
    );
    expect(
      mod.connectedProductAbilities({ ...halcyon, landWhenChecksPass: false }),
    ).toBe(
      "Push branches named halcyon/... and open pull requests. A person merges them.",
    );
  });
});

describe("ConnectedProductsList", () => {
  test("lists each product with what it may do and its merging label", () => {
    tl.render(
      <mod.ConnectedProductsList
        grants={[
          halcyon,
          {
            ...halcyon,
            rowId: "grant-2",
            productName: "Other",
            landWhenChecksPass: false,
          },
        ]}
        onRevoke={() => {}}
      />,
    );

    expect(body().getByText("Halcyon")).toBeTruthy();
    expect(
      body().getByText("Merging: on, once every required check passes"),
    ).toBeTruthy();
    expect(body().getByText("Merging: off")).toBeTruthy();
  });

  test("removes only after the named confirmation", async () => {
    const onRevoke = mock((_grantId: string) => {});
    tl.render(
      <mod.ConnectedProductsList grants={[halcyon]} onRevoke={onRevoke} />,
    );

    expect(body().queryByRole("alertdialog")).toBeNull();
    tl.fireEvent.click(body().getByText("Remove"));
    expect(onRevoke).not.toHaveBeenCalled();

    const dialog = await body().findByRole("alertdialog");
    expect(
      body().getByText("Remove Halcyon from this repository?"),
    ).toBeTruthy();
    expect(dialog.textContent).toContain(
      "It can no longer open or merge pull requests here.",
    );

    const confirm = tl
      .within(dialog)
      .getAllByText("Remove")
      .map((el) => el.closest("button"))
      .find((button) => button?.className.includes("bg-destructive"));
    expect(confirm).toBeTruthy();
    tl.fireEvent.click(confirm as HTMLButtonElement);
    expect(onRevoke).toHaveBeenCalledWith("grant-1");
  });

  test("cannot be dismissed while the removal is in flight, and shows a failure", async () => {
    const { rerender } = tl.render(
      <mod.ConnectedProductsList grants={[halcyon]} onRevoke={() => {}} />,
    );
    tl.fireEvent.click(body().getByText("Remove"));
    await body().findByRole("alertdialog");

    rerender(
      <mod.ConnectedProductsList
        grants={[halcyon]}
        onRevoke={() => {}}
        isRevoking
        error="Unable to remove the product. Please try again."
      />,
    );

    expect(body().getByText("Cancel").closest("button")?.disabled).toBe(true);
    expect(body().getByText("Removing...").closest("button")?.disabled).toBe(
      true,
    );
    expect(body().getByRole("alert").textContent).toBe(
      "Unable to remove the product. Please try again.",
    );
  });

  test("closes once the removed product leaves the list", async () => {
    const { rerender } = tl.render(
      <mod.ConnectedProductsList grants={[halcyon]} onRevoke={() => {}} />,
    );
    tl.fireEvent.click(body().getByText("Remove"));
    expect(await body().findByRole("alertdialog")).toBeTruthy();

    rerender(<mod.ConnectedProductsList grants={[]} onRevoke={() => {}} />);
    // The dialog plays its exit transition, which never finishes in this DOM
    await tl.waitFor(() =>
      expect(
        document.body
          .querySelector('[role="alertdialog"]')
          ?.getAttribute("data-state") ?? "closed",
      ).toBe("closed"),
    );
  });

  test("turns merging on only after a confirmation that says what it allows", async () => {
    const onSetLanding = mock((_grantId: string, _enabled: boolean) => {});
    const off = { ...halcyon, landWhenChecksPass: false };
    const { rerender } = tl.render(
      <mod.ConnectedProductsList
        grants={[off]}
        onRevoke={() => {}}
        onSetLanding={onSetLanding}
      />,
    );

    tl.fireEvent.click(body().getByText("Turn on merging"));
    expect(onSetLanding).not.toHaveBeenCalled();

    const dialog = await body().findByRole("alertdialog");
    const copy = mod.landingConfirmation("Halcyon");
    expect(copy.title).toBe("Let Halcyon merge its own pull requests?");
    expect(body().getByText(copy.title)).toBeTruthy();
    expect(dialog.textContent).toContain(
      "without waiting for a person to merge them",
    );

    // the confirm is not styled as destructive
    const confirm = tl
      .within(dialog)
      .getAllByText("Turn on merging")
      .map((el) => el.closest("button"))
      .find((button) => button && !button.className.includes("bg-destructive"));
    expect(confirm).toBeTruthy();
    tl.fireEvent.click(confirm as HTMLButtonElement);
    expect(onSetLanding).toHaveBeenCalledWith("grant-1", true);

    // closes once merging is on
    rerender(
      <mod.ConnectedProductsList
        grants={[halcyon]}
        onRevoke={() => {}}
        onSetLanding={onSetLanding}
      />,
    );
    await tl.waitFor(() =>
      expect(
        document.body
          .querySelector('[role="alertdialog"]')
          ?.getAttribute("data-state") ?? "closed",
      ).toBe("closed"),
    );
  });

  test("turns merging off at once", () => {
    const onSetLanding = mock((_grantId: string, _enabled: boolean) => {});
    tl.render(
      <mod.ConnectedProductsList
        grants={[halcyon]}
        onRevoke={() => {}}
        onSetLanding={onSetLanding}
      />,
    );

    tl.fireEvent.click(body().getByText("Turn off merging"));
    expect(onSetLanding).toHaveBeenCalledWith("grant-1", false);
    expect(body().queryByRole("alertdialog")).toBeNull();
  });

  test("shows a failed merging change in the confirmation", async () => {
    const off = { ...halcyon, landWhenChecksPass: false };
    const { rerender } = tl.render(
      <mod.ConnectedProductsList
        grants={[off]}
        onRevoke={() => {}}
        onSetLanding={() => {}}
      />,
    );
    tl.fireEvent.click(body().getByText("Turn on merging"));
    await body().findByRole("alertdialog");

    rerender(
      <mod.ConnectedProductsList
        grants={[off]}
        onRevoke={() => {}}
        onSetLanding={() => {}}
        landingError="Unable to change merging. Please try again."
      />,
    );
    expect(body().getByRole("alert").textContent).toBe(
      "Unable to change merging. Please try again.",
    );
  });
});
