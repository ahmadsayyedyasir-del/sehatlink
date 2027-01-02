// The trained classifier on top of the sentence model. model.json is written by
// `npm run model:train`.
import { predict } from "./classifier";
import type { Classifier } from "./check";
import { embed } from "./embed";
import { features } from "./features";
import model from "./model.json";

export const classifier: Classifier = {
  modelVersion: model.modelVersion,
  unclearThreshold: model.unclearThreshold,
  chapters: model.chapters,
  score: async (text) => predict(model, features(await embed(text), text, model.pieceIdf, model.pieceWeight)),
};
