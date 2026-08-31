"use client";

import { Badge } from "@/components/ui/badge";
import { STATUS_META, type PostStatus } from "@/lib/types";
import {
  Type,
  Image as ImageIcon,
  Video,
  ImagePlus,
  Clapperboard,
} from "lucide-react";

const TYPE_ICON: Record<string, any> = {
  text: Type,
  image: ImageIcon,
  video: Video,
  image_text: ImagePlus,
  video_text: Clapperboard,
};

export function StatusBadge({ status }: { status: PostStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
      style={{ color: meta.color, backgroundColor: meta.bg }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export function TypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = TYPE_ICON[type] || Type;
  return <Icon className={className || "w-4 h-4"} />;
}

export function TypeBadge({ type }: { type: string }) {
  const labels: Record<string, string> = {
    text: "Texte",
    image: "Image",
    video: "Vidéo",
    image_text: "Image + Texte",
    video_text: "Vidéo + Texte",
  };
  return (
    <Badge variant="outline" className="text-xs font-normal">
      {labels[type] || type}
    </Badge>
  );
}
