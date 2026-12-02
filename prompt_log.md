# Prompt Log

Every prompt sent to Claude (Opus 5.5 in Claude Code) while building SkillBridge, in order and word for word.

---

## 1. Project spec and implementation plan

> I want to build a web application called SkillBridge for a Carnegie Mellon University course project.
> The problem is that college students learn skills through coursework but often struggle to understand how those skills translate into actual job requirements.
> The application should have four core capabilities:
>
> 1. Students enter their coursework, technical skills, and previous projects or experience.
> 2. Students paste a job description.
> 3. AI compares the student's experience against the skills required by the job.
> 4. The application displays a skill gap analysis and recommends three practical projects to help students improve.
>
> Students should also be able to save and revisit previous analyses.
> I want to use Next.js, TypeScript, Tailwind CSS, the OpenAI API, and Supabase.
> Keep the application as simple as possible while making it functional and visually polished. This is an approximately 8 hour project, so do not add unnecessary features.
> Create a SPEC.md file explaining the product, target user, core features, user flow, data structure, and technical architecture.
> First inspect the empty project directory and propose an implementation plan. Do not start building everything yet.

## 2. Start building

> Start Phase 1

## 3. Commit

> Commit the working tree changes with a sensible message.

## 4. Main application interface

> Continue building SkillBridge based on the project specification you created in Prompt 1. First, inspect the existing project and understand what has already been completed. Do not overwrite working code.
> Build the main application using the existing tech stack.
> The app should have a clean, modern interface that looks like a real product a college student would use. Keep the design simple and polished. Make it responsive on desktop and mobile.
> The main page should let a student enter two sets of information:
> Student profile
>
> 1. Coursework and relevant classes
> 2. Technical and professional skills
> 3. Projects, internships, jobs, and other experience
>
> Job information
>
> 1. Job title
> 2. Company name
> 3. Full job description
>
> Add clear labels, helpful placeholder text, and basic input validation. Include a prominent button to analyze the student's fit for the job.
> Also build the basic results page or results section, even if it initially uses placeholder data. Include space for an overall match score, skill breakdown, evidence from the student's profile, missing skills, and project recommendations.
> Keep the interface focused on the core workflow. Do not add unnecessary features.
> After implementing this, run the application and check that the main interface works. Fix any errors before moving on.

## 5. Commit

> Commit the working tree changes with a sensible message.

## 6. AI analysis

> Now implement the core AI functionality.
> When a student submits their profile and a job description, the backend should use the OpenAI API to analyze how well their experience matches the job requirements.
> The AI should:
>
> 1. Extract the important skills and qualifications from the job description.
> 2. Compare those requirements against the student's coursework, skills, and experience.
> 3. Classify each skill as Strong, Developing, or Missing.
> 4. Give a short explanation for each classification.
> 5. Identify specific evidence from the student's profile that supports each skill assessment.
> 6. Calculate an overall skill match score.
> 7. Recommend three practical projects or learning activities that would help the student improve their fit for the role.
>
> The match score should represent the percentage of identified job requirements for which the student has demonstrated evidence. It should not represent the probability of getting hired.
> Be careful not to invent experience, skills, or accomplishments. If the student's profile does not provide enough evidence, say so.
> Use a structured response format with a TypeScript type and Zod validation so the frontend receives predictable data.
> Keep the OpenAI API key on the server. Never expose it in frontend code. Create or update `.env.example` to show which environment variables are required without including actual secrets.
> Connect the AI functionality to the frontend. Add loading states and useful error messages for failed requests, invalid responses, and missing information.
> Test the complete analysis flow using sample student information and a realistic job description. Fix any issues you find.

## 7. Results experience

