import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AskChat } from "./ask-chat";

const readSSEMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/streaming/client", () => ({
  readSSE: readSSEMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

describe("AskChat", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    readSSEMock.mockReset();
  });

  it("renders streamed answers and citations", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 200 })),
    );
    readSSEMock.mockImplementation(async (_response, onEvent) => {
      onEvent({
        event: "sources",
        data: {
          sources: [{ id: "article-1", title: "Rust Async", source: "blog.rs" }],
        },
      });
      onEvent({ event: "token", data: { token: "Hello " } });
      onEvent({ event: "token", data: { token: "world." } });
      onEvent({ event: "done", data: {} });
    });

    render(<AskChat />);

    await user.type(screen.getByRole("textbox"), "What did I save?");
    await user.click(screen.getByRole("button", { name: /ask/i }));

    expect(await screen.findByText("What did I save?")).toBeInTheDocument();
    expect(await screen.findByText("Hello world.")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Rust Async" })).toHaveAttribute(
      "href",
      "/read/article-1",
    );
  });

  it("surfaces stream errors", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 200 })),
    );
    readSSEMock.mockImplementation(async (_response, onEvent) => {
      onEvent({ event: "error", data: { message: "Too many questions right now." } });
    });

    render(<AskChat />);

    await user.type(screen.getByRole("textbox"), "Why?");
    await user.click(screen.getByRole("button", { name: /ask/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Too many questions right now.",
      );
    });
  });
});
