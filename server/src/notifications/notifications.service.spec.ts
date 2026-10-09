import { NotificationType } from "@prisma/client";
import { NotificationsService } from "./notifications.service";

describe("NotificationsService", () => {
  const prisma = {
    notification: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  const gateway = { sendNotification: jest.fn() };
  let service: NotificationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NotificationsService(prisma as never, gateway as never);
  });

  it("does not create a notification when the issuer is the recipient", async () => {
    await expect(
      service.createNotification({
        recipientId: "user-1",
        issuerId: "user-1",
        type: NotificationType.POST_LIKE,
      }),
    ).resolves.toBeNull();
    expect(prisma.notification.create).not.toHaveBeenCalled();
    expect(gateway.sendNotification).not.toHaveBeenCalled();
  });

  it("persists and broadcasts a notification", async () => {
    const notification = { id: "notification-1", recipientId: "user-2" };
    const data = {
      recipientId: "user-2",
      issuerId: "user-1",
      type: NotificationType.POST_COMMENT,
      postId: "post-1",
    };
    prisma.notification.create.mockResolvedValue(notification);

    await expect(service.createNotification(data)).resolves.toBe(notification);
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data,
      include: {
        issuer: { select: { id: true, username: true, avatar: true } },
      },
    });
    expect(gateway.sendNotification).toHaveBeenCalledWith("user-2", notification);
  });

  it("does not broadcast when persistence fails", async () => {
    prisma.notification.create.mockRejectedValue(new Error("database unavailable"));

    await expect(
      service.createNotification({ recipientId: "user-2", type: NotificationType.POST_LIKE }),
    ).rejects.toThrow("database unavailable");
    expect(gateway.sendNotification).not.toHaveBeenCalled();
  });

  it("returns the latest 50 notifications for a user", async () => {
    const notifications = [{ id: "notification-1" }];
    prisma.notification.findMany.mockResolvedValue(notifications);

    await expect(service.getUserNotifications("user-1")).resolves.toBe(notifications);
    expect(prisma.notification.findMany).toHaveBeenCalledWith({
      where: { recipientId: "user-1" },
      include: {
        issuer: { select: { id: true, username: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  });

  it("counts only unread notifications for the user", async () => {
    prisma.notification.count.mockResolvedValue(4);

    await expect(service.getUnreadCount("user-1")).resolves.toBe(4);
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { recipientId: "user-1", isRead: false },
    });
  });

  it("marks only an owned notification as read", async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.markAsRead("user-1", "notification-1")).resolves.toEqual({ count: 1 });
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: "notification-1", recipientId: "user-1" },
      data: { isRead: true },
    });
  });

  it("marks all unread notifications for a user as read", async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 3 });

    await expect(service.markAllAsRead("user-1")).resolves.toEqual({ count: 3 });
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { recipientId: "user-1", isRead: false },
      data: { isRead: true },
    });
  });
});
