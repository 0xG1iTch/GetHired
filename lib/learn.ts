// Where to learn a skill, what to read, and what to build. Free unless a title says otherwise, and every link was opened on 24 December 2026.
// Suggestions of ours, never an employer's requirement. tests/learn.test.ts fails when a role asks for a skill with nothing here.

export type Resource = { title: string; url: string };
const r = (title: string, url: string): Resource => ({ title, url });
const mdn = "https://developer.mozilla.org/en-US/docs/", ms = "https://learn.microsoft.com/en-us/";
const sites: Record<string, Resource[]> = {
  c: [r("Learn C, in the browser", "https://www.learn-c.org/"), r("Beej's Guide to C", "https://beej.us/guide/bgc/")], cpp: [r("LearnCpp", "https://www.learncpp.com/")],
  python: [r("The Python tutorial", "https://docs.python.org/3/tutorial/"), r("FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/")], java: [r("Learn Java, by Oracle", "https://dev.java/learn/")], javascript: [r("The Modern JavaScript Tutorial", "https://javascript.info/")],
  typescript: [r("The TypeScript handbook", "https://www.typescriptlang.org/docs/handbook/intro.html")], dotnet: [r("A tour of C#", `${ms}dotnet/csharp/tour-of-csharp/`)], rust: [r("The Rust book", "https://doc.rust-lang.org/book/")],
  kotlin: [r("Get started with Kotlin", "https://kotlinlang.org/docs/getting-started.html")], swift: [r("Get started with Swift", "https://www.swift.org/getting-started/")], bash: [r("The Linux Command Line", "https://linuxcommand.org/tlcl.php")],
  r: [r("R for Data Science", "https://r4ds.hadley.nz/")], matlab: [r("MATLAB Academy", "https://matlabacademy.mathworks.com/")],
  html: [r("Learn web development, by MDN", `${mdn}Learn_web_development`)], css: [r("Learn CSS, by web.dev", "https://web.dev/learn/css")], tailwind: [r("Tailwind CSS documentation", "https://tailwindcss.com/docs/installation/using-vite")],
  react: [r("Learn React", "https://react.dev/learn")], "client-state": [r("Learn React, managing state", "https://react.dev/learn/managing-state")], "ui-components": [r("Accessible patterns, by W3C", "https://www.w3.org/WAI/ARIA/apg/"), r("Learn React", "https://react.dev/learn")],
  nextjs: [r("Learn Next.js", "https://nextjs.org/learn")], accessibility: [r("Learn accessibility, by web.dev", "https://web.dev/learn/accessibility")], forms: [r("Learn forms, by web.dev", "https://web.dev/learn/forms")],
  "ui-testing": [r("Playwright: first test", "https://playwright.dev/docs/intro"), r("Testing Library", "https://testing-library.com/docs/")], "ui-design": [r("10 usability rules, by Nielsen Norman", "https://www.nngroup.com/articles/ten-usability-heuristics/")],
  http: [r("HTTP, by MDN", `${mdn}Web/HTTP`)], "rest-api": [r("How to design an API, by Microsoft", `${ms}azure/architecture/best-practices/api-design`)], "api-endpoints": [r("In Python: FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/"), r("In Java: Spring guide", "https://spring.io/guides/gs/rest-service"), r("How to design an API, by Microsoft", `${ms}azure/architecture/best-practices/api-design`)],
  auth: [r("Authentication checklist, by OWASP", "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html")], nodejs: [r("Introduction to Node.js", "https://nodejs.org/learn/getting-started/introduction-to-nodejs")], microservices: [r("Microservice patterns", "https://microservices.io/")],
  sql: [r("SQLBolt, short lessons", "https://sqlbolt.com/"), r("PostgreSQL exercises", "https://pgexercises.com/")], "database-queries": [r("Use The Index, Luke", "https://use-the-index-luke.com/"), r("PostgreSQL exercises", "https://pgexercises.com/")],
  "data-modeling": [r("PostgreSQL tutorial", "https://www.postgresql.org/docs/current/tutorial.html")], mongodb: [r("MongoDB University", "https://learn.mongodb.com/")], redis: [r("Learn Redis", "https://redis.io/dev/")], elasticsearch: [r("Elastic guides", "https://www.elastic.co/guide/index.html")],
  "mobile-apps": [r("Learn Flutter", "https://docs.flutter.dev/learn"), r("Android courses, by Google", "https://developer.android.com/courses")], android: [r("Android courses, by Google", "https://developer.android.com/courses")], ios: [r("SwiftUI tutorials, by Apple", "https://developer.apple.com/tutorials/swiftui")],
  flutter: [r("Learn Flutter", "https://docs.flutter.dev/learn")], "react-native": [r("Get started with React Native", "https://reactnative.dev/docs/getting-started")], "game-engines": [r("Unity Learn", "https://learn.unity.com/"), r("Get started with Godot", "https://docs.godotengine.org/en/stable/getting_started/introduction/index.html")],
  "computer-graphics": [r("Learn OpenGL", "https://learnopengl.com/")],
  "data-analysis": [r("Get started with pandas", "https://pandas.pydata.org/docs/getting_started/index.html"), r("Kaggle Learn", "https://www.kaggle.com/learn")], "data-visualization": [r("Which chart to use", "https://www.data-to-viz.com/")], "power-bi": [r("Power BI training, by Microsoft", `${ms}training/powerplatform/power-bi`)],
  tableau: [r("Which chart to use", "https://www.data-to-viz.com/")], excel: [r("Excel help and training", "https://support.microsoft.com/en-us/excel/")], statistics: [r("Statistics, by Khan Academy", "https://www.khanacademy.org/math/statistics-probability")],
  "data-pipelines": [r("Data Engineering Zoomcamp", "https://github.com/DataTalksClub/data-engineering-zoomcamp")], spark: [r("Spark quick start", "https://spark.apache.org/docs/latest/quick-start.html")], airflow: [r("Airflow tutorial", "https://airflow.apache.org/docs/apache-airflow/stable/tutorial/index.html")],
  "machine-learning": [r("Machine Learning Crash Course, by Google", "https://developers.google.com/machine-learning/crash-course"), r("Get started with scikit-learn", "https://scikit-learn.org/stable/getting_started.html")], "deep-learning": [r("Practical Deep Learning, by fast.ai", "https://course.fast.ai/"), r("Dive into Deep Learning", "https://d2l.ai/")],
  "computer-vision": [r("Dive into Deep Learning", "https://d2l.ai/")], nlp: [r("LLM course, by Hugging Face", "https://huggingface.co/learn/llm-course/chapter1/1")], "ai-agents": [r("Agents course, by Hugging Face", "https://huggingface.co/learn/agents-course/unit0/introduction"), r("MCP course, by Hugging Face", "https://huggingface.co/learn/mcp-course/unit0/introduction")], "vector-search": [r("LLM Zoomcamp, a free course", "https://github.com/DataTalksClub/llm-zoomcamp"), r("pgvector, with examples", "https://github.com/pgvector/pgvector")],
  "memory-management": [r("Find leaks with Valgrind", "https://valgrind.org/docs/manual/quick-start.html")], concurrency: [r("Operating Systems: Three Easy Pieces", "https://pages.cs.wisc.edu/~remzi/OSTEP/")], processes: [r("Operating Systems: Three Easy Pieces", "https://pages.cs.wisc.edu/~remzi/OSTEP/")],
  parsing: [r("Crafting Interpreters", "https://craftinginterpreters.com/")], performance: [r("Linux performance, by Brendan Gregg", "https://www.brendangregg.com/linuxperf.html")], embedded: [r("Get started with an ESP32", "https://docs.espressif.com/projects/esp-idf/en/stable/esp32/get-started/")],
  electronics: [r("Learn Arduino", "https://docs.arduino.cc/learn/")], rtos: [r("FreeRTOS overview", "https://www.freertos.org/Documentation/00-Overview")], iot: [r("Learn Arduino", "https://docs.arduino.cc/learn/")],
  linux: [r("Bandit, a game in the terminal", "https://overthewire.org/wargames/bandit/"), r("The Linux Command Line", "https://linuxcommand.org/tlcl.php")], networking: [r("Practical Networking", "https://www.practicalnetworking.net/"), r("Beej's Guide to Network Programming", "https://beej.us/guide/bgnet/")],
  "windows-server": [r("Windows Server training, by Microsoft", `${ms}training/browse/?products=windows-server`)], docker: [r("Learn Docker", "https://docs.docker.com/learn/"), r("Play with Docker, in the browser", "https://labs.play-with-docker.com/")], containers: [r("Learn Docker", "https://docs.docker.com/learn/")],
  kubernetes: [r("Kubernetes tutorials", "https://kubernetes.io/docs/tutorials/"), r("kind, a cluster in your laptop", "https://kind.sigs.k8s.io/docs/user/quick-start/")], cloud: [r("AWS Skill Builder", "https://skillbuilder.aws/"), r("Azure training", `${ms}training/azure/`)], aws: [r("AWS Skill Builder", "https://skillbuilder.aws/")], azure: [r("Azure training", `${ms}training/azure/`)], gcp: [r("Google Skills", "https://www.skills.google/")],
  terraform: [r("Terraform tutorials", "https://developer.hashicorp.com/terraform/tutorials")], ansible: [r("Get started with Ansible", "https://docs.ansible.com/projects/ansible/latest/getting_started/index.html")], "ci-cd": [r("GitHub Actions quick start", "https://docs.github.com/en/actions/get-started/quickstart")],
  deployment: [r("Put FastAPI in Docker", "https://fastapi.tiangolo.com/deployment/docker/"), r("The Twelve-Factor App", "https://12factor.net/")], monitoring: [r("OpenTelemetry, get started", "https://opentelemetry.io/docs/getting-started/"), r("First steps with Prometheus", "https://prometheus.io/docs/introduction/first_steps/")], automation: [r("n8n documentation", "https://docs.n8n.io/"), r("Automate the Boring Stuff with Python", "https://automatetheboringstuff.com/")],
  "web-security": [r("Web Security Academy, with labs", "https://portswigger.net/web-security"), r("Top 10 risks of AI apps, by OWASP", "https://genai.owasp.org/llm-top-10/")], cryptography: [r("CryptoHack, learn by breaking codes", "https://cryptohack.org/")],
  git: [r("Learn Git Branching", "https://learngitbranching.js.org/"), r("Pro Git", "https://git-scm.com/book/en/v2")], testing: [r("Testing guide, by Martin Fowler", "https://martinfowler.com/testing/"), r("Tests with a real database", "https://testcontainers.com/guides/")], "test-automation": [r("Playwright: first test", "https://playwright.dev/docs/intro")], agile: [r("The Scrum Guide", "https://scrumguides.org/scrum-guide.html")],
  erp: [r("Odoo eLearning", "https://www.odoo.com/slides"), r("SAP Learning", "https://learning.sap.com/")], sap: [r("SAP Learning", "https://learning.sap.com/")], salesforce: [r("Trailhead", "https://trailhead.salesforce.com/")], odoo: [r("Odoo eLearning", "https://www.odoo.com/slides")], servicenow: [r("ServiceNow University, needs an account", "https://learning.servicenow.com/")],
};
/** At most two places to start with. Empty for a skill a student typed themselves. */
export const resourcesFor = (skill: string): readonly Resource[] => sites[skill] ?? [];

