import Avatar from "boring-avatars";
import { useState } from "react";

type Props = {
  userId: string;
  avatarUrl?: string | null;
  size?: number;
};

export function UserAvatar({ userId, avatarUrl, size = 32 }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (avatarUrl && avatarUrl !== failedUrl) {
    return (
      <img
        data-testid="user-avatar-image"
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        loading="lazy"
        onError={() => setFailedUrl(avatarUrl)}
        className="shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
      />
    );
  }

  return (
    <Avatar
      name={userId}
      variant="beam"
      size={size}
      aria-hidden="true"
      data-testid="user-avatar-placeholder"
      className="shrink-0"
    />
  );
}