> Now finish the results experience using the real analysis data from the backend.
> The results should include:
>
> 1. An overall match score displayed prominently.
> 2. A breakdown of skills classified as Strong, Developing, or Missing.
> 3. An explanation of why each skill received its classification.
> 4. Evidence from the student's profile that supports each assessment.
> 5. Three recommended projects or learning activities based on the missing or developing skills.
>
> Make the results easy to understand at a glance. Use clear visual hierarchy, cards, and progress indicators.
> Include one useful chart using Recharts to visualize the student's skill breakdown. The chart should use the actual analysis results rather than placeholder values.
> Make sure the recommendations are specific and practical. For example, instead of saying "learn Python," suggest building a project that demonstrates a particular skill relevant to the job.
> Add a way for the student to return to the input form and analyze another job.
> Check that the results display correctly for different types of job descriptions, including cases where the student has a strong match and cases where they have several missing skills.
> Do not add features outside the project scope.

## 8. Saving analyses with Supabase

> Now connect SkillBridge to Supabase so students can save and revisit their previous analyses.
> First, inspect the existing code and determine the simplest secure way to implement this with the current architecture.
> Create the database schema needed to store:
>
> 1. Student profile information
> 2. Job title and company
> 3. Original job description
> 4. AI analysis results
> 5. Creation date
>
> Build the functionality to:
>
> 1. Save an analysis after it is completed.
> 2. Display a list of previously saved analyses.
> 3. Open a saved analysis and view its results again.
> 4. Delete a saved analysis.
>
> The previous analyses section should be accessible from the main application.
> Keep the scope small. Do not add authentication unless it is necessary for a secure implementation. If authentication is not included, make the demo limitations clear and do not expose private database credentials or create unrestricted public database access.
> Use environment variables for Supabase credentials. Never expose a service role key in frontend code.
> Create any necessary SQL schema or migration files. If Supabase requires an account connection or project credentials that are not available, prepare the required setup files and continue implementing everything that can be completed locally.
> Test saving, loading, opening, and deleting analyses. Make sure saved analyses remain available after refreshing the page.

## 9. Commit

> Commit the working tree changes with a sensible message.

## 10. Reliability, tests, and CI

> commit all changes.
>
> Now focus on making the application reliable.
> Review the entire codebase and identify bugs, missing functionality, and potential problems.
> Create 3 to 5 meaningful automated tests for the most important parts of the application. Use Vitest if it is already part of the project or is compatible with the existing setup.
> At minimum, test:
>
> 1. The calculation of the skill match score.
> 2. Validation of the AI analysis response.
> 3. Handling of incomplete student profile information.
> 4. Handling of malformed or failed AI responses.
> 5. Any additional important core functionality you identify.
>
> Mock external API and database calls where appropriate so the tests do not require real API credentials.
> Set up GitHub Actions to automatically run the tests, TypeScript checks, and production build whenever code is pushed or a pull request is opened.
> Perform an end to end review of the application. Check the following:
>
> 1. Submitting a student profile and job description.
> 2. Receiving and displaying an AI analysis.
> 3. Displaying the chart and recommendations.
> 4. Saving and reopening an analysis.
> 5. Handling missing fields and API errors.
> 6. Using the application on mobile and desktop.
>
> Fix any issues you find.
> Create a `REVIEW.md` file documenting what you tested, what issues you found, and what you changed. Do not claim that a test passed unless you actually ran it.
> Commit the completed work to Git with clear commit messages. Do not delete or overwrite existing work.

## 11. Project summary

> tell me this in chat, two sentences each:
>
> Section 1:
>
> * What SkillBridge does and the problem it solves.
> * The main features.
> * How to use the application.
> * The technologies used and how they fit together.
> * Instructions for running the application locally.
> * Required environment variables.
> * How the AI analysis works.
> * How the database is structured.
> * The deployed application URL, if successfully deployed.
> * Any limitations or known issues.
>
> Section 2:
>
> * The AI models and development tools used.
> * The prompts used during development.
> * The major implementation decisions.
> * What code was generated by AI.
> * What code I personally wrote or meaningfully modified.
> * Any important problems encountered and how they were resolved.

## 12. README, prompt log, and reflection

