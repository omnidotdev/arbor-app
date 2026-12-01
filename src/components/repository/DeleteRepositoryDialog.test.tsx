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

// The DOM is registered for this file only (not a global test preload), so the
// server-side tests keep the real runtime URL and fetch. Testing Library and the
// dialog load after registration because they read `document` on import; the
// `pure` entry skips its auto-registered hooks, so cleanup runs here
type TestingLibrary = typeof import("@testing-library/react/pure");
let tl: TestingLibrary;
let DeleteRepositoryDialog: typeof import("./DeleteRepositoryDialog").DeleteRepositoryDialog;

beforeAll(async () => {
  GlobalRegistrator.register();
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  tl = await import("@testing-library/react/pure");
  ({ DeleteRepositoryDialog } = await import("./DeleteRepositoryDialog"));
});

afterEach(() => {
  tl.cleanup();
});

afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const render = (ui: React.ReactElement) => tl.render(ui);
const fireEvent = {
  click: (el: Element) => tl.fireEvent.click(el),
  change: (el: Element, init: object) => tl.fireEvent.change(el, init),
  keyDown: (el: Element, init: object) => tl.fireEvent.keyDown(el, init),
};
// Dialogs portal into document.body, so query the whole body
const screen = {
  getByRole: (role: string) => tl.within(document.body).getByRole(role),
  queryByRole: (role: string) => tl.within(document.body).queryByRole(role),
  getByText: (text: string) => tl.within(document.body).getByText(text),
  getByLabelText: (text: RegExp) =>
    tl.within(document.body).getByLabelText(text),
};

const baseProps = {
  isOpen: true,
  onClose: () => {},
  onDelete: () => {},
  repositoryName: "garden",
  ownerName: "omni",
};

const confirmButton = () =>
  screen.getByText("Delete this repository").closest("button");

describe("DeleteRepositoryDialog", () => {
  test("names the repository and says it cannot be undone", () => {
    render(<DeleteRepositoryDialog {...baseProps} />);

    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.getByText('Delete repository "omni/garden"?')).toBeTruthy();
    expect(screen.getByRole("alertdialog").textContent).toContain(
      "cannot be undone",
    );
  });

  test("renders nothing while closed", () => {
    render(<DeleteRepositoryDialog {...baseProps} isOpen={false} />);

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  test("does not delete until the full name is typed", () => {
    const onDelete = mock(() => {});
    render(<DeleteRepositoryDialog {...baseProps} onDelete={onDelete} />);

    const input = screen.getByLabelText(/to confirm/);
    expect(confirmButton()?.disabled).toBe(true);

    // A click on the disabled button and Enter on a partial name are no-ops
    fireEvent.click(confirmButton() as HTMLButtonElement);
    fireEvent.change(input, { target: { value: "garden" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(confirmButton()?.disabled).toBe(true);
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "omni/garden" } });
    expect(confirmButton()?.disabled).toBe(false);
    fireEvent.click(confirmButton() as HTMLButtonElement);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  test("styles the confirm button as destructive", () => {
    render(<DeleteRepositoryDialog {...baseProps} />);

    expect(confirmButton()?.className).toContain("bg-destructive");
  });

  test("cannot be dismissed or re-fired while the delete is in flight", () => {
    const onClose = mock(() => {});
    const onDelete = mock(() => {});
    render(
      <DeleteRepositoryDialog
        {...baseProps}
        onClose={onClose}
        onDelete={onDelete}
        isDeleting
      />,
    );

    const cancel = screen.getByText("Cancel").closest("button");
    const pending = screen.getByText("Deleting...").closest("button");
    expect(cancel?.disabled).toBe(true);
    expect(pending?.disabled).toBe(true);

    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    fireEvent.click(cancel as HTMLButtonElement);
    expect(onClose).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  test("shows the error from a failed attempt", () => {
    render(
      <DeleteRepositoryDialog
        {...baseProps}
        error="Unable to delete repository. Please try again."
      />,
    );

    expect(screen.getByRole("alert").textContent).toBe(
      "Unable to delete repository. Please try again.",
    );
  });
});
