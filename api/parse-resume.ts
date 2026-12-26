import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const MAX_RAW_TEXT_CHARS = 20000;

const StringField = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ?? '').trim());

const StringArray = z
  .array(z.string())
  .optional()
  .nullable()
  .transform((arr) =>
    (arr ?? []).map((s) => s.trim()).filter((s) => s.length > 0)
  );

const ParsedResumeSchema = z.object({
  title: StringField,
  profile: z
    .object({
      name: StringField,
      degree: StringField,
      rollNumber: StringField,
      gender: StringField,
      dateOfBirth: StringField,
      category: StringField,
      email: StringField,
      phone: StringField,
      address: StringField,
      github: StringField,
      linkedin: StringField,
      extraFields: z
        .array(
          z.object({
            label: StringField,
            value: StringField,
          })
        )
        .optional()
        .nullable()
        .transform((arr) =>
          (arr ?? []).filter((f) => f.label.length > 0 && f.value.length > 0)
        ),
    })
    .default({
      name: '',
      degree: '',
      rollNumber: '',
      gender: '',
      dateOfBirth: '',
      category: '',
      email: '',
      phone: '',
      address: '',
      github: '',
      linkedin: '',
      extraFields: [],
    }),
  education: z
    .object({
      semesters: z
        .array(
          z.object({
            sem: z.coerce.number().int().min(1).max(8),
            sgpa: StringField,
            cgpa: StringField,
          })
        )
        .optional()
        .nullable()
        .transform((arr) => arr ?? []),
      schoolRecords: z
        .array(
          z.object({
            year: StringField,
            examination: StringField,
            institutionBoard: StringField,
            score: StringField,
          })
        )
        .optional()
        .nullable()
        .transform((arr) =>
          (arr ?? []).filter(
            (r) =>
              r.examination.length > 0 ||
              r.institutionBoard.length > 0 ||
              r.score.length > 0
          )
        ),
    })
    .default({ semesters: [], schoolRecords: [] }),
  achievements: StringArray,
  experience: z
    .array(
      z.object({
        title: StringField,
        subtitle: StringField,
        date: StringField,
        bullets: StringArray,
      })
    )
    .optional()
    .nullable()
    .transform((arr) =>
      (arr ?? []).filter((e) => e.title.length > 0 || e.bullets.length > 0)
    ),
  projects: z
    .array(
      z.object({
        title: StringField,
        date: StringField,
        githubUrl: StringField,
        websiteUrl: StringField,
        techStack: StringField,
        bullets: StringArray,
      })
    )
    .optional()
    .nullable()
    .transform((arr) =>
      (arr ?? []).filter((p) => p.title.length > 0 || p.bullets.length > 0)
    ),
  skills: z
    .array(
      z.object({
        label: StringField,
        value: StringField,
      })
    )
    .optional()
    .nullable()
    .transform((arr) => (arr ?? []).filter((s) => s.value.length > 0)),
  positionsOfResponsibility: z
    .array(
      z.object({
        title: StringField,
        subtitle: StringField,
        date: StringField,
        bullets: StringArray,
      })
    )
    .optional()
    .nullable()
    .transform((arr) =>
      (arr ?? []).filter((p) => p.title.length > 0 || p.bullets.length > 0)
    ),
  extracurriculars: StringArray,
  additionalSections: z
    .array(
      z.object({
        title: StringField,
        bullets: StringArray,
      })
    )
    .optional()
    .nullable()
    .transform((arr) =>
      (arr ?? []).filter((s) => s.title.length > 0 && s.bullets.length > 0)
    ),
});

const RequestBodySchema = z.object({
  rawText: z
    .string()
    .min(1, 'Resume text is empty.')
    .max(
      MAX_RAW_TEXT_CHARS,
      `Resume text exceeds the ${MAX_RAW_TEXT_CHARS.toLocaleString()} character limit.`
    ),
});