> I need to add readme.md file. In the following file, write the following without any like stuttering or ams or buts or things like that. So overall, the problem it solves is that students learn skills in their courses, but can't tally skills line up with like a job they might want. So SkillBridge compares what a student's currently working on in school against their dream job or a job that they want to show what they've learned or what's improved. The main features are an AI skill gap analysis that matches score, each requirements from a student's resume to a job description, and recommendations. So for how to use it, you can sign in and then go to new analysis and fill your coursework, skills, experience, things like that. And then input the job description, and then analyze your fit, and then the AI will do it. And then you can view the results. So for technology use and how they fit together, Next.js with TypeScript and Tailwind builds the pages, and the database and AI calls run on server actions. And Supabase handles sign in and the Postgres database. And OpenAI will produce the analysis in a fixed JSON format. To run it locally, you run npm install, and then create a new Supabase project. The required environment variables are the Supabase URL and the Supabase key. Additionally, with OpenAI key and OpenAI model. So how the analysis works, the server sends the profile and job description to OpenAI, and with instructions to fill out job requirements and compare that to the coursework. Then it calculates the match score. So for how the database is structured, a student's profile holds the coursework, skills, and experience, and the analysis holds the job title, company, job description, the score, AI result, and the date. There's limitation of it hasn't really been 100% functional with a real Supabase project or an OpenAI key install. But I tested those with like local stand-ins.
>
> Additionally, make a prompt_log.md, which contains all the prompts used in this session.
>
> Also, make a reflection.md, which includes the following (dont include stutters, ums, etc): that I learned is how to use a database to save and retrieve information, or how you would do it. Something I found most challenging was getting the AI to accurately compare a student's experience against a job description, because there are a lot of keywords, and sometimes the AI can just match words instead of giving a real rating. I think the thing I'm most proud of is actually making an idea that solves an issue that I'm facing currently. And how I use AI during development, I used Opus 5.5 in Claude Code. I tried to break the project into different parts and prompt accordingly. And yeah, what I would improve is that I would add a different resume section, because I know different people have different resumes for different job types, so I'd add that.

## 13. Professional color scheme

> I need to make an edit myself. I've changed the colors to more professional colors. Tell me which lines of code you changed. And in the prompt log, nclude at the end that I changed the colors.

Follow-up answers: "make the changes, and note they were changed by me", then chose to log the change as the student's request.

**Note:** The new colors were requested and chosen by the student and implemented by Claude. The indigo accent was replaced with a navy palette defined once in `app/globals.css`. The status colors (Strong/Developing/Missing) were left unchanged.

## 14. Demo preparation

> I need to show a demo of it working. What all do I have to do before or to make it work?

## 15. Running commands in the right folder

> before step 3, do i have to change directories to the folder

The student then ran `cd ~/Downloads/114Capstone2` in the terminal.

## 16. Creating the environment file

> how do i do step 3

## 17. Finding the Supabase key

> where is the anon key

## 18. Sign-in error

> when i ran it, i entered my email which is correct and it said

_(Included a screenshot of the message "We couldn't send a sign-in link. Check the email address and try again.")_ Claude traced it to the Supabase URL in `.env.local` ending in `/rest/v1/` and removed that suffix.

## 19. Sign-in confirmed

> it worked, i got the email and signed in

## 20. Test data

> make up answers to these fields so i can test

_(Included a screenshot of the analysis form.)_

## 21. Remaining steps

> is the only thing left i have to submit the demo

## 22. Publish, portfolio, and localhost

> can you push the color change yourselsf. can you also create the repo on github, itll be public. can you also add it to my portfolio. also, now when i open the localhost link, it doesnt work. how do i make it work again.

## 23. Deployment requirement

> the project must be deployed and publicly reachable at a URL

## 24. Opening the keys file

> for part 2, i want to access the file that has my private keys, what terminal commands should i do, inlcude everything incldying any cd commands

## 25. Live URL

> https://skillbridge-mrha.vercel.app/

## 26. Technical choices

> explain main 5 explains the main technical choices in two sentenecs each

## 27. Password sign-in

> i want to be able to authetnicate a single email every time, make ti do that

Follow-up answer: chose "Sign in without emails" (add an email and password option).
