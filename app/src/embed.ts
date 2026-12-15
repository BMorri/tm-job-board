/**
 * Embed support. ?embed=1 trims outer page padding for iframes.
 * The page posts its height to the parent so the host page can size the iframe:
 *   window.addEventListener("message", e => { if (e.data?.type === "tm-job-board:height") iframe.style.height = e.data.height + "px"; });
 */
export const isEmbed = new URLSearchParams(location.search).has("embed");

export function startHeightReporting() {
  if (window.parent === window) return;
  const send = () =>
    window.parent.postMessage({ type: "tm-job-board:height", height: document.documentElement.scrollHeight }, "*");
  new ResizeObserver(send).observe(document.body);
  send();
}
