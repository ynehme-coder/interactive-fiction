// RULE 3: a story graph must hold together before it can be published.
//
// Pure function: data in, result out. No database, no Express, so it is easy to test.
//   scenes:       [{ id, title, isEnding }]
//   choices:      [{ fromSceneId, toSceneId }]
//   startSceneId: number or null
// Returns { noStartScene, unreachable: [{id, title}], deadEnds: [{id, title}] }.
export function validateStoryGraph({ scenes, choices, startSceneId }) {
  const sceneIds = new Set(scenes.map((s) => s.id));

  // Adjacency list: scene id -> ids of the scenes its choices lead to
  const outgoing = new Map(scenes.map((s) => [s.id, []]));
  for (const c of choices) {
    if (outgoing.has(c.fromSceneId) && sceneIds.has(c.toSceneId)) {
      outgoing.get(c.fromSceneId).push(c.toSceneId);
    }
  }

  // Dead ends: no choice leaves the scene, and it is not marked as an ending
  const deadEnds = scenes
    .filter((s) => !s.isEnding && outgoing.get(s.id).length === 0)
    .map(({ id, title }) => ({ id, title }));

  // No usable start scene: there is nothing to walk from
  const noStartScene = startSceneId == null || !sceneIds.has(startSceneId);
  if (noStartScene) {
    return { noStartScene: true, unreachable: [], deadEnds };
  }

  // Breadth-first search from the start scene.
  // `visited` is what makes cycles safe: each scene is queued at most once.
  const visited = new Set([startSceneId]);
  const queue = [startSceneId];
  for (let i = 0; i < queue.length; i++) {
    for (const next of outgoing.get(queue[i])) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  // Anything the search never reached is unreachable
  const unreachable = scenes
    .filter((s) => !visited.has(s.id))
    .map(({ id, title }) => ({ id, title }));

  return { noStartScene: false, unreachable, deadEnds };
}

export function isPublishable(result) {
  return !result.noStartScene && result.unreachable.length === 0 && result.deadEnds.length === 0;
}