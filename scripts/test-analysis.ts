/**
 * Tests the analysis pipeline outside the browser.
 *
 *   npm run test:analysis
 *
 * 1. Always: checks the post-processing rules (grounded evidence, scoring, project count) with a mocked model response.
 * 2. If OPENAI_API_KEY is set in .env.local: runs a real analysis on a sample student and job posting.
 */
import assert from "node:assert/strict";
import { AnalysisError, analyzeFit, finalizeResult } from "../lib/analyze";
import { AnalysisInput, type ModelOutput } from "../lib/schema";

const student = {
  coursework: `15-112 Fundamentals of Programming and Computer Science (Python, recursion, OOP, built a Tkinter game as term project)
15-122 Principles of Imperative Computation (C, data structures, contracts)
67-262 Database Design and Development (SQL, Postgres, ER modeling, normalization)
36-200 Reasoning with Data (statistics, R)`,
  skills: "Python, C, SQL, Postgres, Git, R, Excel, Figma, written communication",
  experience: `Course project (67-262): designed a Postgres schema and wrote SQL queries for a campus club event app with 4 teammates; we used GitHub pull requests for code review.
Tartan Hacks 2025: built a Flask web app that pulls bus arrival times from the Port Authority API.
Peer tutor at the CMU Academic Development center: tutor 6 students a week in introductory Python.`,
};

const job = {
  jobTitle: "Software Engineering Intern, Backend",
  company: "Duolingo",
  jobDescription: `About the role
Duolingo is looking for backend software engineering interns to join our Learning Platform team in Pittsburgh for Summer 2027. You'll build and ship features used by millions of learners.

What you'll do
- Design, build, and maintain backend services and REST APIs in Python
- Write unit and integration tests and participate in code reviews
- Work with relational databases (PostgreSQL) and write efficient SQL
- Deploy and monitor services on AWS
- Collaborate with product managers, designers, and other engineers

Minimum qualifications
- Currently pursuing a BS or MS in Computer Science or a related field, graduating between Dec 2027 and Jun 2028
- Proficiency in at least one programming language such as Python, Java, or C++
- Solid understanding of data structures and algorithms
- Strong communication skills

Preferred qualifications
- Experience building web applications or APIs (Flask, Django, or similar)
- Familiarity with Docker and cloud platforms such as AWS
- Experience with automated testing frameworks such as pytest

Duolingo is an equal opportunity employer. We offer competitive pay, housing stipends, and free snacks.`,
};

const input = AnalysisInput.parse({ ...student, ...job });