const SYSTEM_INSTRUCTION = `You are a strict, extract-only resume parser for the NIT Durgapur Resume Builder.
Rules:
1. Extract ONLY facts explicitly present in the provided resume text.
2. NEVER invent, guess, embellish, rewrite, or fabricate metrics, dates, grades, links, skills, institutions, titles, or bullet points.
3. Return empty string "" for any missing text field and empty array [] for any missing list field.
4. Keep bullet text faithful to the source resume without markdown syntax (no **, no leading bullet symbols like • or ❖).
5. For education.schoolRecords, include Class XII / Higher Secondary, Class X / Secondary, or other academic rows explicitly mentioned. Put university/college graduation semester SGPA/CGPA values in education.semesters (sem 1..8) only when explicitly stated; otherwise leave semesters as [].
6. Output ONLY valid JSON matching the exact schema:
{
  "title": "",
  "profile": {
    "name": "",
    "degree": "",
    "rollNumber": "",
    "gender": "",
    "dateOfBirth": "",
    "category": "",
    "email": "",
    "phone": "",
    "address": "",
    "github": "",
    "linkedin": "",
    "extraFields": [{ "label": "", "value": "" }]
  },
  "education": {
    "semesters": [{ "sem": 1, "sgpa": "", "cgpa": "" }],
    "schoolRecords": [{ "year": "", "examination": "", "institutionBoard": "", "score": "" }]
  },
  "achievements": [],
  "experience": [{ "title": "", "subtitle": "", "date": "", "bullets": [] }],
  "projects": [{ "title": "", "date": "", "githubUrl": "", "websiteUrl": "", "techStack": "", "bullets": [] }],
  "skills": [{ "label": "", "value": "" }],
  "positionsOfResponsibility": [{ "title": "", "subtitle": "", "date": "", "bullets": [] }],
  "extracurriculars": [],
  "additionalSections": [{ "title": "", "bullets": [] }]
}`;

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  }

  const bodyCheck = RequestBodySchema.safeParse(parsedBody);
  if (!bodyCheck.success) {
    res.status(400).json({
      error:
        bodyCheck.error.issues[0]?.message || 'Invalid resume text payload.',
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      error:
        'Resume parser is not configured yet (missing server GEMINI_API_KEY). You can start from a blank template instead.',
    });
    return;
  }

  // Override via GEMINI_MODEL in Vercel env vars (e.g., gemini-2.5-flash)
  const model = (
    process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
  ).trim();

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: `Parse the following resume text strictly according to the extract-only rules:\n\n${bodyCheck.data.rawText}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0,
      },
    });

    const rawJson = (response.text || '').trim();
    if (!rawJson) {
      res.status(502).json({
        error:
          'Parser returned an empty response. Please try again or start from a blank template.',
      });
      return;
    }

    let decoded: unknown;
    try {
      decoded = JSON.parse(rawJson);
    } catch {
      res.status(502).json({
        error:
          'Parser returned invalid JSON. Please try again or start from a blank template.',
      });
      return;
    }

    const validated = ParsedResumeSchema.safeParse(decoded);
    if (!validated.success) {
      res.status(502).json({
        error:
          'Could not map resume sections cleanly. Please try again or start from a blank template.',
      });
      return;
    }

    res.status(200).json({ data: validated.data });
  } catch (err: unknown) {
    const errObj = err as { status?: number; code?: number; message?: string };
    const status = errObj?.status ?? errObj?.code;
    const msg = String(errObj?.message || '');

    if (
      status === 429 ||
      msg.includes('429') ||
      /RESOURCE_EXHAUSTED|rate limit|quota/i.test(msg)
    ) {
      res.status(429).json({
        error:
          'Free parser is busy right now. Please try again in a minute or start from scratch.',
      });
      return;
    }

    res.status(500).json({
      error:
        'Unable to parse resume right now. Please try again or start from a blank template.',
    });
  }
}
