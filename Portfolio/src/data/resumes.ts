// The four resume versions shown in the resume window, each cut from the same pool of entries
// (master_resume.pdf plus the wording already on the site) and kept short enough to print on one
// page. The downloadable PDFs in public/resumes are generated from this file: after editing it, run
// `node scripts/build-resumes.mjs`, which fails if a version runs past one page.
//
// Keep this file free of imports and of TypeScript-only runtime syntax: the build script loads
// it directly in Node.

export type ResumeEntry = {
  title: string;
  /** Employer or organisation; for projects, the tools used. */
  sub: string;
  dates: string;
  /** Extra line under the heading, e.g. a degree's specialization and minor. */
  detail?: string;
  bullets: string[];
};

export type Resume = {
  id: string;
  /** Tab label. */
  tab: string;
  /** One line on the home screen saying what this version leads with. */
  blurb: string;
  /** PDF file name under /resumes/. */
  file: string;
  /** Only the skills that matter for this kind of role. */
  skills: [label: string, value: string][];
  /** Sections after Education and Skills, in display order. */
  sections: { heading: string; entries: ResumeEntry[] }[];
};

export const RESUME_NAME = "Rakshaa Jeyarajah";

export const RESUME_CONTACT: { label: string; href: string }[] = [
  { label: "rakshaajeyarajah@gmail.com", href: "mailto:rakshaajeyarajah@gmail.com" },
  { label: "linkedin.com/in/rakshaa-jeyarajah", href: "https://www.linkedin.com/in/rakshaa-jeyarajah-880427250/" },
  { label: "github.com/rakshaaJey", href: "https://github.com/rakshaaJey" },
  { label: "rakshaa.site", href: "https://rakshaa.site" },
];

export const RESUME_EDUCATION: ResumeEntry[] = [
  {
    title: "Bachelor of Business Administration (Co-op)",
    sub: "Wilfrid Laurier University",
    dates: "Sept 2022 - Present",
    detail: "Specialization in Finance · Minor in Economics",
    bullets: [],
  },
  { title: "Bachelor of Computer Science", sub: "University of Waterloo", dates: "Sept 2022 - Present", bullets: [] },
];

const LANGUAGES: [string, string] = ["Languages", "English (fluent), French (fluent)"];

/** Builds an entry from a pool item, keeping only the chosen bullets (all of them when none are named). */
const pick = (entry: ResumeEntry, ...bullets: number[]): ResumeEntry => ({
  ...entry,
  bullets: bullets.length ? bullets.map((i) => entry.bullets[i]) : entry.bullets,
});

// ---- Experience pool ----

const marvelRivals: ResumeEntry = {
  title: "Manager for Marvel Rivals E-Sports Operations",
  sub: "University of Waterloo Athletics Department",
  dates: "Sept 2026 - Present",
  bullets: [
    "Organized tryouts and team building events, using a structured soft-skills rubric to standardize evaluation across evaluators and building team cohesion beyond scrims",
    "Support players in balancing competitive commitments with their academic and work loads, planning practice schedules around their availability to prevent burnout",
    "Built scouting tools that analyze opposing lineups' match histories to recommend bans and counter team comps from hero matchup data, informing strategy and comp building",
    "Test roster configurations systematically by holding variables constant across consecutive scrims, isolating the effect of individual lineup and role changes on team performance",
  ],
};

const mockInterviewer: ResumeEntry = {
  title: "Co-op Mock Interviewer (Seasonal)",
  sub: "Wilfrid Laurier University Co-op Office",
  dates: "Sept 2026 & Jan 2027",
  bullets: [
    "Coached co-op students on how to succeed in interviews by running mock interviews and giving feedback on their answers and delivery",
    "Provided professional advice to help students prepare for their co-op work terms",
    "Spoke on panels hosted by the co-op office, sharing my own co-op experiences with incoming co-op students",
  ],
};

const rbc: ResumeEntry = {
  title: "Business Analyst (Intern)",
  sub: "Royal Bank of Canada",
  dates: "May 2026 - Aug 2026",
  bullets: [
    "Analyzed marketing campaign performance to identify trends, performance drivers, and opportunities, and helped enhance campaign dashboards for ongoing KPI monitoring",
    "Conducted A/B tests to evaluate campaign effectiveness and compare performance across customer groups",
    "Led a term-long deep dive into an underperforming campaign, using Heterogeneous Treatment Effect (HTE) analysis and uplift modelling to pinpoint internal and external failure points and improve targeting",
    "Presented findings and recommendations to campaign managers, senior management, and Vice Presidents to inform campaign strategy, targeting, and execution",
  ],
};

