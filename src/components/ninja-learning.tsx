import { useEffect, useState } from "react";

type Lesson = {
  id: string;
  subject: string;
  title: string;
  unit: string;
  due: string;
  minutes: string;
  door?: boolean;
  intro: string;
  tasks: string[];
};

const LESSONS: Lesson[] = [
  {
    id: "math",
    subject: "Math",
    title: "Linear Equations",
    unit: "Algebra I · Practice set 4",
    due: "Today",
    minutes: "25 min",
    door: true,
    intro: "Solve one-step and two-step equations. Show your work for each problem.",
    tasks: ["Warm-up: 6 equations", "Practice: pages 84–85", "Exit ticket"],
  },
  {
    id: "english",
    subject: "English",
    title: "Chapter 7 Response",
    unit: "The Outsiders · Reading",
    due: "Tomorrow",
    minutes: "20 min",
    intro: "Read chapter 7 and answer in complete sentences. Stay on this page. Nothing here opens another site.",
    tasks: [
      "What does Ponyboy notice about Johnny in the hospital?",
      "Why is the newspaper story important to the boys?",
      "Write two sentences about a choice a character makes.",
    ],
  },
  {
    id: "science",
    subject: "Science",
    title: "Cell Structure",
    unit: "Life Science · Lab notes",
    due: "Wed",
    minutes: "30 min",
    intro: "Label the plant cell and write what each part does. Use the list below. Do not leave this assignment.",
    tasks: ["Nucleus", "Cell membrane", "Chloroplast", "Mitochondria", "Vacuole"],
  },
  {
    id: "history",
    subject: "History",
    title: "Causes of the Revolution",
    unit: "U.S. History · Unit 2",
    due: "Thu",
    minutes: "15 min",
    intro: "Match each event to why colonists were angry. Answers stay in this class page.",
    tasks: ["Stamp Act", "Boston Tea Party", "Quartering Act", "First Continental Congress"],
  },
  {
    id: "spanish",
    subject: "Spanish",
    title: "Unit 4 Vocabulary",
    unit: "Spanish I · La casa",
    due: "Fri",
    minutes: "10 min",
    intro: "Practice the house vocabulary. Say each word, then write the English meaning.",
    tasks: ["la cocina", "el dormitorio", "el baño", "la sala", "el jardín"],
  },
  {
    id: "art",
    subject: "Art",
    title: "One-Point Perspective",
    unit: "Studio · Drawing",
    due: "Next Mon",
    minutes: "35 min",
    intro: "Sketch a hallway with one vanishing point. Keep the drawing in your sketchbook and mark this done when you finish.",
    tasks: ["Horizon line", "Vanishing point", "At least four receding lines"],
  },
];

const GRADES = [
  { subject: "Math", teacher: "Ms. Chen", score: "94%", grade: "A" },
  { subject: "English", teacher: "Mr. Hale", score: "88%", grade: "B+" },
  { subject: "Science", teacher: "Dr. Okonkwo", score: "91%", grade: "A-" },
  { subject: "History", teacher: "Ms. Alvarez", score: "84%", grade: "B" },
  { subject: "Spanish", teacher: "Sr. Patel", score: "96%", grade: "A" },
  { subject: "Art", teacher: "Ms. Brooks", score: "98%", grade: "A" },
];

const RECENT = [
  { name: "Math quiz 3", subject: "Math", score: "18/20", grade: "A" },
  { name: "Essay draft", subject: "English", score: "42/50", grade: "B+" },
  { name: "Microscope lab", subject: "Science", score: "27/30", grade: "A-" },
  { name: "Map check", subject: "History", score: "16/20", grade: "B" },
  { name: "Listening quiz", subject: "Spanish", score: "10/10", grade: "A" },
];