export type Book = { title: string; by: string; skills: string[]; free?: string };
const books: readonly Book[] = [
  { title: "Designing Data-Intensive Applications", by: "Martin Kleppmann", skills: ["data-modeling", "microservices", "data-pipelines", "redis", "mongodb"] },
  { title: "SQL Performance Explained", by: "Markus Winand", skills: ["sql", "database-queries"], free: "https://use-the-index-luke.com/" },
  { title: "Eloquent JavaScript", by: "Marijn Haverbeke", skills: ["javascript", "typescript", "nodejs", "html"], free: "https://eloquentjavascript.net/" },
  { title: "The C Programming Language", by: "Brian Kernighan and Dennis Ritchie", skills: ["c", "memory-management"] },
  { title: "A Tour of C++", by: "Bjarne Stroustrup", skills: ["cpp"] },
  { title: "Operating Systems: Three Easy Pieces", by: "Remzi and Andrea Arpaci-Dusseau", skills: ["processes", "concurrency", "performance"], free: "https://pages.cs.wisc.edu/~remzi/OSTEP/" },
  { title: "Crafting Interpreters", by: "Robert Nystrom", skills: ["parsing"], free: "https://craftinginterpreters.com/" },
  { title: "Game Programming Patterns", by: "Robert Nystrom", skills: ["game-engines", "computer-graphics"], free: "https://gameprogrammingpatterns.com/contents.html" },
  { title: "Making Embedded Systems", by: "Elecia White", skills: ["embedded", "rtos", "electronics", "iot"] },
  { title: "The Linux Command Line", by: "William Shotts", skills: ["linux", "bash"], free: "https://linuxcommand.org/tlcl.php" },
  { title: "Computer Networking: A Top-Down Approach", by: "James Kurose and Keith Ross", skills: ["networking", "http"] },
  { title: "Site Reliability Engineering", by: "Google", skills: ["monitoring", "deployment"], free: "https://sre.google/books/" },
  { title: "The Phoenix Project", by: "Gene Kim, Kevin Behr and George Spafford", skills: ["ci-cd", "agile"] },
  { title: "Docker Deep Dive", by: "Nigel Poulton", skills: ["docker", "containers", "kubernetes"] },
  { title: "Terraform: Up & Running", by: "Yevgeniy Brikman", skills: ["terraform", "cloud", "aws"] },
  { title: "The Web Application Hacker's Handbook", by: "Dafydd Stuttard and Marcus Pinto", skills: ["web-security", "auth"] },
  { title: "Serious Cryptography", by: "Jean-Philippe Aumasson", skills: ["cryptography"] },
  { title: "Automate the Boring Stuff with Python", by: "Al Sweigart", skills: ["python", "automation", "excel"], free: "https://automatetheboringstuff.com/" },
  { title: "OpenIntro Statistics", by: "David Diez, Mine Çetinkaya-Rundel and Christopher Barr", skills: ["statistics", "data-analysis"], free: "https://www.openintro.org/book/os/" },
  { title: "Storytelling with Data", by: "Cole Nussbaumer Knaflic", skills: ["data-visualization", "power-bi", "tableau"] },
  { title: "Hands-On Machine Learning", by: "Aurélien Géron", skills: ["machine-learning", "deep-learning", "computer-vision"] },
  { title: "AI Engineering", by: "Chip Huyen", skills: ["ai-agents", "vector-search", "nlp"] },
  { title: "Effective Java", by: "Joshua Bloch", skills: ["java"] },
  { title: "Don't Make Me Think", by: "Steve Krug", skills: ["ui-design", "ui-components", "forms", "accessibility"] },
  { title: "Lessons Learned in Software Testing", by: "Cem Kaner, James Bach and Bret Pettichord", skills: ["testing", "test-automation", "ui-testing"] },
  { title: "Pro Git", by: "Scott Chacon and Ben Straub", skills: ["git"], free: "https://git-scm.com/book/en/v2" },
];
export const bookFor = (skill: string): Book | null => books.find((book) => book.skills.includes(skill)) ?? null;
/** The books that cover most of a role's skills, each once. */
export const booksFor = (skills: readonly string[], max = 3): Book[] => [...new Set(skills.flatMap((skill) => bookFor(skill) ?? []))].slice(0, max);

