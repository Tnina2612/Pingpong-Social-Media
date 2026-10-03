import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { useSocketStore } from "@/hooks/useSocketStore";
import { apiClient } from "@/lib";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDate } from "@/utils";

export const NotificationsDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const socket = useSocketStore((s) => s.socket);
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await apiClient.get("/notifications");
      return res.data;
    },
  });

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
      default:
        return `${name} interacted with you.`;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center text-gray-300 hover:text-white hover:bg-gray-600 transition"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-gray-800 border border-gray-700 rounded-lg shadow-xl overflow-hidden z-50 flex flex-col max-h-[400px]">
          <div className="p-3 border-b border-gray-700 flex items-center justify-between">
            <h3 className="text-white font-bold">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead.mutate()}
                className="text-blue-400 text-xs hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-400 text-sm">
                No notifications yet.
              </div>
            ) : (
              notifications.map((notif: any) => (
                <div
                  key={notif.id}
                  onClick={() => {
                    if (!notif.isRead) markAsRead.mutate(notif.id);
                  }}
                  className={`p-3 flex items-start gap-3 cursor-pointer transition ${
                    notif.isRead ? "bg-gray-800 hover:bg-gray-700" : "bg-gray-700/50 hover:bg-gray-700"
                  }`}
                >
                  <img
                    src={notif.issuer?.avatar || "/default.png"}
                    className="w-10 h-10 rounded-full bg-gray-600"
                  />
                  <div className="flex-1">
                    <p className="text-sm text-gray-200">
                      {getNotificationText(notif.type, notif.issuer?.username)}
                    </p>
                    {notif.content && (
                      <p className="text-xs text-gray-400 truncate mt-0.5">"{notif.content}"</p>
                    )}
                    <span className="text-[10px] text-blue-400 mt-1 block">
                      {formatDate(notif.createdAt)}
                    </span>
                  </div>
                  {!notif.isRead && <div className="w-2 h-2 rounded-full bg-blue-500 mt-2" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
