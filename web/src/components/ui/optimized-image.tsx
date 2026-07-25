interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  loading?: "lazy" | "eager";
}

function buildCdnUrl(src: string): string {
  if (src.startsWith("http://") || src.startsWith("https://")) {
    if (src.includes("r2.cloudflarestorage.com")) {
      return src.replace(/\.(jpg|jpeg|png)$/, ".webp");
    }
    return src;
  }
  return src;
}

export function OptimizedImage({
  src,
  alt,
  width,
  height,
  className = "",
  loading = "lazy",
}: OptimizedImageProps) {
  return (
    <img
      src={buildCdnUrl(src)}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      className={className}
    />
  );
}