export function NinjaLearning({ onEnter }: { onEnter: () => void }) {
  const [tab, setTab] = useState<"lessons" | "grades">("lessons");
  const [openId, setOpenId] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const lesson = LESSONS.find((item) => item.id === openId) ?? null;

  useEffect(() => {
    const previous = document.title;
    document.title = "NinjaLearning";
    return () => {
      document.title = previous;
    };
  }, []);

  function openLesson(item: Lesson) {
    if (item.door) {
      onEnter();
      return;
    }
    setOpenId(item.id);
  }

  return (
    <div className="learn">
      <header className="learn-top">
        <div className="learn-brand">
          <span className="learn-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32">
              <path d="M6 8.5 16 5l10 3.5V24L16 27.5 6 24Z" />
              <path d="M16 5v22.5" />
            </svg>
          </span>
          <div>
            <strong>NinjaLearning</strong>
            <span>Class portal</span>
          </div>
        </div>
        <div className="learn-user">
          <b>Jordan Hale</b>
          <span>Grade 8 · Period 3</span>
        </div>
      </header>
      <nav className="learn-tabs" aria-label="Class">
        <button type="button" className={tab === "lessons" ? "on" : ""} onClick={() => { setTab("lessons"); setOpenId(null); }}>
          Lessons
        </button>
        <button type="button" className={tab === "grades" ? "on" : ""} onClick={() => { setTab("grades"); setOpenId(null); }}>
          Grades
        </button>
      </nav>
      <main className="learn-main">
        {tab === "grades" ? (
          <>
            <section className="learn-summary">
              <div>
                <p>Current average</p>
                <strong>91.8%</strong>
              </div>
              <div>
                <p>Classes</p>
                <strong>6</strong>
              </div>
              <div>
                <p>Missing work</p>
                <strong>0</strong>
              </div>
            </section>
            <section className="learn-card">
              <h1>Grades</h1>
              <table className="learn-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Score</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {GRADES.map((row) => (
                    <tr key={row.subject}>
                      <td>{row.subject}</td>
                      <td>{row.teacher}</td>
                      <td>{row.score}</td>
                      <td><b>{row.grade}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="learn-card">
              <h2>Recent scores</h2>
              <table className="learn-table">
                <thead>
                  <tr>
                    <th>Assignment</th>
                    <th>Subject</th>
                    <th>Score</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {RECENT.map((row) => (
                    <tr key={row.name}>
                      <td>{row.name}</td>
                      <td>{row.subject}</td>
                      <td>{row.score}</td>
                      <td><b>{row.grade}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        ) : lesson ? (
          <article className="learn-card learn-detail">
            <button type="button" className="learn-back" onClick={() => setOpenId(null)}>
              Back to lessons
            </button>
            <p className={`learn-subject s-${lesson.id}`}>{lesson.subject}</p>
            <h1>{lesson.title}</h1>
            <p className="learn-meta">{lesson.unit} · Due {lesson.due} · {lesson.minutes}</p>
            <p>{lesson.intro}</p>
            <ol>
              {lesson.tasks.map((task) => (
                <li key={task}>{task}</li>
              ))}
            </ol>
            <button
              type="button"
              className={done[lesson.id] ? "learn-done on" : "learn-done"}
              onClick={() => setDone((current) => ({ ...current, [lesson.id]: !current[lesson.id] }))}
            >
              {done[lesson.id] ? "Marked done" : "Mark as done"}
            </button>
          </article>
        ) : (
          <>
            <div className="learn-head">
              <h1>Lessons</h1>
              <p>Assigned work for this week. Open a lesson to stay in class.</p>
            </div>
            <ul className="learn-list">
              {LESSONS.map((item) => (
                <li key={item.id}>
                  <button type="button" className="learn-lesson" onClick={() => openLesson(item)}>
                    <span className={`learn-subject s-${item.id}`}>{item.subject}</span>
                    <span className="learn-copy">
                      <strong>{item.title}</strong>
                      <span>{item.unit}</span>
                    </span>
                    <span className="learn-due">
                      <b>{item.due}</b>
                      <span>{item.minutes}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
