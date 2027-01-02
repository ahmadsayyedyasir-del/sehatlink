# Model report

Written by `npm run model:eval`. Do not edit by hand.

**The training sentences were written with AI help and have not been reviewed by a doctor.** The specialty and ICD-10 labels are first drafts, and so are the emergency rules. Nothing here is a clinical result.

## Model

- Version `logreg-e9d6537bc8`
- Embeddings: `Xenova/paraphrase-multilingual-MiniLM-L12-v2`, quantised (q8), CPU
- Classifier: logistic regression, L2 0.00001, 10 specialties
- It reads the sentence vector and 8192 places of letter pieces (weight 1.5), because Roman Urdu has no fixed spelling
- Below a top probability of 0.43 the result is "unclear"

## Cross-validation on the training sentences

826 sentences in 586 groups, 5 folds, seed 2027. The versions of one complaint in different languages stay in the same fold.

These numbers say how well the model repeats the labels of sentences written in one style. **They are not a measure of how well it reads real patients.** L2, the letter weight and the threshold were chosen on these same folds, so the numbers are also a little optimistic.

| Measure | Score |
| --- | --- |
| First suggestion correct | 654 of 826 |
| Correct within three | 757 of 826 |
| First correct, Urdu script | 163 of 200 |
| First correct, Roman Urdu | 358 of 466 |
| First correct, English | 133 of 160 |
| Baseline: most similar training sentence | 396 of 826 |
| Not called unclear | 734 of 826 |
| Correct among those | 624 of 734 |

The threshold is the lowest one at which at least 85% of the answers above it are correct in the folds.

## Holdout: messy sentences, never trained on

100 sentences written with AI help to look like quick typing, mostly Roman Urdu with uneven spelling. They were written before the model was improved and are not in the training data. Some training sentences of the same style were added after the first score on them, so the numbers may be a little optimistic. **They are still not words from real patients.**

| Measure | Score |
| --- | --- |
| First suggestion correct | 84 of 100 |
| Correct within three | 96 of 100 |
| First correct, Urdu script | 18 of 20 |
| First correct, Roman Urdu | 56 of 70 |
| First correct, English | 10 of 10 |
| Not called unclear | 89 of 100 |
| Correct among those | 80 of 89 |

The earlier model (300 sentences, sentence vector only) scored 52 of 100 first and 75 of 100 within three on the same sentences, and 26 of 70 in Roman Urdu.

## Test on sentences from real people

**Score not available.** All 60 rows of `data/symptom_test.csv` are empty. The team has to fill them with words from real people.

Emergency recall on the test file: score not available.

## Memory

The evaluation process used 544 MB with the model loaded.