/** `proof`: what to show at the end, so a project is a result and not a copy of a tutorial. `start`: one place to begin. */
export type ProjectIdea = { title: string; what: string; proof: string; start: Resource; skills: string[] };
const p = (title: string, what: string, proof: string, start: Resource, skills: string): ProjectIdea => ({ title, what, proof, start, skills: skills.split(" ") });
/** Two per role, close to what teams build at the end of 2026. Sources: `marketNow`. */
export const projectIdeas: Record<string, readonly [ProjectIdea, ProjectIdea]> = {
  backend: [
    p("Support inbox with AI triage", "An API receives customer messages. A model gives each one a type and a priority in a fixed format, and a person can correct it. Add accounts and roles.", "50 messages with the right answer, and how many the model gets right.", r("Promptfoo, to test AI answers", "https://www.promptfoo.dev/docs/intro/"), "rest-api api-endpoints sql database-queries auth testing nodejs java python"),
    p("Payments that never count twice", "Receive payment events from Stripe's test mode, even late or twice. Keep fast answers in a cache, and follow each request from start to end.", "The same event 100 times at once makes one payment, with a graph of the response time.", r("Stripe webhooks", "https://docs.stripe.com/webhooks"), "http redis docker sql ci-cd microservices"),
  ],
  systems: [
    p("Run an AI model on your own machine", "Load a small open model with llama.cpp, answer several clients at once, and find what limits the speed.", "Words per second and memory used, before and after one change of yours.", r("llama.cpp", "https://github.com/ggml-org/llama.cpp"), "c cpp memory-management concurrency networking performance rust testing"),
    p("Log agent for servers", "A small program that follows log files live, survives their rotation, and sends them in a format every monitoring tool reads.", "1 GB of logs with no lost line, under 50 MB of memory.", r("OpenTelemetry, get started", "https://opentelemetry.io/docs/getting-started/"), "embedded parsing processes performance linux bash git"),
  ],
  devops: [
    p("From push to production", "Each push is tested, scanned for known holes, built and put online. A bad release goes back by itself.", "Break a release on purpose, and show how many seconds it took to recover.", r("Trivy, the security scanner", "https://trivy.dev/"), "docker ci-cd containers deployment cloud automation"),
    p("A cluster you can explain", "Describe a small Kubernetes cluster in files, keep it equal to what is on GitHub, and follow one request from start to end.", "Kill a machine, then show the alert, the cause and the fix on one page.", r("Argo CD, get started", "https://argo-cd.readthedocs.io/en/stable/getting_started/"), "linux networking monitoring ansible terraform bash python kubernetes"),
  ],
  frontend: [
    p("An AI chat people can trust", "The answer appears word by word, shows its sources, can be stopped, and works with a keyboard on a slow phone.", "A video of it when the network drops in the middle of an answer, and its Lighthouse scores.", r("AI SDK, open source", "https://ai-sdk.dev/docs/introduction"), "typescript react css accessibility ui-components client-state performance tailwind javascript html"),
    p("A long form that forgives", "A rental or visa request in several steps. It saves while you type, explains each mistake, and is tested in a real browser on each push.", "Five browser tests in GitHub Actions, and no serious accessibility error.", r("Playwright on each push", "https://playwright.dev/docs/ci-intro"), "forms ui-testing nextjs ui-design accessibility"),
  ],
  fullstack: [
    p("Ask your team's documents", "A team adds its PDFs and asks questions. Each answer names its page, and each team sees only its own files.", "40 questions with the right answer, and the score before and after one change.", r("LLM Zoomcamp, a free course", "https://github.com/DataTalksClub/llm-zoomcamp"), "typescript react rest-api sql api-endpoints database-queries auth testing ui-components"),
    p("Booking site with test payments", "Customers book and pay with Stripe's test cards, the owner manages the calendar, and each push puts it online.", "Two people book the last place in the same second, and only one gets it.", r("Stripe webhooks", "https://docs.stripe.com/webhooks"), "nextjs nodejs docker ci-cd css"),
  ],
  mobile: [
    p("Field reports without network", "A technician takes photos and notes offline. Everything syncs later, with nothing lost or doubled.", "Cut the network ten times during a sync, and show the same data on both sides.", r("Expo tutorial", "https://docs.expo.dev/tutorial/introduction/"), "mobile-apps client-state flutter android ios react-native kotlin swift performance git"),
    p("Scan a receipt", "The camera reads a receipt, a model fills the form, and the user corrects it before it is saved.", "30 receipts, and how many fields were right the first time.", r("AI in mobile apps, by Firebase", "https://firebase.google.com/docs/ai-logic"), "rest-api ui-components forms ui-testing deployment"),
  ],
  qa: [
    p("Test a feature that uses AI", "The answer changes each time. Write 40 cases with what must always be true, and score them on each push.", "A report that turns red the day the prompt gets worse.", r("Promptfoo, open source", "https://www.promptfoo.dev/docs/intro/"), "testing test-automation ui-testing forms typescript java python"),
    p("Quality gate for a real project", "Take an open project, add API, browser and load tests, and block a change when one fails.", "A link to the run, and one real bug you reported.", r("k6, for load tests", "https://grafana.com/docs/k6/latest/"), "git ci-cd api-endpoints automation performance sql docker agile"),
  ],
  validation: [
    p("Test bench with faults", "Simulate the messages of a car, the CAN bus. Send wrong, late and missing values, and check how the software reacts.", "A table with each requirement, its test and its result.", r("python-can", "https://python-can.readthedocs.io/en/stable/"), "embedded electronics testing python c cpp networking performance"),
    p("A test campaign that runs alone", "All tests run each night, compare with yesterday and write the report.", "Two reports in a row, with one failure found and explained.", r("Robot Framework", "https://robotframework.org/"), "test-automation automation data-analysis ci-cd matlab git linux"),
  ],
  embedded: [
    p("A sensor that spots a fault", "A board listens to a motor, runs a tiny AI model on the chip, and sends only the alerts.", "Memory used, battery life, and how many of 20 faults it found.", r("LiteRT, AI on small devices", "https://ai.google.dev/edge/litert"), "c embedded electronics memory-management iot networking testing cpp"),
    p("Firmware that updates safely", "On Zephyr, two tasks share one chip, and a new version arrives by network. A failed update goes back to the old one.", "Cut the power during an update: the board still starts.", r("Zephyr, get started", "https://docs.zephyrproject.org/latest/develop/getting_started/index.html"), "rtos concurrency performance linux git python matlab"),
  ],
  game: [
    p("One finished level, online", "Two players, one small level, a menu and an ending, published where anyone can play it.", "A public link, and what you changed after watching five people play.", r("Get started with Godot", "https://docs.godotengine.org/en/stable/getting_started/introduction/index.html"), "game-engines client-state dotnet git mobile-apps testing"),
    p("Enemies that learn", "Train a simple opponent, put it in your own scene, and keep 60 images a second.", "A video of the opponent after 10 minutes and after 2 hours of training.", r("Unity ML-Agents", "https://docs.unity3d.com/Packages/com.unity.ml-agents@latest"), "cpp computer-graphics performance memory-management parsing concurrency networking python ai-agents"),
  ],
  cloud: [
    p("A private AI service, all in code", "Terraform creates the network, an app that calls a model, its secrets and a spending limit. No key is written anywhere.", "Create and delete everything with one command, with the price of a month on one page.", r("Deploy without keys, by GitHub", "https://docs.github.com/en/actions/concepts/security/openid-connect"), "cloud terraform networking aws azure gcp automation python"),
    p("An app that survives a failure", "Two copies on Kubernetes that grow with the traffic. Remove one during a load test.", "The graph of errors while it happens, close to zero.", r("kind, a cluster in your laptop", "https://kind.sigs.k8s.io/docs/user/quick-start/"), "kubernetes linux containers docker deployment monitoring ci-cd"),
  ],
  network: [
    p("A company network in your laptop", "Two sites, a firewall, guest access and a VPN, built with Containerlab and kept in files like code.", "Cut the main link, and show the traffic taking the second one.", r("Containerlab, quick start", "https://containerlab.dev/quickstart/"), "networking linux web-security windows-server cryptography cloud aws"),
    p("Changes without typing on devices", "One file says how the network should be. A script applies it to ten devices and reports each difference.", "Change a device by hand: the script finds it and repairs it.", r("Netmiko, Python for network devices", "https://ktbyers.github.io/netmiko/"), "automation python monitoring bash ansible deployment terraform git"),
  ],
  "it-support": [
    p("A small company to support", "New employee, lost password, stolen laptop, wrong rights. Set up the accounts, solve each case and write the steps.", "Someone else solves a case with your page only.", r("Windows Server training, by Microsoft", "https://learn.microsoft.com/en-us/training/browse/?products=windows-server"), "windows-server linux networking auth web-security cloud azure erp"),
    p("First answer by AI, last word by you", "A request arrives, a model suggests an answer from your own guides, and a technician approves it.", "50 requests: how many suggestions were right, and the minutes saved.", r("n8n documentation", "https://docs.n8n.io/"), "servicenow monitoring automation sql bash excel"),
  ],
  sysadmin: [
    p("A server that comes back", "Accounts, updates, backups and only the rights each one needs. Then delete it, and restore it on another machine.", "A video of the restore, with the minutes it took.", r("restic, for backups", "https://restic.readthedocs.io/en/stable/"), "linux networking bash windows-server auth processes web-security sql"),
    p("Twenty servers, one command", "Ansible sets them all the same way, and a dashboard shows the one that differs.", "Rebuild one from nothing without connecting to it by hand.", r("Get started with Ansible", "https://docs.ansible.com/projects/ansible/latest/getting_started/index.html"), "monitoring automation ansible deployment docker cloud python"),
  ],
  "soc-analyst": [
    p("Your own security center", "Install Wazuh, attack your own machine with known techniques, and write the rules that see them.", "A table with each MITRE ATT&CK technique, seen or missed, and its rule.", r("Wazuh, quick start", "https://documentation.wazuh.com/current/quickstart.html"), "linux monitoring web-security elasticsearch auth bash windows-server"),
    p("Sort alerts with AI, and check it", "A script gathers what is known about an alert, and a model writes a first summary. Compare it with the real answer.", "30 public alerts, and where the model was wrong.", r("Sigma, shared detection rules", "https://sigmahq.io/docs/guide/getting-started.html"), "networking data-analysis python automation data-visualization cloud"),
  ],
  security: [
    p("Attack an AI assistant, then defend it", "Build a small one with a tool and private data. Trick it into leaking them, then close each hole.", "Each attack before and after, with the OWASP name of the risk.", r("Top 10 risks of AI apps, by OWASP", "https://genai.owasp.org/llm-top-10/"), "web-security http auth testing docker sql python"),
    p("Ship only what you trust", "In one of your apps, find secrets in the history, weak packages and a bad image. Then sign what you release.", "The scan before and after, and a release that refuses an unsigned image.", r("SLSA, safe software releases", "https://slsa.dev/"), "cryptography linux networking c bash automation monitoring cloud"),
  ],
  "data-analyst": [
    p("What tech jobs ask for in Morocco", "Take offers you are allowed to use, clean them, and show which skills grow and where.", "A public page with three findings a student can use.", r("DuckDB, SQL on your own files", "https://duckdb.org/docs/stable/"), "sql data-analysis data-visualization excel python power-bi tableau database-queries r"),
    p("Numbers a manager can question", "One clean model of the sales, a report that updates itself, and a chat that turns a question into SQL you can read.", "30 questions, and how many the chat answered right.", r("Power BI, get started", "https://learn.microsoft.com/en-us/power-bi/fundamentals/fabric-get-started"), "data-modeling automation statistics data-pipelines machine-learning power-bi"),
  ],
  "data-engineer": [
    p("A pipeline people can trust", "Each night, load public transport or weather data, test it, and stop when a rule fails.", "Break the source on purpose: the alert arrives and yesterday's data stays.", r("Data Engineering Zoomcamp, a free course", "https://github.com/DataTalksClub/data-engineering-zoomcamp"), "python data-pipelines sql airflow docker automation monitoring database-queries"),
    p("Data ready for AI", "Turn a million rows and a folder of PDFs into clean tables and searchable text. Update only what changed.", "The time and price of a full run, against a small one.", r("dbt guides", "https://docs.getdbt.com/guides"), "data-modeling spark cloud java mongodb deployment ci-cd"),
  ],
  "data-scientist": [
    p("A forecast someone would pay for", "Predict energy use, sales or delays from public data, against the simplest guess, without looking at the future.", "The error in money or hours, and when not to trust it.", r("Common mistakes, by scikit-learn", "https://scikit-learn.org/stable/common_pitfalls.html"), "python machine-learning statistics data-analysis data-modeling deep-learning spark git"),
    p("What do customers complain about?", "Group thousands of public reviews by topic with a language model, and check 200 by hand.", "How often you and the model agree, and one decision it would change.", r("LLM course, by Hugging Face", "https://huggingface.co/learn/llm-course/chapter1/1"), "data-visualization sql database-queries r power-bi nlp"),
  ],
  "ml-engineer": [
    p("A model in production", "An API serves it, each version is recorded, and you learn when the data changes.", "Release a worse model on purpose: your check stops it.", r("MLOps Zoomcamp, a free course", "https://github.com/DataTalksClub/mlops-zoomcamp"), "python machine-learning deployment docker testing performance cloud sql"),
    p("Teach a small open model one task", "Fine-tune a small model on text or images, and compare it with a large one.", "Quality, price and speed of both, on the same 200 examples.", r("TRL, to fine-tune open models", "https://huggingface.co/docs/trl/index"), "computer-vision deep-learning data-pipelines data-analysis statistics nlp ai-agents"),
  ],
  "ai-engineer": [
    p("Answers with proof", "Questions on 500 pages, such as a public law or a product manual. It names the page, and says when it doesn't know.", "100 questions with the right answer: one score for the search, one for the answers.", r("LLM Zoomcamp, a free course", "https://github.com/DataTalksClub/llm-zoomcamp"), "ai-agents vector-search python rest-api data-pipelines nlp sql typescript"),
    p("An agent that does one job well", "It reads a request, uses two or three tools, asks before it changes anything, and knows when to stop.", "30 tasks with success, cost and time for each, and what you changed after the failures.", r("MCP course, by Hugging Face", "https://huggingface.co/learn/mcp-course/unit0/introduction"), "testing api-endpoints git deployment docker machine-learning cloud"),
  ],
  "low-code": [
    p("Requests that handle themselves", "An employee writes in plain words, AI fills the form, the manager approves, and the tools update.", "20 requests, the minutes saved, and the ones a person had to fix.", r("n8n documentation", "https://docs.n8n.io/"), "automation forms servicenow data-modeling azure agile deployment"),
    p("Two tools that must agree", "Connect a customer list and a database through their APIs, handle the errors, and show the state on a dashboard.", "Stop one tool for an hour: nothing is lost.", r("How to design an API, by Microsoft", "https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design"), "rest-api api-endpoints database-queries sql javascript power-bi testing"),
  ],
  "business-apps": [
    p("An Odoo module for a real shop", "Talk with a shop owner, then add the one screen they miss, with its rights and its report.", "The owner's words, before and after.", r("Odoo developer tutorials", "https://www.odoo.com/documentation/19.0/developer/tutorials.html"), "erp odoo forms agile data-modeling sap salesforce servicenow"),
    p("Invoices in, entries out", "A model reads supplier invoices, checks them against the orders and prepares the entry. A person approves it.", "40 invoices: how many were right, and what blocked the others.", r("SAP Learning", "https://learning.sap.com/"), "rest-api sql database-queries testing automation java javascript"),
  ],
};
/** Where the market moves, each with the page that says it. Read on 24 December 2026. */
export const marketNow: readonly { fact: string; source: Resource }[] = [
  { fact: "Python is now the language most developers use: 65%.", source: r("JetBrains, 2026", "https://blog.jetbrains.com/research/2026/11/state-of-developer-ecosystem-2026/") },
  { fact: "Offers for AI engineers ask for Python (71%), language models (66%) and answers from documents, called RAG (40%).", source: r("3,449 offers, May 2026", "https://dev.to/gnana_6392e836fd500a957dc/ai-engineer-skills-companies-want-in-2026-3449-posting-analysis-5f9l") },
  { fact: "AI offers that mention agents went from under 1% to almost 19% in one year.", source: r("Stanford, quoted by KDnuggets", "https://www.kdnuggets.com/the-ai-skills-that-actually-show-up-in-job-postings-right-now") },
];
/** The idea that uses this skill, for this role first. */
export const projectFor = (skill: string, roleId?: string | null): ProjectIdea | null => (roleId && projectIdeas[roleId]?.find((idea) => idea.skills.includes(skill))) || Object.values(projectIdeas).flat().find((idea) => idea.skills.includes(skill)) || null;
export type Basic = { title: string; why: string; todo: string[]; links: Resource[] };
/** The smaller things inside the one "Learn" step, in the order that works here: proof first, then words, then paper, then tests. Never a score, never a requirement. */
export const basics: readonly Basic[] = [
  { title: "Put your work on GitHub", why: "Your own projects are what interviews asked about most in our student form.",
    todo: ["Pin your two best projects.", "In each README, say what it does, how to start it and which part is yours.", "Add a picture or a link that works."], links: [r("Make a README", "https://www.makeareadme.com/")] },
  { title: "Work the way a team works", why: "Students who got in had to learn code review, big old codebases and CI/CD on the job.",
    todo: ["Use branches and pull requests, even when you work alone.", "Fix one small thing in an open project you use."], links: [r("First Contributions", "https://firstcontributions.github.io/"), r("Good First Issue", "https://goodfirstissue.dev/")] },
  { title: "Explain it in French and in English", why: "Offers in Morocco often ask for both.",
    todo: ["Present one project in two minutes, once in each language: the problem, your part, one choice you made.", "Learn the work words of your skill in both languages."], links: [r("Apprendre le français, by TV5MONDE", "https://apprendre.tv5monde.com/fr"), r("BBC Learning English", "https://www.bbc.co.uk/learningenglish/english/")] },
  { title: "Write a one-page CV, then your LinkedIn", why: "People from your school find you on LinkedIn, and employers read the CV.",
    todo: ["Write the CV in the language of the offer.", "Put the project that fits the offer first.", "Use the same title, school and skills on LinkedIn."], links: [] },
  { title: "Practise the interview out loud", why: "What got students the yes was how they explained their work.",
    todo: ["Do one practice interview with a friend.", "Prepare one true story: a problem, what you did, what changed.", "Say where you used AI, and how you checked what it wrote."],
    links: [r("Pramp, with a partner", "https://www.pramp.com/"), r("Tech Interview Handbook", "https://www.techinterviewhandbook.org/")] },
];

