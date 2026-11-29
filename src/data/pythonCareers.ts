import type { PythonCareerField } from '../types';

export const DEVELOPER_PORTFOLIOS_SOURCE_URL = 'https://github.com/emmabostian/developer-portfolios';

/**
 * Original educational guide explaining why Python matters across 10 real-world domains.
 * Portfolio showcase guidance references https://github.com/emmabostian/developer-portfolios.
 * Uses factual, verifiable descriptions without fabricated salary figures or invented statistics.
 */
export const PYTHON_CAREER_FIELDS: PythonCareerField[] = [
  {
    id: 'ai-ml',
    name: 'Artificial Intelligence & Machine Learning',
    tagline: 'Teach computers to recognize patterns, understand language, and make predictions.',
    whatItMeans:
      'Artificial intelligence and machine learning focus on building software that learns from data rather than following only hand-coded rules—powering recommendation systems, image recognition, speech tools, and modern language models.',
    howPythonIsUsed:
      'Python is the primary orchestration language for AI research and production pipelines. Its readable syntax lets engineers clean datasets, define neural architectures, train models on GPUs (via C++/CUDA backends), and evaluate predictions cleanly.',
    whatStudentsCanBuild: [
      'Spam and sentiment classifiers for text messages and reviews',
      'Movie, book, or course recommendation engines',
      'Handwritten digit or image classifiers',
      'Predictive models for housing prices, weather trends, or exam scores',
    ],
    libraries: ['PyTorch', 'TensorFlow', 'scikit-learn', 'NumPy', 'Hugging Face Transformers'],
    beginnerProjects: [
      'Linear Regression From Scratch (available in Code Quest Project Lab)',
      'Perceptron Neural Unit & Rule-Based Sentiment Analyzer',
    ],
    careerDirections: [
      'Machine Learning Engineer',
      'Applied AI Engineer',
      'NLP / Computer Vision Engineer',
      'MLOps Engineer',
    ],
    portfolioTip:
      'Document your dataset, evaluation metrics, and failure cases clearly in a project README—mirroring top ML developer portfolios in emmabostian/developer-portfolios.',
  },
  {
    id: 'web-dev',
    name: 'Web Development & Backend APIs',
    tagline: 'Power the servers, APIs, authentication, and databases behind modern websites.',
    whatItMeans:
      'Backend web development handles everything that happens behind the scenes when you log in, submit a form, or fetch data in a web or mobile app—routing requests, talking to databases, and enforcing security rules.',
    howPythonIsUsed:
      'Python web frameworks allow teams to build reliable web applications and JSON REST APIs quickly with clean routing, automated input validation, database ORMs, and comprehensive test suites.',
    whatStudentsCanBuild: [
      'Personal developer portfolios and content blogs',
      'RESTful APIs for mobile or React frontends',
      'URL shorteners, booking portals, and e-commerce backends',
      'Student management and course learning portals',
    ],
    libraries: ['Django', 'FastAPI', 'Flask', 'SQLAlchemy', 'Pydantic'],
    beginnerProjects: [
      'Mini Flask-Style Web App Router & REST Microservice Controller',
      'Personal Study Notes Web API with SQLite persistence',
    ],
    careerDirections: [
      'Backend Python Developer',
      'Full-Stack Web Engineer',
      'API Platform Engineer',
      'Django / FastAPI Specialist',
    ],
    portfolioTip:
      'Showcase live deployed API docs (like FastAPI Swagger UI), clean architecture diagrams, and automated test coverage on your portfolio site.',
  },
  {
    id: 'data-science',
    name: 'Data Science & Data Analytics',
    tagline: 'Turn messy spreadsheets and raw logs into clear charts and actionable decisions.',
    whatItMeans:
      'Data science and analytics combine programming, statistics, and domain reasoning to clean raw data, uncover trends, visualize findings, and guide real-world decisions in healthcare, climate, retail, and media.',
    howPythonIsUsed:
      'Analysts use Python notebooks and scripts to load CSV, JSON, and SQL datasets, filter missing values, compute grouped aggregations, and generate reproducible charts and interactive dashboards.',
    whatStudentsCanBuild: [
      'Personal expense and savings analytics dashboards',
      'Public climate, sports, or open-city dataset explorations',
      'Automated weekly CSV report generators',
      'Interactive Jupyter notebooks telling a data story',
    ],
    libraries: ['Pandas', 'NumPy', 'Matplotlib', 'Seaborn', 'Plotly', 'Jupyter'],
    beginnerProjects: [
      'JSON-to-CSV Data Converter (available in Python Mini Projects)',
      'Monthly Budget & Category Breakdown Analyzer',
    ],
    careerDirections: [
      'Data Analyst',
      'Data Scientist',
      'Business Intelligence Engineer',
      'Analytics Engineer',
    ],
    portfolioTip:
      'Lead each portfolio case study with the real question you answered and 2–3 clear visual charts rather than dumping raw notebook cells.',
  },
  {
    id: 'automation',
    name: 'Automation & Scripting',
    tagline: 'Eliminate repetitive computer chores with small, dependable Python scripts.',
    whatItMeans:
      'Automation uses software to perform recurring digital tasks—renaming hundreds of files, checking website uptime, formatting reports, sending scheduled reminders, or coordinating cloud infrastructure.',
    howPythonIsUsed:
      'Python’s "batteries-included" standard library (`os`, `pathlib`, `csv`, `re`, `subprocess`, `smtplib`) makes it ideal for writing cross-platform command-line utilities in a few dozen readable lines.',
    whatStudentsCanBuild: [
      'Automatic downloads folder organizer by file extension',
      'Bulk CSV/JSON cleaner and invoice formatter',
      'Chat bot command handlers and study reminders',
      'Automated backup and duplicate-file detectors',
    ],
    libraries: ['pathlib', 'shutil', 'Click', 'Typer', 'Playwright', 'Schedule'],
    beginnerProjects: [
      'Secure Password Policy Generator (Python Mini Projects)',
      'CLI Task & Study Queue Manager (Project Lab)',
    ],
    careerDirections: [
      'DevOps / Site Reliability Engineer (SRE)',
      'QA Automation Engineer',
      'Systems Administrator',
      'Platform & Tooling Engineer',
    ],
    portfolioTip:
      'Include clear "before vs. after" workflow descriptions and clean command-line usage examples so recruiters can test your tool in seconds.',
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity & Defensive Security',
    tagline: 'Analyze logs, audit configurations, and help protect systems responsibly.',
    whatItMeans:
      'Defensive cybersecurity focuses on identifying misconfigurations, analyzing suspicious network or log activity, automating security checks, and building safer software architectures.',
    howPythonIsUsed:
      'Security analysts write Python scripts to parse authentication logs, verify file integrity hashes (SHA-256), test input validation, audit dependency manifests, and automate incident-response triage.',
    whatStudentsCanBuild: [
      'Log file anomaly and failed-login summary analyzer',
      'Password strength and policy compliance checker',
      'File checksum verifier using `hashlib`',
      'Dependency auditor scanning `requirements.txt` files',
    ],
    libraries: ['hashlib', 'secrets', 'cryptography', 'Scapy', 'Paramiko'],
    beginnerProjects: [
      'SHA-256 Mini Blockchain Ledger (hashing & tamper detection)',
      'Secure Password Policy Validator & Generator',
    ],
    careerDirections: [
      'Security Operations (SOC) Analyst',
      'Application Security Engineer',
      'Threat Detection Engineer',
      'Cloud Security Engineer',
    ],
    portfolioTip:
      'Focus portfolio projects on ethical, defensive tooling (log parsers, secure config validators, cryptographic verifiers) with well-documented threat models.',
  },
  {
    id: 'scientific-computing',
    name: 'Scientific Computing & Engineering',
    tagline: 'Simulate physics, biology, chemistry, and mathematics with high-precision tools.',
    whatItMeans:
      'Scientific computing uses computational models to solve equations, process telescope or microscope imagery, simulate molecular or ecological systems, and verify laboratory experiments.',
    howPythonIsUsed:
      'Scientists pair Python’s expressive syntax with compiled numerical libraries (`SciPy`, `NumPy`, `SymPy`) to run fast matrix math, symbolic calculus, signal processing, and reproducible simulations.',
    whatStudentsCanBuild: [
      'Conway’s Game of Life cellular automaton simulator',
      'Projectile motion or pendulum physics plotter',
      'Symbolic algebra and unit-conversion calculators',
      'DNA sequence frequency and pattern analyzer',
    ],
    libraries: ['NumPy', 'SciPy', 'SymPy', 'Astropy', 'Biopython'],
    beginnerProjects: [
      "Conway's Game of Life Cellular Simulator (Project Lab)",
      'Statistical Summary & Vector Distance Calculator',
    ],
    careerDirections: [
      'Computational Scientist',
      'Bioinformatics Developer',
      'Simulation & Modeling Engineer',
      'Research Software Engineer (RSE)',
    ],
    portfolioTip:
      'Explain the underlying scientific model in plain language and include reproducible verification tests so peers can trust your calculations.',
  },
  {
    id: 'robotics-iot',
    name: 'Robotics & Internet of Things (IoT)',
    tagline: 'Read sensors, drive motors, and build smart connected hardware prototypes.',
    whatItMeans:
      'Robotics and IoT connect software to the physical world—reading temperature, light, or distance sensors and controlling LEDs, robotic arms, weather stations, and autonomous vehicles.',
    howPythonIsUsed:
      'Single-board computers like Raspberry Pi run full Python 3, while microcontrollers run MicroPython and CircuitPython—making hardware prototyping dramatically more approachable for beginners.',
    whatStudentsCanBuild: [
      'Simulated smart thermostat and sensor alert controller',
      'Raspberry Pi home weather station logger',
      'Grid-based robot pathfinding simulator in pure Python',
      'MQTT sensor telemetry collector',
    ],
    libraries: ['MicroPython', 'CircuitPython', 'gpiozero', 'ROS 2 (rclpy)', 'OpenCV'],
    beginnerProjects: [
      'Sensor Threshold Monitor & Alert State Machine',
      'Grid Robot Path & Obstacle Simulator',
    ],
    careerDirections: [
      'Robotics Software Engineer',
      'Embedded Prototyping Engineer',
      'IoT Systems Developer',
      'Computer Vision Robotics Engineer',
    ],
    portfolioTip:
      'Even without physical hardware, you can showcase clean sensor simulation code, state machines, and architecture diagrams on your portfolio.',
  },
  {
    id: 'game-dev',
    name: 'Game Development & Interactive Media',
    tagline: 'Bring interactive rules, physics loops, and 2D arcade games to life.',
    whatItMeans:
      'Game development combines state management, game loops, collision logic, audio, and player feedback to create engaging interactive experiences and educational simulations.',
    howPythonIsUsed:
      'Python is widely used for learning game programming, rapid game-jam prototyping, building 2D indie games (with Pygame, Arcade, or Pyxel), and scripting game tools and build pipelines.',
    whatStudentsCanBuild: [
      'Text adventure quests and branching interactive stories',
      'Tic-Tac-Toe with an unbeatable rule/minimax AI opponent',
      '2D retro pixel-art arcade games in Pyxel Web Code Maker',
      'Quiz games with scoreboards and streak multipliers',
    ],
    libraries: ['Pygame', 'Pyxel', 'Arcade', 'Pyglet'],
    beginnerProjects: [
      'Rock, Paper, Scissors Match Judge & Smart Number Guessing Game',
      'Tic-Tac-Toe Board & Smart AI Move Engine (Python Mini Projects)',
    ],
    careerDirections: [
      'Gameplay Prototype Programmer',
      'Game Tools & Pipeline Developer',
      'Interactive Simulation Developer',
      'Indie 2D Game Creator',
    ],
    portfolioTip:
      'Pair your game repository with a short GIF or playable browser link (such as Pyxel Web) and explain how your game state and AI logic work.',
  },
  {
    id: 'finance-business',
    name: 'Finance, Accounting & Business Operations',
    tagline: 'Model budgets, automate reconciliation, and analyze market or sales trends.',
    whatItMeans:
      'Finance and business teams rely on accurate numerical calculations, automated reporting, forecasting models, and clean auditing trails to manage budgets, inventory, and risk.',
    howPythonIsUsed:
      'Python replaces fragile manual spreadsheet formulas with version-controlled scripts that validate transactions, reconcile CSV exports, compute compound interest, and forecast cash flow.',
    whatStudentsCanBuild: [
      'Personal savings and compound-interest growth calculator',
      'Multi-currency invoice and expense tracker',
      'Sales CSV aggregator by product category and month',
      'Loan amortization schedule generator',
    ],
    libraries: ['Pandas', 'NumPy', 'decimal (built-in)', 'openpyxl', 'Statsmodels'],
    beginnerProjects: [
      'Personal Budget & Expense Categorizer (30-Day Beginner Roadmap)',
      'SQLite Inventory & Category Totals Repository (Project Lab)',
    ],
    careerDirections: [
      'Financial Data Analyst',
      'Quantitative Developer',
      'Business Operations Analyst',
      'FinTech Backend Engineer',
    ],
    portfolioTip:
      'Highlight precision and reliability—demonstrate proper rounding (`Decimal`), edge-case validation, and unit tests for financial calculations.',
  },
  {
    id: 'education-research',
    name: 'Education, Teaching & Academic Research',
    tagline: 'Build interactive lessons, grading helpers, and reproducible research tools.',
    whatItMeans:
      'Educators and researchers use software to explain complex concepts visually, analyze survey or classroom results, and publish reproducible notebooks that anyone can inspect and verify.',
    howPythonIsUsed:
      'Because Python reads almost like plain English, universities and high schools worldwide adopt it as a first programming language and as the backbone for open scientific publishing.',
    whatStudentsCanBuild: [
      'Interactive flashcard and spaced-repetition quiz engine',
      'Automated classroom gradebook and feedback summary tool',
      'Markdown study-note organizer and vocabulary counter',
      'Reproducible research analysis scripts',
    ],
    libraries: ['Jupyter', 'Streamlit', 'Matplotlib', 'sqlite3', 'pytest'],
    beginnerProjects: [
      'Leap Year & Age Milestone Calculator (Python Mini Projects)',
      'Personal Study Analytics Engine (Day 30 Capstone)',
    ],
    careerDirections: [
      'Curriculum Engineer & Coding Instructor',
      'Educational Technology (EdTech) Developer',
      'Academic Research Assistant',
      'Technical Writer & Developer Advocate',
    ],
    portfolioTip:
      'Developer portfolios listed in emmabostian/developer-portfolios stand out when they include clear technical writing—document what you learned while building each project.',
  },
];
