import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  detectInputLanguage,
  validateParsedPayload,
} from './src/linguistics/parserValidator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = `You are a Korean and English comparative generative syntax linguist specializing in X-bar phrase structure trees.

Given a user's Korean OR English sentence:
- If the input is Korean: parse it directly into an authentic head-final Korean SOV phrase structure tree and provide its natural English translation.
- If the input is English: translate it into natural polite Korean (해요체) and build the authentic head-final Korean SOV phrase structure tree, WHILE tagging every non-case leaf with the EXACT English words/phrases from the user's input sentence and their exact left-to-right "enOrder" index (1, 2, 3, ...) so the English SVO view preserves the user's EXACT English word order verbatim without scrambling!

Return ONLY a valid JSON object matching this exact structure:
{
  "inputLanguage": "en" | "ko",
  "title": "Short 2-5 word grammatical title (e.g. 'Relative Clause with Locative')",
  "englishTranslation": "If input was English, repeat the EXACT user English sentence; if Korean, give natural English translation",
  "keyInsight": "One clear sentence explaining the most interesting syntactic contrast between Korean SOV and English SVO in this sentence",
  "tree": {
    "category": "S",
    "role": "Sentence",
    "customNote": "Brief explanation of how this clause is organized.",
    "children": [ ... ]
  }
}

SYNTAX NODE RULES:
1. Allowed phrase categories (nodes with children):
   "S", "CP", "TP", "TopP", "SubP", "QuotP", "NP", "KP", "PP", "DelimP", "NomP", "NumP", "CoordP", "VP", "AdjP", "AuxP", "NegP", "VoiceP", "AdvP", "RelP"
2. Allowed terminal categories (leaf nodes WITHOUT children):
   "N", "Pron", "Det", "Num", "V", "Adj", "Cop", "K", "P", "Delim", "Adv", "Neg", "Aux", "T", "C", "Conj"
3. Leaf nodes MUST include:
   - "category": one of the terminal categories above
   - "role": short functional role (e.g., "Head Noun", "Nominative", "Action Locative", "Past Polite Verb")
   - "korean": exact Hangul surface morpheme/word (e.g., "민수", "가", "책", "을", "읽었어요")
   - "romanization": Revised Romanization of Korean (e.g., "Minsu", "ga", "chaek", "eul", "ilgeoyo")
   - "gloss": concise Leipzig gloss (e.g., "Minsu", "NOM", "book", "ACC", "read.PST.POL")
   - "english": plain English meaning — CRITICAL: when the user entered an English sentence, use the EXACT matching English word/phrase from their input sentence (e.g., "I", "drank", "an iced latte", "at", "the cafe", "yesterday") so concatenating leaves in "enOrder" reproduces their exact English sentence!
   - "enOrder": OPTIONAL integer (1, 2, 3...) — REQUIRED whenever inputLanguage is "en" on every overt English leaf (omit on structural NOM/ACC K particles that have no overt English word). Must match the EXACT left-to-right word order of the user's English input!
   - "attachLeft": boolean — true ONLY when this leaf glues directly to the preceding Korean word with NO space (particles K/P/Delim like 이/가/은/는/을/를/에/에서/에게/로/으로/의/도/만/와/과/보다/까지/밖에, bound copula Cop like 이에요/예요, clause-final conjunctive endings Conj like 지만/아서/어서/면/고 when split from stem, or quotative C like 다고/라고). False for standalone words separated by spaces.
   - "particleKey": OPTIONAL — ONLY include for regular particles when the preceding leaf is a standalone noun/pronoun/shell: "TOP" (은/는), "NOM" (이/가), "ACC" (을/를), "COM" (과/와), "INST" (으로/로), "OR" (이나/나), "WITH_COLLOQ" (이랑/랑), "COP_POLITE" (이에요/예요), "COP_PLAIN" (이다/다), "LOC_AT" (에), "LOC_IN" (에서), "DAT" (에게), "DAT_FROM" (에게서), "DAT_COLLOQ" (한테), "DAT_HON" (께), "NOM_HON" (께서), "GEN" (의), "ALSO" (도), "ONLY" (만), "EVEN_UPTO" (까지), "EVEN_NOT" (조차), "EVEN_LAST" (마저), "ONLY_NPI" (밖에), "AT_LEAST" (이라도/라도), "FROM" (부터), "UNTIL" (까지), "COMP" (보다), "LIKE" (처럼), "AS_MUCH" (만큼).