const magnet: ResumeEntry = {
  title: "Cloud FinOps (Co-op)",
  sub: "Magnet Forensics",
  dates: "Sept 2025 - Dec 2025",
  bullets: [
    "Built a custom cloud budgeting platform that generated cost forecasts, enabled user-driven edits, and supported budget exports to streamline financial planning",
    "Saved Magnet Forensics over $300,000 in cloud costs annually by identifying, recommending and implementing cloud cost-optimization opportunities",
    "Developed and managed a $14M cloud budget for FY26, including creation of budgeting frameworks and financial projections",
    "Collaborated and communicated regularly with major stakeholders to present budget updates, cloud spend insights, and cost-saving recommendations",
    "Refined FinOps workflows, such as weekly cost reviews and anomaly alerting processes",
  ],
};

const audit: ResumeEntry = {
  title: "CPA Student (Co-op)",
  sub: "Norton McMullen Corporate Finance",
  dates: "Jan 2025 - Apr 2025",
  bullets: [
    "Completed audits, from initial client engagement to filing taxes, for both not-for-profit and for profit organizations",
    "Ensured audit workpapers were accurate and compliant by reconciling documents to the general ledger and investigating variances",
    "Conducted substantive testing and internal control procedures, inquired with clients, and documented conclusions in accordance with assurance standards",
    "Created and analyzed client financial statements to effectively present client financial data",
    "Developed situation specific Excel macros to help transfer client data from PDF to Excel sheets to perform analysis",
    "Experienced in using various accounting software such as QuickBooks, Sage and Xero, with knowledge of IFRS for both for-profit and not-for-profit organizations",
    "Superior time management, organizational, prioritization and multitasking skills were enhanced by managing multiple clients in a fast paced and dynamic environment",
    "Excellent written and verbal communication skills were strengthened through client communications throughout the audit process",
  ],
};

const statsClub: ResumeEntry = {
  title: "Vice President of Finance",
  sub: "University of Waterloo Statistics Club",
  dates: "May 2024 - Apr 2026",
  bullets: [
    "Developed and managed the club's budget throughout the semester",
    "Developed and implemented a comprehensive marketing plan that saw a 1100% boost in club engagement",
    "Coordinated with 4 sub-teams to ensure the completion of projects with competing deadlines from initiation to completion within budget, timeline, and scope",
    "Completed a yearly financial audit and analysis to provide insight into club activities to help plan future events to maximize potential club revenues",
    "Maintained and analyzed club financial records and inventory in compliance with assurance standards",
  ],
};

const connex: ResumeEntry = {
  title: "Software Developer (Co-op)",
  sub: "Connex Telecommunications",
  dates: "Jan 2024 - Apr 2024",
  bullets: [
    "Worked with Contact Center Artificial Intelligence technologies, including Dialogflow CX and Nuance, in making AI agents to serve the clients' needs",
    "Developed and designed a pipeline using Azure Pipelines to streamline the process of uploading code to Cloud Run",
    "Used RESTful API (Node.js) to resolve any back-end issues with the chatbots",
    "Applied the Software Development Life Cycle (SDLC) by participating in planning, development, testing, deployment, and maintenance phases to deliver AI-powered chatbot solutions efficiently and with high quality",
    "Detail oriented, analytical and logical, showcased through the thorough testing and debugging of both the front end and the back end of multiple AI powered chat bots",
    "Made recommendations to address gaps within current programs and implemented these recommendations",
  ],
};

const alphaDogs: ResumeEntry = {
  title: "Programming Lead",
  sub: "Alpha Dogs FIRST Robotics Team",
  dates: "Sept 2018 - Jun 2022",
  bullets: [
    "Planned, developed and implemented a comprehensive Java programming training on object-oriented programming and data structures for high school students on the robotics team",
    "Led programming team meetings to provide project updates, feedback and planned team workflows to ensure a completed robot at the end of the build season",
    "Worked cross-functionally across teams to ensure that robot programming matched designs",
    "Provided strategy decisions for competitions based on the analysis of data for over 200 matches along with solid judgment and intuition",
    "Utilized strong oral and written communication skills to develop sponsorship presentations and reports to firms such as Canadian Tire and Husky with a 100% success rate in securing funds",
    "Result-focused, with a drive to produce high quality work shown through the team's consistent placement within the top 20 FIRST Robotics Teams in Canada and three appearances at the FIRST Robotics World Championship",
  ],
};

// ---- Project pool ----

const spPredictor: ResumeEntry = {
  title: "S&P Inclusion Predictor · 2nd Place",
  sub: "Laurier Data Minds 2026",
  dates: "2026",
  bullets: [
    "Developed an S&P 500 inclusion prediction model using a two-stage pipeline combining hard eligibility filters with multi-factor scoring",
    "Applied financial screening criteria including market capitalization, domicile, GAAP profitability, liquidity, trading volume, and public float to identify eligible candidate firms",
    "Built a scoring model using sector gap analysis, S&P MidCap 400 membership, profitability margin, market capitalization, and FinBERT-based news sentiment analysis",
    "Backtested the model across 40 historical S&P inclusion events, with selected additions appearing in the model's top 10 rankings 78% of the time",
  ],
};

