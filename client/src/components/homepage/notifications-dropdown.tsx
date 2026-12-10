import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useSocketStore } from "@/hooks/useSocketStore";
import { apiClient } from "@/lib";
import { friendsPagePath } from "@/services/friendships";
import { formatDate } from "@/utils";

interface NotificationItem {
  id: string;
  type: string;
  content?: string | null;
  isRead: boolean;
  createdAt: string;
  issuer?: { id: string; username: string; avatar?: string | null } | null;
}

/** Where a notification leads when opened, or null when it has no destination yet. */
const getNotificationLink = (notification: NotificationItem): string | null => {
  const issuerId = notification.issuer?.id;
  switch (notification.type) {
    case "FRIEND_REQUEST":
      return issuerId ? friendsPagePath("requests", issuerId) : friendsPagePath("requests");
    case "FRIEND_ACCEPT":
      return issuerId ? friendsPagePath("friends", issuerId) : friendsPagePath("friends");
    case "GUILD_INVITE":
      // The community the user was added to now appears in their communities list.
      return "/homepage/message";
    default:
      return null;
  }
};

export const NotificationsDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const socket = useSocketStore((s) => s.socket);
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading: notificationsLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await apiClient.get<NotificationItem[]>("/notifications");
      return res.data;
    },
  });

  const openNotification = (notification: NotificationItem) => {
    if (!notification.isRead) markAsRead.mutate(notification.id);
    const link = getNotificationLink(notification);
    if (link) {
      setIsOpen(false);
      navigate(link);
    }
  };

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["notifications-unread"],
    queryFn: async () => {
      const res = await apiClient.get("/notifications/unread-count");
      return res.data;
    },
  });

  const markAsRead = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.patch(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      await apiClient.patch(`/notifications/read-all`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });

  // Listen for new notifications
  useEffect(() => {
    if (!socket) return;
    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread"] });
    };
    socket.on("new-notification", handler);
    return () => {
      socket.off("new-notification", handler);
    };
  }, [socket, queryClient]);

  const getNotificationText = (type: string, issuerName?: string) => {
    const name = issuerName || "Someone";
    switch (type) {
      case "FRIEND_REQUEST":
        return `${name} sent you a friend request.`;
      case "FRIEND_ACCEPT":
        return `${name} accepted your friend request.`;
      case "POST_LIKE":
        return `${name} liked your post.`;
      case "POST_COMMENT":
        return `${name} commented on your post.`;
      case "GUILD_INVITE":
        return `${name} added you to a community.`;
      default:
        return `${name} interacted with you.`;
    }
  };

  return (
    <div className="relative cursor-pointer">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex rounded-full p-2 text-[#464555] transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
      >
        <Bell className="size-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex size-2.5 items-center justify-center rounded-full bg-[#ae3115] text-[0px] text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 flex max-h-[400px] w-80 flex-col overflow-hidden rounded-xl border border-[#e5eeff] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[#e5eeff] p-3">
            <h3 className="font-bold text-[#0b1c30]">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead.mutate()}
                className="text-xs text-[#3525cd] hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="overflow-y-auto flex-1">
            {notificationsLoading ? (
              <div aria-label="Loading notifications" className="space-y-1 p-2" role="status">
                <span className="sr-only">Loading notifications…</span>
                {[0, 1, 2, 3].map((item) => (
                  <div className="flex items-start gap-3 rounded-lg p-2" key={item}>
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2 pt-1">
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-2.5 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-[#777587]">No notifications yet.</div>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => openNotification(notif)}
                  className={`flex w-full cursor-pointer items-start gap-3 p-3 text-left transition focus-visible:bg-[#e5eeff] focus-visible:outline-none ${
                    notif.isRead
                      ? "bg-white hover:bg-[#eff4ff]"
                      : "bg-[#e5eeff]/60 hover:bg-[#e5eeff]"
                  }`}
                >
                  <img
                    src={notif.issuer?.avatar || fallbackAvatar}
                    alt=""
                    className="size-10 rounded-full bg-[#dce9ff] object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-[#0b1c30]">
                      {getNotificationText(notif.type, notif.issuer?.username)}
                    </span>
                    {notif.content && (
                      <span className="mt-0.5 block truncate text-xs text-[#777587]">
                        "{notif.content}"
                      </span>
                    )}
                    <span className="mt-1 block text-[10px] text-[#3525cd]">
                      {formatDate(notif.createdAt)}
                    </span>
                  </span>
                  {!notif.isRead && (
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-[#4f46e5]" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
