import { initialsOf } from "../lib/format";

interface AvatarProps {
  name: string;
  image?: string | null | undefined;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

function avatarVariant(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 33 + name.charCodeAt(index)) % 5;
  }
  return hash;
}

export function Avatar({ name, image, size = "md", className = "" }: AvatarProps) {
  return (
    <span
      className={`avatar avatar--${size} avatar--v${avatarVariant(name)} ${className}`.trim()}
      title={name}
    >
      {image ? <img src={image} alt="" /> : <span aria-hidden="true">{initialsOf(name)}</span>}
      <span className="sr-only">{name}</span>
    </span>
  );
}
