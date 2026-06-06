import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthForm } from "./auth-form";

describe("AuthForm", () => {
  it("shows the name field in signup mode and not in signin mode", () => {
    const action = vi.fn(async () => null);
    const { rerender } = render(<AuthForm action={action} mode="signup" />);

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();

    rerender(<AuthForm action={action} mode="signin" />);

    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
  });

  it("renders server errors returned by the action", async () => {
    const user = userEvent.setup();
    const action = vi.fn(async () => ({ ok: false as const, error: "Bad credentials." }));
    render(<AuthForm action={action} mode="signin" />);

    await user.type(screen.getByLabelText(/email/i), "a@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Bad credentials.");
  });
});
