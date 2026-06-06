import sanitizeHtml from "sanitize-html";

/**
 * Sanitize readable article HTML before it is stored and later rendered.
 *
 * Extracted content comes from arbitrary public websites and is therefore
 * untrusted. We allow a typographic subset suited to articles and strip
 * anything that could execute code or leak data (scripts, styles, iframes,
 * event handlers, unsafe URL schemes).
 */
export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "blockquote", "pre", "code",
      "ul", "ol", "li",
      "a", "b", "strong", "i", "em", "u", "s", "sub", "sup", "mark", "small",
      "br", "hr", "span", "div",
      "img", "figure", "figcaption",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      "*": ["id"],
    },
    // Only safe URL schemes for links and images.
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["http", "https", "data"],
    },
    // Make external links safe to click.
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      }),
    },
    // Drop the contents of disallowed dangerous tags entirely.
    nonTextTags: ["style", "script", "textarea", "option", "noscript"],
  });
}
