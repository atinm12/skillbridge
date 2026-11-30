import { SignInForm } from "./sign-in-form";

const STEPS = [
  { title: "Describe your background", body: "Coursework, technical skills, and projects you've built." },
  { title: "Paste a job description", body: "Any internship or new-grad posting you're interested in." },
  { title: "Close the gap", body: "See matched and missing skills, plus three projects to build next." },
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const { error } = await searchParams;

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-700 ring-1 ring-indigo-200">
            SkillBridge
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Turn your coursework into a job-ready skill set
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Compare what you&apos;ve learned against any job posting, find your skill gaps, and get
            three practical projects to close them.
          </p>
          <div className="mx-auto mt-10 max-w-md">
            <SignInForm linkError={error === "link"} />
          </div>
        </div>

        <ol className="mt-20 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <h2 className="mt-4 font-semibold text-slate-900">{step.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
