export type Subject = { id: string; name: string };
export type Stream = { slug: string; name: string; line: string; subjects: Subject[] };
export type Teacher = {
  id: string;
  name: string;
  degree: string;
  bio: string;
  /** File name in the "teachers" storage bucket, as is director_photo below. */
  photo: string | null;
  subjects: string[];
};
export type Settings = {
  about_heading: string;
  about_body: string;
  vision: string;
  mission: string;
  director_name: string;
  director_role: string;
  director_message: string;
  director_photo: string | null;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
};
export type Site = { settings: Settings; streams: Stream[]; teachers: Teacher[] };

export type PickSubject = Subject & { streams: string[] };

/** Every subject once, with the names of the streams it is in. */
export function pickSubjects(streams: Stream[]) {
  const subjects = new Map<string, PickSubject>();
  for (const s of streams) for (const x of s.subjects) {
    const item = subjects.get(x.id) ?? { ...x, streams: [] };
    item.streams.push(s.name);
    subjects.set(x.id, item);
  }
  return [...subjects.values()];
}

export const map = {
  link: "https://www.google.com/maps/search/montana+institute/data=!4m2!3m1!1s0x3ae2fb949cfbfb89:0xbf84a212a10c990",
  embed: "https://maps.google.com/maps?cid=862520834941569424&z=16&hl=en&output=embed",
};

export const method = [
  { title: "Learn the theory", text: "Each unit is taught from the start, in order, with notes to keep." },
  { title: "Work the questions", text: "Past papers are solved in class, one question type at a time." },
  { title: "Sit timed papers", text: "Practise under exam conditions before the real exam." },
  { title: "Fix the gaps", text: "Go over marked papers and revise what lost you marks." },
];

/** Shown only until Supabase is connected. The real content lives in the database (supabase/schema.sql). */
const stream = (slug: string, name: string, line: string, subjects: string[]): Stream => ({
  slug, name, line, subjects: subjects.map((s) => ({ id: s, name: s })),
});
const streams = [
  stream("physical-science", "Physical Science", "Work from first principles until the hard structured questions feel familiar.", ["Combined Mathematics", "Physics", "Chemistry"]),
  stream("biological-science", "Biological Science", "Build the diagrams, the vocabulary and the recall that a long Biology paper asks for.", ["Biology", "Physics", "Chemistry"]),
  stream("commerce", "Commerce", "Balance the accounts, read the market and explain both clearly in an essay.", ["Accounting", "Business Studies", "Economics"]),
  stream("technology", "Technology", "See how things are made, then learn the science and the systems underneath.", ["Engineering Technology", "Science for Technology", "ICT"]),
  stream("arts", "Arts", "Read widely, argue well and write answers an examiner wants to finish.", ["Languages", "Geography", "Political Science", "Logic"]),
];
const subjectNames = [...new Set(streams.flatMap((s) => s.subjects.map((x) => x.name)))];

export const sampleSite: Site = {
  settings: {
    about_heading: "About Montana LearnHub",
    about_body: "We teach one thing: the Advanced Level. Every classroom, timetable and lesson here is planned around the exam you are preparing for.",
    vision: "Every student walks into the exam hall knowing what to do.",
    mission: "Clear teaching, steady practice and honest feedback, from the first unit to the last paper.",
    director_name: "",
    director_role: "Director, Montana LearnHub",
    director_message: "The door is open to students and parents. Come in, talk through your subjects and your target, and leave with a plan.",
    director_photo: null,
    phone: "033 222 4325",
    whatsapp: "",
    email: "",
    address: "Gampaha (3XVR+HP)",
  },
  streams,
  // One to three placeholders per subject, so every layout can be seen.
  teachers: subjectNames.flatMap((name, i) =>
    Array.from({ length: i === 0 ? 3 : (i % 3) + 1 }, (_, k) => ({
      id: `${name}-${k}`,
      name: `Sample Teacher ${k + 1}`,
      degree: "Degree goes here",
      bio: "A short introduction goes here: teaching experience, class days and approach.",
      photo: null,
      subjects: [name],
    })),
  ),
};
