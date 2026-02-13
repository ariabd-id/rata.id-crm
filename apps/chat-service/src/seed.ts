import { PrismaClient } from '../../../node_modules/.prisma/chat-client';

async function main() {
  const prisma = new PrismaClient();
  const room = await prisma.chatRoom.create({
    data: { title: 'General' },
  });
  console.log('seeded room:', room);
  await prisma.$disconnect();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
