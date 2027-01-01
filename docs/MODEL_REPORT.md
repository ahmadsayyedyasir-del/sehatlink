# Model report

Written by `npm run model:eval`. Do not edit by hand.

**The training sentences were written with AI help and have not been reviewed by a doctor.** The specialty and ICD-10 labels are first drafts, and so are the emergency rules. Nothing here is a clinical result.

## Model

- Version `logreg-7a6a49834e`
- Embeddings: `Xenova/paraphrase-multilingual-MiniLM-L12-v2`, quantised (q8), CPU
- Classifier: logistic regression, L2 0.0003, 10 specialties
- Below a top probability of 0.52 the result is "unclear"

## Cross-validation on the training sentences

300 sentences in 128 groups, 5 folds, seed 2027. The versions of one complaint in different languages stay in the same fold.

These numbers say how well the model repeats the labels of sentences written in one style. **They are not a measure of how well it reads real patients.** L2 and the threshold were chosen on these same folds, so the numbers are also a little optimistic.

| Measure | Score |
| --- | --- |
| First suggestion correct | 160 of 300 |
| Correct within three | 228 of 300 |
| First correct, Urdu script | 73 of 120 |
| First correct, Roman Urdu | 30 of 100 |
| First correct, English | 57 of 80 |
| Baseline: most similar training sentence | 123 of 300 |
| Not called unclear | 137 of 300 |
| Correct among those | 117 of 137 |

The threshold is the lowest one at which at least 85% of the answers above it are correct in the folds.

## Test on sentences from real people

**Score not available.** All 60 rows of `data/symptom_test.csv` are empty. The team has to fill them with words from real people.

Emergency recall on the test file: score not available.

## Memory

The evaluation process used 498 MB with the model loaded.
