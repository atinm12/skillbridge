"use client";

import { useActionState, useEffect, useState } from "react";
import { z } from "zod";
import { AnalysisInput, LIMITS, type AnalysisField } from "@/lib/schema";
import { runAnalysis, type AnalyzeState } from "./actions";

type Values = Record<AnalysisField, string>;
type Errors = Partial<Record<AnalysisField, string>>;

export function AnalyzeForm({ initialProfile }: { initialProfile: Pick<Values, "coursework" | "skills" | "experience"> }) {
  const [values, setValues] = useState<Values>({
    ...initialProfile,
    jobTitle: "",
    company: "",
    jobDescription: "",
  });
  const [clientErrors, setClientErrors] = useState<Errors>({});
  const [state, formAction, pending] = useActionState<AnalyzeState, FormData>(runAnalysis, {});

  const errors: Errors = { ...state.fieldErrors, ...clientErrors };

  function update(field: AnalysisField, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    if (clientErrors[field]) setClientErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate(e: React.FormEvent<HTMLFormElement>) {
    // Pressing Enter in a field while an analysis is running would start a second (paid) request.
    if (pending) {
      e.preventDefault();
      return;
    }
    const parsed = AnalysisInput.safeParse(values);
    if (parsed.success) {
      setClientErrors({});
      return;
    }
    e.preventDefault();
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    const next: Errors = {};
    for (const [k, msgs] of Object.entries(fieldErrors)) next[k as AnalysisField] = msgs?.[0];
    setClientErrors(next);
    const first = Object.keys(next)[0];
    if (first) document.getElementById(first)?.focus();
  }

  const field = (name: AnalysisField) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (v: string) => update(name, v),
  });

  return (
    <form action={formAction} onSubmit={validate} noValidate className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          step={1}
          title="Your background"
          subtitle="Saved to your profile, so you only need to write this once."
        >
          <TextArea
            {...field("coursework")}
            label="Coursework & relevant classes"
            hint="Course names and numbers, plus a few words on what you did."
            placeholder={"15-122 Principles of Imperative Computation (C, data structures)\n10-601 Intro to Machine Learning (Python, NumPy, model evaluation)\n67-262 Database Design (SQL, Postgres)"}
            rows={6}
            max={LIMITS.coursework.max}
            required
          />
          <TextArea
            {...field("skills")}
            label="Technical & professional skills"
            hint="Languages, tools, frameworks, and soft skills."
            placeholder="Python, Java, SQL, React, Git, Figma, public speaking, project management"
            rows={4}
            max={LIMITS.skills.max}
            required
          />
          <TextArea
            {...field("experience")}
            label="Projects, internships, jobs & other experience"
            hint="What you built or did, the tools you used, and the outcome."
            placeholder={"Software intern, Acme Corp (Summer 2025): built an internal dashboard in React + Flask used by 30 analysts.\nCourse project: movie recommender in Python with collaborative filtering.\nTA for 15-112: held weekly office hours for 40 students."}
            rows={7}
            max={LIMITS.experience.max}
          />
        </Section>

        <Section step={2} title="The job" subtitle="Paste the full posting for the most accurate comparison.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput
              {...field("jobTitle")}
              label="Job title"
              placeholder="Software Engineering Intern"
              max={LIMITS.jobTitle.max}
              required
            />
            <TextInput
              {...field("company")}
              label="Company"
              placeholder="Duolingo"
              max={LIMITS.company.max}
            />
          </div>
          <TextArea
            {...field("jobDescription")}
            label="Full job description"
            hint="Include responsibilities and both required and preferred qualifications."
            placeholder={"About the role…\n\nWhat you'll do…\n\nRequired qualifications…\n\nPreferred qualifications…"}
            rows={16}
            max={LIMITS.jobDescription.max}
            required
          />
        </Section>
      </div>

      {state.error && !pending && (
        <div role="alert" className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">
            !
          </span>
          <div>
            <p className="font-semibold">Analysis didn&apos;t complete</p>
            <p className="mt-0.5">{state.error}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col items-stretch gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="text-sm text-slate-600" aria-live="polite">
          {pending ? (
            <ProgressMessage />
          ) : (
            "We'll compare your background to this job and suggest three projects to close the gaps."
          )}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {pending ? "Analyzing…" : "Analyze my fit"}
        </button>
      </div>
    </form>
  );
}

const PROGRESS = [
  "Reading the job description…",
  "Identifying required skills and qualifications…",
  "Comparing them to your coursework and experience…",
  "Finding evidence in your profile…",
  "Designing three projects for your gaps…",
  "Almost done…",
];

/** Rotating status text while the analysis runs (usually 15-45 seconds). */
function ProgressMessage() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, PROGRESS.length - 1)), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div>
      <p className="font-medium text-indigo-700">{PROGRESS[i]}</p>
      <p className="text-xs text-slate-500">This usually takes 15–45 seconds. Please keep this tab open.</p>
    </div>
  );
}

function Section({
  step,
  title,
  subtitle,
  children,
}: {
  step: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
          {step}
        </span>
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

type FieldProps = {
  name: AnalysisField;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder: string;
  max: number;
  required?: boolean;
  hint?: string;
};

const inputClass = (error?: string) =>
  `block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
    error
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
  }`;

function Label({ name, label, required, hint }: Pick<FieldProps, "name" | "label" | "required" | "hint">) {
  return (
    <div className="mb-1.5">
      <label htmlFor={name} className="text-sm font-medium text-slate-800">
        {label}
        {!required && <span className="ml-1.5 font-normal text-slate-400">(optional)</span>}
      </label>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Footer({ name, error, value, max }: Pick<FieldProps, "name" | "error" | "value" | "max">) {
  const near = value.length > max * 0.9;
  return (
    <div className="mt-1 flex justify-between gap-3 text-xs">
      <span id={`${name}-error`} className="text-rose-600">
        {error}
      </span>
      <span className={`shrink-0 tabular-nums ${near ? "text-amber-600" : "text-slate-400"}`}>
        {value.length.toLocaleString()} / {max.toLocaleString()}
      </span>
    </div>
  );
}

function TextArea(props: FieldProps & { rows: number }) {
  const { name, value, onChange, error, placeholder, rows } = props;
  return (
    <div>
      <Label {...props} />
      <textarea
        id={name}
        name={name}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={`${name}-error`}
        className={`${inputClass(error)} resize-y leading-relaxed`}
      />
      <Footer {...props} />
    </div>
  );
}

function TextInput(props: FieldProps) {
  const { name, value, onChange, error, placeholder } = props;
  return (
    <div>
      <Label {...props} />
      <input
        id={name}
        name={name}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={`${name}-error`}
        className={inputClass(error)}
      />
      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