4. CRITICAL: Concatenating all leaf nodes left-to-right in Korean mode (joining with "" when attachLeft is true, and " " when attachLeft is false) MUST reconstruct the exact, natural Korean SOV sentence cleanly with proper Korean spacing!
5. Phrase nodes MUST follow authentic head-final Korean syntax:
   - Root is "S".
   - Subjects/objects with particles: KP -> [NP, K] (or TopP -> [NP, K]).
   - Locations/recipients/instruments/comparisons: PP -> [NP, P].
   - Focus/delimiters: DelimP -> [NP or PP, Delim].
   - Predicates: VP -> [optional AdvP / PP / KP_obj / NegP / QuotP ..., rightmost V or AuxP or VoiceP].
   - Left-branching noun modifiers: NP -> [optional RelP / Det / AdjP / NumP / KP(의) ..., rightmost N].
   - Multi-clause sentences: S -> [SubP, S] where SubP contains the dependent clause + Conj ending.
6. Give key phrase nodes (S, TopP, VP, KP, PP, DelimP, RelP, SubP, AuxP, NegP, QuotP, NomP) a concise, insightful 1-2 sentence "customNote" explaining WHY that specific phrase works the way it does in this exact sentence.
7. Keep tree depth clean and readable (typically 4 to 8 levels, avoiding redundant single-child wrapper chains unless grammatically meaningful like KP -> NP -> N).`;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/parse-korean', async (req, res) => {
    const rawSentence =
      typeof req.body?.sentence === 'string' ? req.body.sentence.trim() : '';

    if (!rawSentence) {
      res.status(400).json({ error: 'Please enter an English or Korean sentence to break down.' });
      return;
    }

    if (rawSentence.length > 280) {
      res
        .status(400)
        .json({ error: 'Please keep the sentence under 280 characters so the tree stays clear.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Sentence parsing requires a Gemini API key configured in Settings > Secrets.',
      });
      return;
    }

    const detectedLang = detectInputLanguage(rawSentence);
    const userPrompt =
      detectedLang === 'en'
        ? `The user entered an ENGLISH sentence:\n"${rawSentence}"\n\nTranslate it into natural polite Korean and build its head-final Korean SOV phrase structure tree. Set "inputLanguage": "en", set "englishTranslation" to the EXACT user sentence above, and tag every overt English leaf with the EXACT words from the user's English sentence and ascending "enOrder" integers (1, 2, 3...) matching the user's exact English word order.`
        : `The user entered a KOREAN sentence:\n"${rawSentence}"\n\nSet "inputLanguage": "ko" and break it down into an authentic head-final Korean phrase structure tree with natural English equivalents on every leaf.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The linguistics parser returned an empty response. Please try again.',
        });
        return;
      }

      // Strip accidental markdown fences if present
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      const parsedJson = JSON.parse(cleaned);
      const validated = validateParsedPayload(parsedJson, {
        originalInput: rawSentence,
      });
      res.json(validated);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[parse-korean] error:', message);

      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Please check your Gemini API key in Settings > Secrets and try again.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Rate limit reached momentarily. Please wait a moment and try again.',
        });
        return;
      }

      res.status(500).json({
        error:
          'Could not parse that sentence into a phrase structure tree. Try a complete Korean clause and retry.',
      });
    }
  });

  const TRANSFORM_DESCRIPTIONS: Record<string, string> = {
    casual:
      'Convert speech level to natural intimate/casual 반말 (해체, e.g., -아/어, 나/내 instead of 저/제). Keep tense and meaning identical.',
    polite:
      'Convert speech level to standard everyday polite 해요체 (-아/어요). Keep tense and meaning identical.',
    formal:
      'Convert speech level to formal deferential 합쇼체 (-습니다/ㅂ니다, 저는/제가). Keep tense and meaning identical.',
    honorific:
      'Elevate the subject with subject honorifics: use 께서 (or honorific noun/title like 선생님/부모님 if appropriate) AND insert the verbal honorific suffix -(으)시- (e.g., 읽으세요 / 마셨어요 → 드셨어요 / 하세요). Keep the core event identical.',
    past:
      'Shift the main predicate tense to PAST (-았/었-). Adjust any conflicting time adverb only if needed.',
    present:
      'Shift the main predicate tense to PRESENT / habitual (-아/어요 / -고 있어요).',
    future:
      'Shift the main predicate tense to FUTURE / intention (-(으)ㄹ 거예요 or -겠어요).',
    negative:
      'Flip polarity: if currently affirmative, negate the predicate naturally using Korean short negation (NegP 안 / 못) or long negation (-지 않아요); if already negative, make it affirmative.',
    question:
      'Transform the sentence into a natural polite Korean question (ending in -어요? / -나요? / -습니까?) while keeping the syntactic structure clear.',
  };

  function stripJsonFences(raw: string): string {
    return raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }

  app.post('/api/transform-tree', async (req, res) => {
    const koreanSentence =
      typeof req.body?.koreanSentence === 'string' ? req.body.koreanSentence.trim() : '';
    const englishTranslation =
      typeof req.body?.englishTranslation === 'string'
        ? req.body.englishTranslation.trim()
        : '';
    const transformType =
      typeof req.body?.transformType === 'string' ? req.body.transformType.trim() : '';

    if (!koreanSentence || !TRANSFORM_DESCRIPTIONS[transformType]) {
      res.status(400).json({ error: 'Please choose a valid Korean sentence transformation.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Tree transformations require a Gemini API key configured in Settings > Secrets.',
      });
      return;
    }

    const prompt = `Original Korean sentence: "${koreanSentence}"${
      englishTranslation ? `\nOriginal English meaning: "${englishTranslation}"` : ''
    }

Requested syntactic transformation (${transformType}):
${TRANSFORM_DESCRIPTIONS[transformType]}

Return ONLY a valid JSON object with this exact shape:
{
  "transformedSummary": "1 concise sentence explaining WHICH specific tree nodes/morphemes changed (e.g. subject particle, honorific -(으)시-, tense -았/었-, negation NegP, or CP speech-level ending) while left modifiers stayed intact.",
  "inputLanguage": "ko",
  "title": "Short 2-5 word title for the transformed tree",
  "englishTranslation": "Natural English translation of the transformed Korean sentence",
  "keyInsight": "One clear sentence explaining this grammar transformation.",
  "tree": { ...complete head-final Korean syntax tree following all SYNTAX NODE RULES... }
}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from transformer. Please retry.' });
        return;
      }

      const json = JSON.parse(stripJsonFences(rawText));
      const validated = validateParsedPayload(json, { originalInput: koreanSentence });
      res.json({
        transformedSummary:
          typeof json.transformedSummary === 'string' && json.transformedSummary.trim()
            ? json.transformedSummary.trim()
            : validated.keyInsight || 'Sentence transformed along the Korean predicate spine.',
        parsed: validated,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[transform-tree] error:', message);
      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Please check your Gemini API key in Settings > Secrets and try again.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Rate limit reached momentarily. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({
        error: 'Could not transform this tree right now. Please try again.',
      });
    }
  });

  app.post('/api/coach-korean', async (req, res) => {
    const learnerKorean =
      typeof req.body?.learnerKorean === 'string' ? req.body.learnerKorean.trim() : '';
    const targetEnglish =
      typeof req.body?.targetEnglish === 'string' ? req.body.targetEnglish.trim() : '';

    if (!learnerKorean) {
      res.status(400).json({ error: 'Please write a Korean sentence for feedback.' });
      return;
    }
    if (learnerKorean.length > 280) {
      res.status(400).json({ error: 'Please keep your sentence under 280 characters.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI Syntax Coach requires a Gemini API key configured in Settings > Secrets.',
      });
      return;
    }

    const prompt = `A Korean learner wrote this Korean sentence:
"${learnerKorean}"${
      targetEnglish
        ? `\nIntended English meaning they were trying to express:\n"${targetEnglish}"`
        : ''
    }

Evaluate their Korean like an encouraging Korean linguistics master:
- Check particle choice & batchim harmony (이/가, 을/를, 은/는, 에 vs 에서, 으로/로, 에게, 만/도/밖에).
- Check head-final SOV word order & modifier placement (RelP/AdjP before N, predicate at right edge).
- Check speech level, tense, and naturalness.
- Build a complete, authentic head-final Korean Phrase Structure Tree for the BEST corrected/natural Korean version!

Return ONLY a valid JSON object matching this exact schema:
{
  "verdict": "natural" | "minor_tweak" | "restructure",
  "verdictLabel": "Natural & Grammatical" | "Understandable — Small Tweak" | "Needs Syntactic Restructure",
  "correctedKorean": "Natural polite Korean sentence",
  "englishMeaning": "Natural English translation of the corrected sentence",
  "praise": "One encouraging, specific observation about what the learner already structured well.",
  "issues": [
    {
      "nodeLabel": "Full phrase name with short code, e.g. Postpositional Phrase (PP) or Case Phrase (KP) or Verb Phrase (VP)",
      "learnerPart": "Exact snippet from learner sentence (or 'Word Order')",
      "betterPart": "Corrected Korean snippet",
      "why": "Clear 1-2 sentence explanation tied to Korean phrase structure or batchim phonology."
    }
  ],
  "inputLanguage": "ko",
  "title": "Short 2-5 word grammatical title",
  "englishTranslation": "Natural English translation",
  "keyInsight": "One key structural takeaway for this sentence",
  "tree": { ...complete head-final Korean syntax tree for correctedKorean following all SYNTAX NODE RULES... }
}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Coach returned an empty response. Please try again.' });
        return;
      }

      const json = JSON.parse(stripJsonFences(rawText));
      const correctedKorean =
        typeof json.correctedKorean === 'string' && json.correctedKorean.trim()
          ? json.correctedKorean.trim()
          : learnerKorean;

      const validated = validateParsedPayload(json, { originalInput: correctedKorean });

      const rawVerdict = json.verdict;
      const verdict: 'natural' | 'minor_tweak' | 'restructure' =
        rawVerdict === 'natural' || rawVerdict === 'minor_tweak' || rawVerdict === 'restructure'
          ? rawVerdict
          : 'minor_tweak';

      const issues = Array.isArray(json.issues)
        ? json.issues
            .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .slice(0, 5)
            .map((item: Record<string, unknown>) => ({
              nodeLabel:
                typeof item.nodeLabel === 'string' ? item.nodeLabel.trim() : 'Phrase Structure',
              learnerPart:
                typeof item.learnerPart === 'string' ? item.learnerPart.trim() : '',
              betterPart:
                typeof item.betterPart === 'string' ? item.betterPart.trim() : '',
              why: typeof item.why === 'string' ? item.why.trim() : '',
            }))
        : [];

      res.json({
        verdict,
        verdictLabel:
          typeof json.verdictLabel === 'string' && json.verdictLabel.trim()
            ? json.verdictLabel.trim()
            : verdict === 'natural'
              ? 'Natural & Grammatical'
              : verdict === 'minor_tweak'
                ? 'Understandable — Small Tweak'
                : 'Needs Syntactic Restructure',
        correctedKorean,
        englishMeaning:
          typeof json.englishMeaning === 'string' && json.englishMeaning.trim()
            ? json.englishMeaning.trim()
            : validated.englishTranslation,
        praise:
          typeof json.praise === 'string' && json.praise.trim()
            ? json.praise.trim()
            : 'Nice effort putting your Korean clause together!',
        issues,
        parsed: validated,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[coach-korean] error:', message);
      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Please check your Gemini API key in Settings > Secrets and try again.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Rate limit reached momentarily. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({
        error: 'Could not review that sentence right now. Please try again.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sil server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