const mrScraper: ResumeEntry = {
  title: "MR Scraper",
  sub: "Preact, TypeScript, Cloudflare Pages Functions",
  dates: "2026",
  bullets: [
    "Built a Marvel Rivals scouting tool that looks up a full enemy lineup and shows each player's competitive match history, current and peak rank, and most-played heroes overall and per objective mode",
    "Suggests bans by weighing the lineup's hero pools against the current ranked meta, with one-trick detection and a breakdown of how each score came about",
    "Pulls from two community stats APIs behind same-origin proxies with automatic fallback, caching, and rate-limit handling",
  ],
};

const outbreak: ResumeEntry = {
  title: "Outbreak Management System",
  sub: "Git, JavaScript, Python, Cloud Services",
  dates: "Summer 2026",
  bullets: [
    "Leveraged real data to create a dashboard overview of current outbreaks in Toronto",
    "Workshopped the system directly with Toronto Public Health stakeholders across 5 sessions, running structured feedback loops on early builds and iterating on UX and core workflows",
  ],
};

const budgetPlatform: ResumeEntry = {
  title: "Automated Cloud Budgeting Platform",
  sub: "Python, Git",
  dates: "Fall 2025",
  bullets: [
    "Created a budgeting platform that integrated with current cloud cost collection practices to allow users to seamlessly budget cloud costs for the next year",
    "Provides users with a variety of automated forecasts based on trend analysis of current costs",
    "Allows users to export data in various formats to easily integrate with budget keeping practices and analysis",
  ],
};

const caseComp: ResumeEntry = {
  title: "Integrated Case Competition · Semi Finalist",
  sub: "Excel, PowerPoint",
  dates: "Spring 2025",
  bullets: [
    "Researched, analyzed and presented consumer purchasing and foot traffic trends in the Waterloo Region",
    "Strong quantitative analysis skills as showcased through statistical analysis & projection techniques to provide insight into current and future trends",
    "Presented data surrounding the feasibility, viability, and desirability in a clear, concise, and accurate PowerPoint",
  ],
};

const dataFest: ResumeEntry = {
  title: "DataFest Hackathon · 2nd Place",
  sub: "Power BI, Excel",
  dates: "Spring 2025",
  bullets: [
    "Researched, planned and presented insights surrounding the United States commercial real estate market",
    "Strong quantitative analysis skills as showcased through statistical analysis & projection techniques to provide insight into current and future trends",
  ],
};

const valorant: ResumeEntry = {
  title: "Valorant Data Analysis Project",
  sub: "Python, SQL, Power BI, Jupyter",
  dates: "Spring 2025",
  bullets: [
    "Designed an automated Python script to scrape match data from a website and organize it into databases",
    "Analyzed and presented data for over 200 matches surrounding the current game metrics using Power BI",
    "Created a new measurement statistic that holistically accounts for all player data",
    "Used relevant libraries such as Beautiful Soup, pandas, Matplotlib, and seaborn to collect and visualize data",
  ],
};

const biquadris: ResumeEntry = {
  title: "Biquadris",
  sub: "C++",
  dates: "Spring 2024",
  bullets: [
    "Built a text-based, two-player version of Tetris using C++",
    "Leveraged object oriented design patterns to code a readable & functional version of Tetris",
  ],
};

const accountingCycle: ResumeEntry = {
  title: "Accounting Cycle Project",
  sub: "BU 127 - Introduction to Financial Accounting",
  dates: "Fall 2023",
  bullets: [
    "Produced journal entries based on the given transaction history of a firm",
    "Independently prepared T-accounts, an adjusted trial balance, a detailed statement of income, statement of owners equity, balance sheet and closing entries applying International Financial Reporting Standards (IFRS)",
    "Gained a strong understanding of IFRS accounting principles and practices, and enhanced Excel skills through the completion of this project",
  ],
};

const newVenture: ResumeEntry = {
  title: "New Venture Competition · Semi-Finalist",
  sub: "BU 121 - Functional Areas",
  dates: "Winter 2023",
  bullets: [
    "Strong mathematical and analytical skills that were used to forecast potential consumer demand and in the creation of a firm's budget that reflected the potential demand",
    "Used Excel to create financial forecasts based on estimates using research and collected data",
    "Created a pitch deck showcasing data about the new venture idea while maintaining a consistent style that reflected the venture",
  ],
};

