import type { CSSProperties } from "react";
import { photoStyle, type Photo } from "../data/photos";

export default function PhotoImage({
  photo,
  className = "",
  style,
}: {
  photo: Photo;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`bg-cover bg-no-repeat ${className}`}
      style={{ ...photoStyle(photo), ...style }}
      role="img"
      aria-label={photo.title}
    />
  );
}