function testPostProcessing() {
  const req = (skill: string, status: "strong" | "developing" | "missing", evidence: string[]) => ({
    skill,
    category: "technical" as const,
    importance: "required" as const,
    status,
    explanation: `About ${skill}.`,
    evidence,
  });
  const project = (title: string) => ({
    title,
    kind: "project" as const,
    description: "d",
    deliverable: "repo",
    skillsAddressed: ["AWS"],
    steps: ["a", "b", "c"],
    estimatedTime: "1 weekend",
    difficulty: "beginner" as const,
  });
  const mock: ModelOutput = {
    summary: "s",
    profileNote: null,
    requirements: [
      req("Python", "strong", ["15-112 Fundamentals of Programming", "tutor 6 students a week in introductory Python"]),
      req("SQL", "strong", ["wrote SQL queries   for a campus club event app"]), // extra whitespace should still match
      req("python", "strong", ["Python"]), // duplicate skill, dropped
      req("REST APIs", "developing", ["Flask web app that pulls bus arrival times"]),
      req("AWS", "strong", ["deployed services to AWS Lambda"]), // invented quote, must be downgraded
      req("Docker", "missing", ["Docker"]), // missing keeps no evidence
      req("Testing", "developing", ["wrote unit tests ... with pytest"]), // invented, pieces not in profile
    ],
    projects: [project("A"), project("B"), project("C"), project("D")],
  };

  const out = finalizeResult(mock, input, "mock");
  const by = Object.fromEntries(out.requirements.map((r) => [r.skill, r]));

  assert.equal(out.requirements.length, 6, "duplicate skill removed");
  assert.equal(by.Python.status, "strong");
  assert.equal(by.Python.evidence.length, 2);
  assert.equal(by.SQL.evidence.length, 1, "whitespace-insensitive match");
  assert.equal(by["REST APIs"].status, "developing");
  assert.equal(by.AWS.status, "missing", "invented evidence downgrades to missing");
  assert.deepEqual(by.AWS.evidence, []);
  assert.match(by.AWS.explanation, /couldn't find text in your profile/);
  assert.deepEqual(by.Docker.evidence, []);
  assert.equal(by.Testing.status, "missing");
  assert.equal(out.projects.length, 3, "trimmed to 3 projects");
  assert.equal(out.matchScore, 50, "3 of 6 requirements have evidence");

  assert.throws(
    () => finalizeResult({ ...mock, projects: [project("A")] }, input, "mock"),
    (e) => e instanceof AnalysisError && e.code === "invalid_response",
  );
  assert.throws(
    () => finalizeResult({ ...mock, requirements: [] }, input, "mock"),
    (e) => e instanceof AnalysisError && e.code === "no_requirements",
  );
  console.log("✓ post-processing rules pass");
}

/** A role far from the sample student's background, to check low scores and many "missing" skills. */
const weakJob = {
  jobTitle: "iOS Engineer Intern",
  company: "Snap",
  jobDescription: `Snap is hiring iOS engineering interns to work on the Snapchat camera experience.

Responsibilities
- Build new features for the Snapchat iOS app in Swift and Objective-C
- Implement smooth, performant UI with UIKit and SwiftUI
- Profile and optimize app performance and memory usage using Instruments
- Write unit and UI tests with XCTest

Minimum qualifications
- Pursuing a BS in Computer Science or a related field
- Experience building iOS apps in Swift
- Strong understanding of object-oriented design and data structures

Preferred qualifications
- Published an app on the App Store
- Experience with Core Animation, Metal, or AVFoundation
- Familiarity with reactive programming (Combine or RxSwift)`,
};

function printResult(label: string, result: Awaited<ReturnType<typeof analyzeFit>>, secs: string) {
  console.log(`\n✓ ${label}: ${result.matchScore}% in ${secs}s (${result.model})`);
  console.log(`  Summary: ${result.summary}`);
  if (result.profileNote) console.log(`  Profile note: ${result.profileNote}`);
  for (const r of result.requirements) {
    console.log(`   [${r.status.padEnd(10)}] ${r.skill} (${r.importance}): ${r.explanation}`);
    for (const q of r.evidence) console.log(`        > "${q}"`);
  }
  console.log("  Recommendations:");
  for (const p of result.projects) {
    console.log(`   - ${p.title} [${p.kind}, ${p.difficulty}, ${p.estimatedTime}]`);
    console.log(`     closes: ${p.skillsAddressed.join(", ")} | deliverable: ${p.deliverable}`);
  }
}

function checkRecommendations(result: Awaited<ReturnType<typeof analyzeFit>>) {
  const gapNames = new Set(result.requirements.filter((r) => r.status !== "strong").map((r) => r.skill.toLowerCase()));
  for (const p of result.projects) {
    assert.ok(!/^(learn|study|take a course)\b/i.test(p.title), `recommendation is too generic: "${p.title}"`);
    assert.ok(p.deliverable.length > 15, `recommendation needs a concrete deliverable: "${p.title}"`);
    assert.ok(p.steps.length >= 3, `recommendation needs concrete steps: "${p.title}"`);
    const targetsGap = p.skillsAddressed.some((s) => gapNames.has(s.toLowerCase()));
    if (gapNames.size > 0) assert.ok(targetsGap, `"${p.title}" doesn't target a missing or developing skill`);
  }
}

async function run(label: string, data: AnalysisInput) {
  const started = Date.now();
  const result = await analyzeFit(data);
  printResult(label, result, ((Date.now() - started) / 1000).toFixed(1));
  assert.equal(result.projects.length, 3);
  assert.ok(result.requirements.length >= 4, "found a reasonable number of requirements");
  checkRecommendations(result);
  return result;
}

async function testLive() {
  if (!process.env.OPENAI_API_KEY) {
    console.log("- Skipping live OpenAI tests (OPENAI_API_KEY not set in .env.local).");
    return;
  }
  console.log(`… Running live analyses with ${process.env.OPENAI_MODEL || "the default model"}`);

  const backend = await run("Backend intern (expected: partial match)", input);
  const awsOrDocker = backend.requirements.filter((r) => /aws|docker/i.test(r.skill));
  assert.ok(awsOrDocker.every((r) => r.status === "missing"), "AWS/Docker are not in the profile, so must be missing");

  const ios = await run("iOS intern (expected: weak match)", AnalysisInput.parse({ ...student, ...weakJob }));
  const swift = ios.requirements.filter((r) => /swift|ios|xctest|app store/i.test(r.skill));
  assert.ok(swift.length > 0 && swift.every((r) => r.status === "missing"), "Swift/iOS skills are not in the profile, so must be missing");
  assert.ok(ios.matchScore < backend.matchScore, "a mismatched role should score lower than a related one");

  console.log("\n✓ live analyses pass");
}

testPostProcessing();
testLive().catch((err) => {
  console.error("✗ Live test failed:", err instanceof AnalysisError ? `${err.code}: ${err.message}` : err);
  process.exit(1);
});
