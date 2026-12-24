export function EmbedPlayer({
  videoUrl,
  thumbnailUrl,
  title,
  autoplay,
  muted,
  loop,
  startTime,
}: {
  videoUrl: string;
  thumbnailUrl: string | null;
  title: string;
  autoplay: boolean;
  muted: boolean;
  loop: boolean;
  startTime: number | null;
}) {
  if (!videoUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-black text-center text-white/60">
        <p className="px-6 text-sm">This video is still processing or no longer available.</p>
      </div>
    );
  }

  // Append media fragment for start time if present
  let src = videoUrl;
  if (startTime !== null) {
    src = `${videoUrl}#t=${startTime}`;
  }

  return (
    <video
      className="h-full w-full object-contain"
      src={src}
      poster={thumbnailUrl ?? undefined}
      controls
      playsInline
      preload="metadata"
      title={title}
      autoPlay={autoplay}
      muted={muted}
      loop={loop}
    />
  );
}
