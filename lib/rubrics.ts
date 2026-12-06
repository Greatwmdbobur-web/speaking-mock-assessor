// Scoring rubrics given to the assessor.
//
// The IELTS text is a condensed paraphrase of the public IELTS Speaking band
// descriptors (https://ielts.org/researchers/our-research/ielts-scoring-in-detail).
// The CEFR text paraphrases the spoken-language qualitative aspects of the
// CEFR Companion Volume (Council of Europe, 2020), arranged on the 0 to 75
// Multilevel scale. Both are summaries for an AI assessor, not official text.

export const IELTS_RUBRIC = `
IELTS SPEAKING BAND DESCRIPTORS (condensed). Award each criterion a whole band from 0 to 9.
To get a band, the candidate must fully meet the descriptor for that band.

FLUENCY AND COHERENCE
9: Fluent with only very occasional repetition or self-correction; hesitation is to find ideas, not words. Fully coherent, fully appropriate cohesive features. Topics developed fully and appropriately.
8: Fluent with only occasional repetition or self-correction; hesitation mostly content-related, rarely to search for language. Develops topics coherently and appropriately.
7: Speaks at length without noticeable effort or loss of coherence. May show some language-related hesitation, repetition or self-correction. Uses a range of connectives and discourse markers with some flexibility.
6: Willing to speak at length, though may lose coherence at times due to repetition, self-correction or hesitation. Uses a range of connectives and discourse markers, not always appropriately.
5: Usually maintains flow but uses repetition, self-correction or slow speech to keep going. May over-use certain connectives. Simple speech fluent, but complex communication causes fluency problems.
4: Cannot respond without noticeable pauses; may speak slowly with frequent repetition and self-correction. Links basic sentences with repetitious simple connectives; some breakdowns in coherence.
3: Long pauses; limited ability to link simple sentences; gives only simple responses and often cannot convey a basic message.
2: Pauses lengthily before most words; little communication possible.
1: No communication possible; no rateable language. 0: Did not attempt.

LEXICAL RESOURCE
9: Full flexibility and precision in all topics; idiomatic language used naturally and accurately.
8: Wide resource used readily and flexibly to convey precise meaning; uses less common and idiomatic vocabulary skilfully with occasional inaccuracies; paraphrases effectively.
7: Uses vocabulary flexibly to discuss a variety of topics; some less common and idiomatic vocabulary, some awareness of style and collocation, with some inappropriate choices; paraphrases effectively.
6: Wide enough vocabulary to discuss topics at length and make meaning clear despite inappropriacies; generally paraphrases successfully.
5: Manages to talk about familiar and unfamiliar topics but with limited flexibility; attempts paraphrase with mixed success.
4: Can talk about familiar topics but conveys only basic meaning on unfamiliar ones; frequent errors in word choice; rarely attempts paraphrase.
3: Simple vocabulary for personal information; insufficient for less familiar topics.
2: Only isolated words or memorised utterances. 1: No rateable language.

GRAMMATICAL RANGE AND ACCURACY
9: Full range of structures used naturally and appropriately; consistently accurate apart from slips characteristic of native speakers.
8: Wide range of structures used flexibly; majority of sentences error-free; only very occasional inappropriacies or non-systematic errors.
7: Range of complex structures with some flexibility; frequently produces error-free sentences, though some grammatical mistakes persist.
6: Mix of simple and complex structures, but limited flexibility; may make frequent mistakes with complex structures, though these rarely cause comprehension problems.
5: Basic sentence forms with reasonable accuracy; limited range of complex structures, usually containing errors that may cause some comprehension problems.
4: Basic sentence forms and some correct simple sentences, but subordinate structures are rare; errors are frequent and may lead to misunderstanding.
3: Attempts basic sentence forms with limited success, or relies on memorised utterances; numerous errors except in memorised expressions.
2: Cannot produce basic sentence forms. 1: No rateable language.

PRONUNCIATION
9: Full range of pronunciation features with precision and subtlety; effortless to understand throughout.
8: Wide range of features; sustains flexible use with only occasional lapses; easy to understand throughout; L1 accent has minimal effect on intelligibility.
7: Shows all the positive features of band 6 and some, but not all, of the positive features of band 8.
6: Range of features with mixed control; some effective use of features, not sustained; generally understood, though mispronunciation of individual words or sounds reduces clarity at times.
5: Shows all the positive features of band 4 and some, but not all, of the positive features of band 6.
4: Limited range of features; attempts to control features but lapses are frequent; mispronunciations are frequent and cause some difficulty for the listener.
3: Shows some features of band 2 and some, but not all, of the positive features of band 4.
2: Speech is often unintelligible. 1: No rateable language.
`.trim();

export const CEFR_RUBRIC = `
CEFR MULTILEVEL SPEAKING SCALE (0 to 75). Score each criterion on the 0 to 75 scale using these anchors:
- 0 to 20: Pre-A2 / A1. Isolated words and memorised phrases.
- 21 to 37: A2. Short, simple sentences about familiar matters; frequent pauses; basic errors are systematic.
- 38 to 50: B1. Connected, simple text on familiar topics; can give reasons and explanations briefly; noticeable pauses when searching for language; reasonably accurate with familiar patterns.
- 51 to 64: B2. Clear, detailed speech on a wide range of subjects; can explain a viewpoint with advantages and disadvantages; fairly even tempo; good grammatical control, errors do not cause misunderstanding; corrects most of own mistakes.
- 65 to 75: C1. Fluent and spontaneous, almost effortless; well-structured speech on complex subjects with controlled use of organisational patterns and cohesive devices; broad lexical repertoire including idiomatic expressions; consistently high grammatical accuracy; errors rare and hard to spot.

Criteria (based on the CEFR qualitative aspects of spoken language use):
FLUENCY AND COHERENCE: tempo, hesitation, ability to keep going, linking ideas, organising longer turns, cohesive devices.
LEXICAL RESOURCE: range and precision of vocabulary, collocation, idiomatic language, ability to paraphrase.
GRAMMATICAL RANGE AND ACCURACY: range of structures, control, impact of errors on meaning.
PRONUNCIATION: intelligibility, sounds, word and sentence stress, intonation.

Task achievement matters: each part targets a level (1.1 A2, 1.2 B1, 2 B2, 3 C1). A candidate who cannot handle a part's task (for example cannot weigh both sides in Part 3) should not be scored above that part's level on fluency and coherence. Very short or empty answers pull scores down.
`.trim();
