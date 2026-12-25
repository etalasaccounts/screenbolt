export function watchUrl(videoId: string): string {
  return `${window.location.origin}/watch/${videoId}`
}

export function embedCode(videoId: string): string {
  return `<div style="position:relative;padding-top:56.25%">
  <iframe src="${window.location.origin}/embed/${videoId}" loading="lazy" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allow="fullscreen; autoplay; picture-in-picture" allowfullscreen title="Screenbolt recording"></iframe>
</div>`
}