// Coding tests: the eight ideas behind most of their problems, in the order to learn them. LeetCode lists each problem below as free (24 December 2026).
type Problem = readonly [title: string, slug: string];
export const problemUrl = (slug: string) => `https://leetcode.com/problems/${slug}/`;
/** `after`: the ideas each one builds on, always listed above it (UX-104). */
export const patterns: readonly { id: string; title: string; use: string; after: readonly string[]; problems: readonly Problem[] }[] = [
  { id: "hash-maps", title: "Lists and hash maps", after: [], use: "Find or count something in one pass.", problems: [["Two Sum", "two-sum"], ["Group Anagrams", "group-anagrams"]] },
  { id: "two-pointers", title: "Two pointers, sliding window", after: ["hash-maps"], use: "Walk a list or a text from two places.", problems: [["Valid Palindrome", "valid-palindrome"], ["Longest Substring", "longest-substring-without-repeating-characters"]] },
  { id: "stack", title: "Stack", after: [], use: "The last thing opened is the first closed.", problems: [["Valid Parentheses", "valid-parentheses"]] },
  { id: "binary-search", title: "Binary search", after: ["two-pointers"], use: "Cut a sorted list in half each time.", problems: [["Binary Search", "binary-search"]] },
  { id: "linked-lists", title: "Linked lists", after: ["hash-maps"], use: "Move links without losing one.", problems: [["Reverse a List", "reverse-linked-list"], ["LRU Cache", "lru-cache"]] },
  { id: "graphs", title: "Trees and graphs", after: ["stack"], use: "Visit everything once: folders, maps, networks.", problems: [["Tree Depth", "maximum-depth-of-binary-tree"], ["Number of Islands", "number-of-islands"]] },
  { id: "heap", title: "Heap", after: ["hash-maps", "graphs"], use: "Keep only the best few.", problems: [["Top K Frequent", "top-k-frequent-elements"]] },
  { id: "dynamic", title: "Dynamic programming", after: ["graphs"], use: "Solve the small case, then reuse it.", problems: [["Climbing Stairs", "climbing-stairs"]] },
];
export const practiceSites: readonly Resource[] = [r("NeetCode roadmap, with free videos", "https://neetcode.io/roadmap"), r("See algorithms move", "https://visualgo.net/en"), r("CodinGame", "https://www.codingame.com/start/")];
