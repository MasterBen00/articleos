import { render } from "@testing-library/react";
import { LibraryShortcuts } from "./library-shortcuts";

describe("LibraryShortcuts", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("moves focus forward with j", () => {
    document.body.innerHTML = [
      "<a href='/read/1' data-library-link='true'>One</a>",
      "<a href='/read/2' data-library-link='true'>Two</a>",
    ].join("");

    render(<LibraryShortcuts />);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
    expect(document.activeElement).toBe(document.querySelectorAll("a")[0]);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
    expect(document.activeElement).toBe(document.querySelectorAll("a")[1]);
  });

  it("moves focus backward with k", () => {
    document.body.innerHTML = [
      "<a href='/read/1' data-library-link='true'>One</a>",
      "<a href='/read/2' data-library-link='true'>Two</a>",
    ].join("");

    render(<LibraryShortcuts />);

    const links = document.querySelectorAll<HTMLAnchorElement>("a");
    links[1]?.focus();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k" }));
    expect(document.activeElement).toBe(links[0]);
  });
});
