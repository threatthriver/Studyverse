const { assertFails, assertSucceeds, initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-project",
    firestore: {
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("Studyverse Firestore Rules", () => {
  it("should allow a participant to update accentColor", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await db.collection("rooms").doc("room1").set({
        ownerId: "owner1",
        participants: ["user1"]
      });
    });

    const alice = testEnv.authenticatedContext("user1", { email: "user1@example.com" });
    const db = alice.firestore();

    await assertSucceeds(
      db.collection("rooms").doc("room1").update({
        accentColor: "#FFFFFF"
      })
    );
  });

  it("should deny a non-participant to update accentColor", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await db.collection("rooms").doc("room1").set({
        ownerId: "owner1",
        participants: ["user1"]
      });
    });

    const bob = testEnv.authenticatedContext("user2", { email: "user2@example.com" });
    const db = bob.firestore();

    await assertFails(
      db.collection("rooms").doc("room1").update({
        accentColor: "#FFFFFF"
      })
    );
  });
});
