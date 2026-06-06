import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LibraryControls } from "./library-controls";

const push = vi.fn();
let currentParams = new URLSearchParams("page=3&sort=newest");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => currentParams,
}));

describe("LibraryControls", () => {
  beforeEach(() => {
    push.mockReset();
    currentParams = new URLSearchParams("page=3&sort=newest");
  });

  it("drops the current page when filters change", async () => {
    const user = userEvent.setup();
    render(<LibraryControls categories={["AI"]} />);

    await user.selectOptions(screen.getByLabelText(/category/i), "AI");

    expect(push).toHaveBeenCalledWith("/?sort=newest&category=AI");
  });
});
