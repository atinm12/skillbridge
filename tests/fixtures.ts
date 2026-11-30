import { AnalysisInput, type ModelOutput } from "@/lib/schema";

export const student = {
  coursework:
    "15-112 Fundamentals of Programming (Python, OOP, built a Tkinter game as term project)\n67-262 Database Design (SQL, Postgres, ER modeling)\n36-200 Reasoning with Data (statistics, R)",
  skills: "Python, C, R, SQL, Git, written communication",
  experience:
    "Course project: designed a Postgres schema and wrote SQL queries for a campus club event app with 4 teammates; we used GitHub pull requests for code review.\nTartan Hacks 2025: built a Flask web app that pulls bus arrival times from the Port Authority API.",
};

export const job = {
  jobTitle: "Software Engineering Intern, Backend",
  company: "Duolingo",
  jobDescription:
    "Build backend services and REST APIs in Python. Write unit and integration tests. Work with PostgreSQL and write efficient SQL. Deploy and monitor services on AWS. Preferred: Docker, Flask or Django, pytest.",
};

export const input = AnalysisInput.parse({ ...student, ...job });

type Status = "strong" | "developing" | "missing";

export function req(skill: string, status: Status, evidence: string[] = [], importance: "required" | "preferred" = "required") {
  return { skill, category: "technical" as const, importance, status, explanation: `About ${skill}.`, evidence };
}

export function project(title: string, skillsAddressed = ["AWS"]) {
  return {
    title,
    kind: "project" as const,
    description: "Build something concrete with the job's stack.",
    deliverable: "A public GitHub repo with a deployed demo",
    skillsAddressed,
    steps: ["Plan it", "Build it", "Test it", "Ship it"],
    estimatedTime: "2 weekends",
    difficulty: "intermediate" as const,
  };
}

/** A well-formed model response; override parts per test. */
export function modelOutput(overrides: Partial<ModelOutput> = {}): ModelOutput {
  return {
    summary: "You have a solid Python and SQL base; cloud and testing are the gaps.",
    profileNote: null,
    requirements: [
      req("Python", "strong", ["15-112 Fundamentals of Programming (Python"]),
      req("SQL", "strong", ["wrote SQL queries"]),
      req("REST APIs", "developing", ["pulls bus arrival times from the Port Authority API"]),
      req("AWS", "missing"),
    ],
    projects: [project("Deploy a Flask API to AWS"), project("Add pytest to the bus app", ["Automated testing"]), project("Containerize it", ["Docker"])],
    ...overrides,
  };
}
