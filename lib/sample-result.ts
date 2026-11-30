import type { AnalysisResult } from "./schema";

/**
 * Placeholder analysis used until the OpenAI call is wired up (Phase 2).
 * Lets the full submit → save → results flow work end to end.
 */
export function sampleResult(jobTitle: string): AnalysisResult {
  return {
    jobTitle,
    matchScore: 68,
    summary:
      "You have a solid foundation in programming fundamentals and data work from your coursework, and your projects show you can ship end-to-end. The biggest gaps are production cloud experience and automated testing, both of which this role lists as core requirements.",
    strongMatches: [
      {
        skill: "Python",
        evidence: "Used across 15-112 and 10-601; built a data pipeline in your course project.",
      },
      {
        skill: "Data structures & algorithms",
        evidence: "Completed 15-122 Principles of Imperative Computation and 15-210.",
      },
      {
        skill: "SQL",
        evidence: "Designed a Postgres schema for your student-club event app.",
      },
      {
        skill: "Team collaboration",
        evidence: "Worked in a 4-person team using GitHub pull requests during your internship.",
      },
    ],
    partialMatches: [
      {
        skill: "REST APIs",
        evidence: "Consumed third-party APIs in a hackathon project.",
        gap: "No experience designing or documenting your own API.",
      },
      {
        skill: "React",
        evidence: "Built a small personal portfolio site.",
        gap: "Haven't managed state or data fetching in a larger app.",
      },
    ],
    missingSkills: [
      {
        skill: "AWS or another cloud platform",
        importance: "high",
        why: "The posting asks for experience deploying and monitoring services in the cloud.",
      },
      {
        skill: "Automated testing",
        importance: "high",
        why: "Unit and integration testing are listed as daily responsibilities.",
      },
      {
        skill: "Docker",
        importance: "medium",
        why: "Mentioned as part of the team's development workflow.",
      },
      {
        skill: "CI/CD",
        importance: "low",
        why: "Listed under nice-to-have qualifications.",
      },
    ],
    projects: [
      {
        title: "Deploy a containerized REST API to AWS",
        description:
          "Build a small API for a problem you care about, package it with Docker, and deploy it so anyone can call it.",
        skillsAddressed: ["AWS", "Docker", "REST APIs"],
        steps: [
          "Design 4–5 endpoints and write an OpenAPI spec.",
          "Implement it in Python with FastAPI and Postgres.",
          "Write a Dockerfile and run it locally with docker compose.",
          "Deploy to AWS (App Runner or ECS) and add basic logging.",
        ],
        estimatedTime: "2–3 weekends",
        difficulty: "intermediate",
      },
      {
        title: "Add a full test suite and CI to an existing project",
        description:
          "Take one of your current projects and make it production-quality with tests that run on every push.",
        skillsAddressed: ["Automated testing", "CI/CD"],
        steps: [
          "Add unit tests for core logic with pytest or Jest.",
          "Add one integration test that hits a real database.",
          "Set up GitHub Actions to run tests on each pull request.",
          "Add a coverage badge to the README.",
        ],
        estimatedTime: "1 weekend",
        difficulty: "beginner",
      },
      {
        title: "Build a React dashboard on top of your API",
        description:
          "Create a front end that fetches, filters, and visualizes data from the API you deployed.",
        skillsAddressed: ["React", "REST APIs"],
        steps: [
          "Scaffold a Next.js app with TypeScript.",
          "Fetch data from your API with loading and error states.",
          "Add filtering and one chart.",
          "Deploy it and link it from your resume.",
        ],
        estimatedTime: "2 weekends",
        difficulty: "intermediate",
      },
    ],
  };
}
