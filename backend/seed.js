import { prisma } from "./db.js";

// scenes is an object: { key: { title, body, isEnding?, choices?: [{ text, to: otherKey }] } }
async function createStory({ title, summary, published, start, scenes }) {
  const story = await prisma.story.create({ data: { title, summary, published } });

  // Pass 1: create the scenes, remembering each one's database id
  const ids = {};
  for (const [key, s] of Object.entries(scenes)) {
    const scene = await prisma.scene.create({
      data: { storyId: story.id, title: s.title, body: s.body, isEnding: s.isEnding ?? false },
    });
    ids[key] = scene.id;
  }

  // Pass 2: create the choices now that every scene has an id
  for (const [key, s] of Object.entries(scenes)) {
    for (const c of s.choices ?? []) {
      await prisma.choice.create({
        data: { text: c.text, fromSceneId: ids[key], toSceneId: ids[c.to] },
      });
    }
  }

  // Pass 3: set the start scene
  await prisma.story.update({ where: { id: story.id }, data: { startSceneId: ids[start] } });
  return story;
}

async function main() {
  // Clear old data (children first) so seeding twice is harmless
  await prisma.playthrough.deleteMany();
  await prisma.choice.deleteMany();
  await prisma.scene.deleteMany();
  await prisma.story.deleteMany();

  // VALID story: 8 scenes, all reachable, every scene has choices or is an ending
  await createStory({
    title: "The Cellar Door",
    summary: "You wake in the dark. Find a way out.",
    published: true,
    start: "cellar",
    scenes: {
      cellar: {
        title: "The Cellar",
        body: "You wake in a dark cellar. Water drips somewhere. Your hands find cold stone.",
        choices: [
          { text: "Light a match", to: "lit" },
          { text: "Feel along the wall", to: "wall" },
        ],
      },
      lit: {
        title: "The Lit Cellar",
        body: "The match flares. You see a ladder, and a trapdoor in the floor.",
        choices: [
          { text: "Climb the ladder", to: "ladder" },
          { text: "Open the trapdoor", to: "trapdoor" },
        ],
      },
      wall: {
        title: "The Door",
        body: "Your fingers find rough wood and a keyhole.",
        choices: [
          { text: "Try the handle", to: "locked" },
          { text: "Go back to the middle of the room", to: "cellar" },
        ],
      },
      locked: {
        title: "Locked",
        body: "The door is locked. Something scrapes on the other side.",
        choices: [
          { text: "Knock", to: "stranger" },
          { text: "Step back", to: "cellar" },
        ],
      },
      ladder: {
        title: "Daylight",
        body: "You climb into daylight. You are free. The end.",
        isEnding: true,
      },
      trapdoor: {
        title: "The Trapdoor",
        body: "Stairs descend into a cold tunnel.",
        choices: [
          { text: "Follow the tunnel", to: "tunnel" },
          { text: "Close the trapdoor", to: "lit" },
        ],
      },
      stranger: {
        title: "The Keeper",
        body: "A kind old keeper unlocks the door and offers you tea. The end.",
        isEnding: true,
      },
      tunnel: {
        title: "The Flooded Chamber",
        body: "The tunnel ends in black water. You turn back too late. The end.",
        isEnding: true,
      },
    },
  });

  // BROKEN story: "The Attic" is unreachable and "The Beach" is a dead end
  await createStory({
    title: "The Lost Lighthouse",
    summary: "A deliberately broken story used to demonstrate publication refusal.",
    published: false,
    start: "shore",
    scenes: {
      shore: {
        title: "The Shore",
        body: "Waves crash. A lighthouse looms to your left; a beach stretches to your right.",
        choices: [
          { text: "Climb the lighthouse", to: "tower" },
          { text: "Walk along the beach", to: "beach" },
        ],
      },
      tower: {
        title: "The Tower",
        body: "A dark spiral staircase.",
        choices: [{ text: "Go up", to: "lamp" }],
      },
      beach: {
        title: "The Beach",
        body: "Footprints lead nowhere. There is nothing more to do here.",
        // no choices and not an ending → dead end
      },
      lamp: {
        title: "The Lamp Room",
        body: "The great lamp turns. You are safe. The end.",
        isEnding: true,
      },
      attic: {
        title: "The Attic",
        body: "A hidden attic that no choice leads to.",
        choices: [{ text: "Go back down", to: "shore" }],
        // nothing leads here → unreachable
      },
    },
  });

  console.log("Seeded 2 stories (1 valid, 1 deliberately broken).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());