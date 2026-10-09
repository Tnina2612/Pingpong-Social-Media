import { faker } from "@faker-js/faker";
import {
  AttachmentStatus,
  AttachmentType,
  NotificationType,
  PostStatus,
  PrismaClient,
  TargetLikeType,
} from "@prisma/client";
import * as bcrypt from "bcrypt";
import * as dotenv from "dotenv";

const nodeEnvironment = process.env.NODE_ENV || "development";
dotenv.config({
  path: [`.env.${nodeEnvironment}.local`, `.env.${nodeEnvironment}`],
});

const prisma = new PrismaClient({
  accelerateUrl: process.env.DATABASE_URL,
} as any);

const CATEGORIES = [
  "Technology",
  "Sports",
  "Music",
  "Movies",
  "Gaming",
  "News",
  "Programming",
  "Food",
  "Fashion and beauty",
  "Business and finance",
  "Arts and culture",
  "Animal",
  "Funny",
  "Science",
  "Nature",
  "Politics",
  "Anime and manga",
];

// Helper to chunk arrays
function chunkArray<T>(array: T[], size: number): T[][] {
  const result = [] as T[][];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

async function main() {
  console.log("🌱 Starting Synthetic Data Enrichment...");

  // 1. Upsert Categories
  console.log("Ensuring categories exist...");
  for (const catName of CATEGORIES) {
    await prisma.category.upsert({
      where: { name: catName },
      update: {},
      create: { name: catName },
    });
  }
  const dbCategories = await prisma.category.findMany();

  // 2. Generate Synthetic Users
  console.log("Generating 25 synthetic users...");
  const hashedPassword = await bcrypt.hash("password123", 10);

  const userCreates = Array.from({ length: 25 }).map(() => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const username =
      faker.internet
        .username({ firstName, lastName })
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") + faker.string.numeric(3);
    const createdAt = faker.date.past({ years: 1 });
    const selectedCats = faker.helpers.arrayElements(CATEGORIES, { min: 2, max: 4 });

    return prisma.user.create({
      data: {
        username,
        email: faker.internet.email({ firstName, lastName }),
        password: hashedPassword,
        avatar: faker.image.avatar(),
        bio: faker.person.bio(),
        isActivated: true,
        createdAt,
        updatedAt: createdAt,
        lastSeen: faker.date.recent({ days: 30 }),
        selectedCategories: selectedCats,
      },
    });
  });

  const newUsers = await Promise.all(userCreates);

  // Get all users
  const allUsers = await prisma.user.findMany({
    select: { id: true, createdAt: true, username: true },
  });
  console.log(`Total users in DB now: ${allUsers.length}`);

  // 3. Generate Friendships
  console.log("Generating friendships...");
  const friendshipCount = 0;

  const friendshipPromises: Promise<any>[] = [];
  for (const user of newUsers) {
    const numFriends = faker.number.int({ min: 3, max: 10 });
    const friends = faker.helpers.arrayElements(
      allUsers.filter((u) => u.id !== user.id),
      numFriends,
    );
    for (const friend of friends) {
      const friendDate = faker.date.between({ from: user.createdAt, to: new Date() });
      friendshipPromises.push(
        prisma.friendship
          .create({
            data: {
              requesterId: user.id,
              receiverId: friend.id,
              status: "ACCEPTED",
              createdAt: friendDate,
            },
          })
          .catch(() => null), // Ignore unique constraints
      );
    }
  }
  const friendshipResults = await Promise.all(friendshipPromises);
  console.log(`Created ~${friendshipResults.filter(Boolean).length} friendships.`);

  // 4. Generate Posts
  console.log("Generating posts...");
  const postPromises: Promise<any>[] = [];
  for (const user of newUsers) {
    const numPosts = faker.number.int({ min: 2, max: 5 });
    for (let i = 0; i < numPosts; i++) {
      const postDate = faker.date.between({ from: user.createdAt, to: new Date() });
      const numCats = faker.number.int({ min: 1, max: 3 });
      const cats = faker.helpers.arrayElements(dbCategories, numCats);
      const hasImage = faker.datatype.boolean({ probability: 0.4 });

      postPromises.push(
        prisma.post.create({
          data: {
            authorId: user.id,
            content: faker.lorem.paragraphs({ min: 1, max: 3 }),
            status: PostStatus.PENDING,
            createdAt: postDate,
            updatedAt: postDate,
            categories: { connect: cats.map((c) => ({ id: c.id })) },
            attachments: hasImage
              ? {
                  create: {
                    url: faker.image.url({ width: 800, height: 600 }),
                    publicId: faker.string.uuid(),
                    type: AttachmentType.IMAGE,
                    filename: `image_${faker.string.alphanumeric(8)}.jpg`,
                    mimeType: "image/jpeg",
                    size: faker.number.int({ min: 10000, max: 5000000 }),
                    status: AttachmentStatus.USED,
                    createdAt: postDate,
                  },
                }
              : undefined,
          },
        }),
      );
    }
  }

  // Execute in chunks
  const postChunks = chunkArray(postPromises, 20);
  let newPostsCount = 0;
  for (const chunk of postChunks) {
    const results = await Promise.all(chunk);
    newPostsCount += results.length;
  }
  console.log(`Created ${newPostsCount} posts.`);

  // 5. Generate Likes, Comments, and Notifications
  console.log("Generating likes, comments, and notifications...");
  const allPosts = await prisma.post.findMany({
    take: 200,
    orderBy: { createdAt: "desc" },
    select: { id: true, authorId: true, createdAt: true },
  });

  const interactionPromises: Promise<any>[] = [];

  for (const post of allPosts) {
    const numLikes = faker.number.int({ min: 0, max: 10 });
    const likers = faker.helpers.arrayElements(allUsers, numLikes);
    for (const liker of likers) {
      if (liker.id === post.authorId) continue;
      const likeDate = faker.date.between({ from: post.createdAt, to: new Date() });

      interactionPromises.push(
        prisma.like
          .create({
            data: {
              userId: liker.id,
              targetType: TargetLikeType.POST,
              postId: post.id,
              createdAt: likeDate,
            },
          })
          .catch(() => null),
      );
      interactionPromises.push(
        prisma.notification.create({
          data: {
            recipientId: post.authorId,
            issuerId: liker.id,
            type: NotificationType.POST_LIKE,
            postId: post.id,
            createdAt: likeDate,
            updatedAt: likeDate,
            isRead: faker.datatype.boolean(),
          },
        }),
      );
    }

    const numComments = faker.number.int({ min: 0, max: 5 });
    for (let c = 0; c < numComments; c++) {
      const commenter = faker.helpers.arrayElement(allUsers);
      const commentDate = faker.date.between({ from: post.createdAt, to: new Date() });
      const commentContent = faker.lorem.sentences({ min: 1, max: 2 });

      interactionPromises.push(
        prisma.comment.create({
          data: {
            content: commentContent,
            authorId: commenter.id,
            postId: post.id,
            createdAt: commentDate,
            updatedAt: commentDate,
          },
        }),
      );
      if (commenter.id !== post.authorId) {
        interactionPromises.push(
          prisma.notification.create({
            data: {
              recipientId: post.authorId,
              issuerId: commenter.id,
              type: NotificationType.POST_COMMENT,
              postId: post.id,
              content: commentContent.substring(0, 50),
              createdAt: commentDate,
              updatedAt: commentDate,
              isRead: faker.datatype.boolean(),
            },
          }),
        );
      }
    }
  }

  const intChunks = chunkArray(interactionPromises, 50);
  let interactionsDone = 0;
  for (const chunk of intChunks) {
    await Promise.all(chunk);
    interactionsDone += chunk.length;
    process.stdout.write(
      `\rInteractions processed: ${interactionsDone} / ${interactionPromises.length}`,
    );
  }
  console.log(`\nFinished likes, comments, and notifications.`);

  // 6. Direct Messages
  console.log("Generating conversations and DMs...");
  const conversationPromises: Promise<any>[] = [];

  for (const user of newUsers) {
    const chatPartners = faker.helpers.arrayElements(
      allUsers.filter((u) => u.id !== user.id),
      faker.number.int({ min: 1, max: 3 }),
    );
    for (const partner of chatPartners) {
      // Find or create conversation sequentially since they can conflict easily
      let conversation = await prisma.conversation.findFirst({
        where: {
          OR: [
            { userOneId: user.id, userTwoId: partner.id },
            { userOneId: partner.id, userTwoId: user.id },
          ],
        },
      });
      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            userOneId: user.id,
            userTwoId: partner.id,
            createdAt: faker.date.past({ years: 1 }),
          },
        });
      }

      const numMsgs = faker.number.int({ min: 5, max: 15 });
      let lastMsgDate = conversation.createdAt;
      for (let m = 0; m < numMsgs; m++) {
        lastMsgDate = faker.date.between({ from: lastMsgDate, to: new Date() });
        conversationPromises.push(
          prisma.directMessage.create({
            data: {
              conversationId: conversation.id,
              senderId: faker.datatype.boolean() ? user.id : partner.id,
              content: faker.lorem.sentence(),
              createdAt: lastMsgDate,
              updatedAt: lastMsgDate,
              deleted: faker.datatype.boolean({ probability: 0.1 }),
            },
          }),
        );
      }
    }
  }

  const dmChunks = chunkArray(conversationPromises, 50);
  let dmsDone = 0;
  for (const chunk of dmChunks) {
    await Promise.all(chunk);
    dmsDone += chunk.length;
    process.stdout.write(`\rDMs processed: ${dmsDone} / ${conversationPromises.length}`);
  }
  console.log(`\n✅ Synthetic data enrichment completed successfully!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