const scoutingApp: ResumeEntry = {
  title: "Alpha Dogs Scouting App",
  sub: "Java, Git, Android Studio",
  dates: "Jan 2022 - May 2022",
  bullets: [
    "Programmed an innovative app using Android Studio in Java that recorded real-time feedback about matches in the FIRST Robotics Competition and sent the data to a spreadsheet through Bluetooth to a master device",
    "Quantitative analysis was performed to provide statistics to help with strategy and decision making",
  ],
};

// ---- The four versions ----
// Each keeps reverse-chronological order; they differ in which entries and bullets are included.

export const RESUMES: Resume[] = [
  {
    id: "swe",
    tab: "Software Engineer",
    blurb: "Software development, cloud tooling and shipped projects",
    file: "Rakshaa_Jeyarajah_Resume_Software_Engineer.pdf",
    skills: [
      ["Programming", "Python, Java, JavaScript, HTML, CSS, C++, C, SQL"],
      ["Developer Tools", "Git, Google Cloud Platform, Azure DevOps, Visual Studio, Eclipse, Android Studio"],
      ["Collaboration", "Jira, Confluence, Slack, Microsoft Teams"],
      LANGUAGES,
    ],
    sections: [
      {
        heading: "Experience",
        entries: [pick(marvelRivals, 2, 3), pick(rbc, 0, 2), pick(magnet, 0, 1), pick(connex, 0, 1)],
      },
      { heading: "Projects", entries: [pick(mrScraper, 0, 2), outbreak, pick(budgetPlatform, 0, 1)] },
    ],
  },
  {
    id: "data",
    tab: "Data Science",
    blurb: "Analytics, experimentation and predictive modelling",
    file: "Rakshaa_Jeyarajah_Resume_Data_Science.pdf",
    skills: [
      ["Programming", "Python, SQL, Java, JavaScript, C++, LaTeX"],
      ["Libraries", "pandas, Matplotlib, seaborn, Beautiful Soup"],
      ["Data Tools", "Jupyter, Streamlit, Power BI, Tableau, Excel, Git, Google Cloud Platform"],
      LANGUAGES,
    ],
    sections: [
      {
        heading: "Experience",
        entries: [pick(marvelRivals, 2, 3), pick(rbc, 0, 1, 2), pick(magnet, 0, 1), pick(statsClub, 1, 3)],
      },
      { heading: "Projects", entries: [pick(spPredictor, 2, 3), dataFest, pick(valorant, 0, 1)] },
    ],
  },
  {
    id: "finance",
    tab: "Finance",
    blurb: "Budgeting, forecasting and financial analysis",
    file: "Rakshaa_Jeyarajah_Resume_Finance.pdf",
    skills: [
      ["Analysis & Reporting", "Excel, Power BI, Tableau, PowerPoint"],
      ["Accounting Software", "QuickBooks, Sage, Xero"],
      ["Programming", "Python, SQL, Visual Basic"],
      LANGUAGES,
    ],
    sections: [
      {
        heading: "Experience",
        entries: [pick(rbc, 0, 3), pick(magnet, 2, 1), pick(audit, 0, 3), pick(statsClub, 0, 3)],
      },
      { heading: "Projects", entries: [pick(spPredictor, 0, 1), pick(budgetPlatform, 0, 1), pick(caseComp, 0, 1)] },
    ],
  },
  {
    id: "accounting",
    tab: "Accounting",
    blurb: "Audit, financial reporting and IFRS",
    file: "Rakshaa_Jeyarajah_Resume_Accounting.pdf",
    skills: [
      ["Accounting Software", "QuickBooks, Sage, Xero"],
      ["Office Tools", "Excel (including macros in Visual Basic), Word, PowerPoint, Google Suite"],
      ["Reporting", "Power BI, Tableau"],
      LANGUAGES,
    ],
    sections: [
      {
        heading: "Experience",
        entries: [pick(rbc, 0, 3), pick(magnet, 2, 3), pick(audit, 0, 1, 2, 5), pick(statsClub, 0, 4, 3)],
      },
      { heading: "Projects", entries: [pick(accountingCycle, 1, 2), pick(newVenture, 1, 0)] },
    ],
  },
];

/** Every entry there is to pick from, including the ones no version uses at the moment. */
export const RESUME_POOL = {
  experience: [marvelRivals, mockInterviewer, rbc, magnet, audit, statsClub, connex, alphaDogs],
  projects: [spPredictor, mrScraper, outbreak, budgetPlatform, caseComp, dataFest, valorant, biquadris, accountingCycle, newVenture, scoutingApp],
};

/** Paid roles, newest first, with every bullet: the list behind the desktop's jobs window. */
export const RESUME_JOBS: ResumeEntry[] = [marvelRivals, mockInterviewer, rbc, magnet, audit, connex];
