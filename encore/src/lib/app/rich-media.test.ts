import { expect, it } from "vitest";
import { mediaEmbedSource } from "./rich-media";
it("rejects arbitrary embeds and executable URL schemes", () => {
  expect(mediaEmbedSource("javascript:alert(1)")).toBeNull();
  expect(mediaEmbedSource("https://evil.test/video")).toBeNull();
  expect(mediaEmbedSource("https://youtube.com.evil.test/watch?v=abcdefghijk")).toBeNull();
});
it("preserves supported official players with validated IDs", () => {
  expect(mediaEmbedSource("https://youtu.be/abcdefghijk")).toBe(
    "https://www.youtube-nocookie.com/embed/abcdefghijk",
  );
  expect(mediaEmbedSource("https://vimeo.com/12345")).toBe("https://player.vimeo.com/video/12345");
});
it("does not accept provider credentials or markup in source URLs", () => {
  expect(mediaEmbedSource("https://user:pass@vimeo.com/12345")).toBeNull();
  expect(mediaEmbedSource("https://vimeo.com/<script>")).toBeNull();
});
