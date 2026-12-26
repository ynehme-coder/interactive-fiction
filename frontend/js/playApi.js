import { api } from "./api.js";

// Choices
export const createChoice = (sceneId, data) =>
  api(`/scenes/${sceneId}/choices`, { method: "POST", body: data });
export const updateChoice = (id, updates) =>
  api(`/choices/${id}`, { method: "PATCH", body: updates });
export const deleteChoice = (id) => api(`/choices/${id}`, { method: "DELETE" });

// Plays
export const startPlay = (storyId) => api("/plays", { method: "POST", body: { storyId } });
export const getPlay = (id) => api(`/plays/${id}`);
export const makeMove = (playId, choiceId) =>
  api(`/plays/${playId}/choices`, { method: "POST", body: { choiceId } });