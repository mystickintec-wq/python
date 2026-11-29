import type { ProjectCategory, ProjectLabItem } from '../types';
import { EXPANDED_PROJECT_LAB_ITEMS } from './pythonMiniProjects';

export const PROJECT_LAB_SOURCE_URL = 'https://github.com/practical-tutorials/project-based-learning';

export const PROJECT_CATEGORIES: { key: ProjectCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All Projects' },
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
  { key: 'automation', label: 'Automation' },
  { key: 'web', label: 'Web Development' },
  { key: 'data_science', label: 'Data Science' },
  { key: 'api', label: 'API' },
  { key: 'database', label: 'Database' },
  { key: 'portfolio', label: 'Portfolio' },
];

/**
 * Python Project Lab catalog inspired by verified Python entries in
 * https://github.com/practical-tutorials/project-based-learning (MIT License).
 * Original Code Quest interactive starter code, milestones, and unit tests are
 * clearly distinguished from the external reference tutorial attribution.
 */
export const BASE_PROJECT_LAB_ITEMS: ProjectLabItem[] = [
  {
    id: 'proj-cli-task-manager',
    slug: 'cli-task-manager',
    title: 'CLI Task & Study Queue Manager',
    summary:
      'Build an in-memory command-line task manager supporting task creation, priority tagging, completion toggles, and summary reporting.',
    category: 'beginner',
    difficulty: 'beginner',
    estimatedHours: 2,
    xpReward: 150,
    objectives: [
      'Design clean Python data structures for tasks with IDs, titles, and priorities',
      'Implement add, complete, and filter operations cleanly without side effects',
      'Generate formatted progress summaries',
    ],
    milestones: [
      { id: 'm1', title: 'Task Store Model', description: 'Initialize task storage and sequential IDs.' },
      { id: 'm2', title: 'Add & Complete Actions', description: 'Support adding tasks and marking them completed.' },
      { id: 'm3', title: 'Filter & Metrics', description: 'Filter pending tasks by priority and pass all tests.' },
    ],
    starterCode: `class TaskQueue:
    def __init__(self):
        self.tasks = []
        self._next_id = 1

    def add_task(self, title, priority="medium"):
        task = {
            "id": self._next_id,
            "title": title.strip(),
            "priority": priority,
            "done": False,
        }
        self._next_id += 1
        self.tasks.append(task)
        return task

    def complete_task(self, task_id):
        # Mark matching task done=True and return True; return False if not found
        pass

    def pending_tasks(self, priority=None):
        # Return list of incomplete tasks, optionally filtered by priority
        pass

q = TaskQueue()
q.add_task("Finish Day 10 loops", "high")
q.add_task("Practice dictionaries", "low")
print(len(q.tasks))`,
    hint: 'Loop through self.tasks in complete_task to match task["id"] == task_id. In pending_tasks, filter where not t["done"] and (priority is None or t["priority"] == priority).',
    testCases: [
      {
        id: 'p1_t1',
        name: 'Adds tasks with incrementing IDs',
        testCode: 'q = TaskQueue()\nt1 = q.add_task("A", "high")\nt2 = q.add_task("B", "low")\nassert t1["id"] == 1 and t2["id"] == 2',
      },
      {
        id: 'p1_t2',
        name: 'Completes tasks and filters pending items',
        testCode: 'q = TaskQueue()\nq.add_task("A", "high")\nq.add_task("B", "low")\nassert q.complete_task(1) is True\nassert len(q.pending_tasks()) == 1 and q.pending_tasks()[0]["title"] == "B"',
      },
      {
        id: 'p1_t3',
        name: 'Hidden priority filter & missing ID check',
        hidden: true,
        testCode: 'q = TaskQueue()\nq.add_task("X", "high")\nq.add_task("Y", "high")\nq.add_task("Z", "low")\nassert q.complete_task(99) is False and len(q.pending_tasks("high")) == 2',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Python Beginner CLI & Utility Projects Section',
      contentNote: 'Project structure, starter template, and unit tests are original Code Quest material referencing the MIT-licensed project index.',
    },
    published: true,
  },
  {
    id: 'proj-flask-web-router',
    slug: 'flask-style-web-router',
    title: 'Simple Web App Router (Flask Pattern)',
    summary:
      'Model how a Flask web application registers routes with decorators, dispatches HTTP requests, and handles 404 responses cleanly.',
    category: 'web',
    difficulty: 'intermediate',
    estimatedHours: 4,
    xpReward: 220,
    objectives: [
      'Implement a decorator-based URL route registry inspired by Flask',
      'Dispatch GET/POST requests and return structured status + body tuples',
      'Handle missing routes with a clean 404 JSON response',
    ],
    milestones: [
      { id: 'm1', title: 'Route Decorator', description: 'Register path + method handlers in a dictionary.' },
      { id: 'm2', title: 'Request Dispatcher', description: 'Dispatch incoming requests to the matching handler.' },
      { id: 'm3', title: 'Error Handling', description: 'Return 404 for unknown routes and pass automated checks.' },
    ],
    starterCode: `class MiniFlask:
    def __init__(self):
        self.routes = {}

    def route(self, path, method="GET"):
        def decorator(fn):
            self.routes[(method.upper(), path)] = fn
            return fn
        return decorator

    def dispatch(self, path, method="GET", payload=None):
        # Return (200, handler_result) if registered, else (404, {"error": "Not Found"})
        pass

app = MiniFlask()

@app.route("/health")
def health(payload=None):
    return {"status": "ok"}

print(app.dispatch("/health"))`,
    hint: 'Look up fn = self.routes.get((method.upper(), path)). If missing return (404, {"error": "Not Found"}), else return (200, fn(payload)).',
    testCases: [
      {
        id: 'p2_t1',
        name: 'Dispatches registered GET route with 200',
        testCode: 'assert app.dispatch("/health") == (200, {"status": "ok"})',
      },
      {
        id: 'p2_t2',
        name: 'Returns 404 for unknown route',
        testCode: 'assert app.dispatch("/unknown") == (404, {"error": "Not Found"})',
      },
      {
        id: 'p2_t3',
        name: 'Hidden POST route payload dispatch',
        hidden: true,
        testCode: 'a = MiniFlask()\n@a.route("/echo", method="POST")\ndef echo(p): return {"echo": p}\nassert a.dispatch("/echo", "post", "hi") == (200, {"echo": "hi"})',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Build A Simple Web App With Flask',
      contentNote: 'Browser-runnable mini-framework exercise authored originally for Code Quest, attributed to the Python Web Applications section.',
    },
    published: true,
  },
  {
    id: 'proj-rest-microservice-api',
    slug: 'rest-microservice-api',
    title: 'RESTful Microservice Controller',
    summary:
      'Design a clean RESTful Python microservice controller with CRUD endpoints, input validation, and pagination metadata.',
    category: 'api',
    difficulty: 'intermediate',
    estimatedHours: 4,
    xpReward: 240,
    objectives: [
      'Implement RESTful create, read, list, and delete resource operations',
      'Enforce strict payload validation before persisting records',
      'Return consistent API envelopes with status codes and pagination',
    ],
    milestones: [
      { id: 'm1', title: 'Resource Validation', description: 'Reject blank names with HTTP 400.' },
      { id: 'm2', title: 'CRUD Operations', description: 'Create, fetch, and delete records cleanly.' },
      { id: 'm3', title: 'Paginated Listing', description: 'Return slice + total count for page & limit.' },
    ],
    starterCode: `class MicroserviceAPI:
    def __init__(self):
        self._items = {}
        self._seq = 1

    def post_item(self, payload):
        name = str(payload.get("name", "")).strip() if isinstance(payload, dict) else ""
        if not name:
            return 400, {"error": "name is required"}
        item = {"id": self._seq, "name": name}
        self._items[self._seq] = item
        self._seq += 1
        return 201, item

    def get_item(self, item_id):
        # Return (200, item) or (404, {"error": "not found"})
        pass

    def list_items(self, page=1, limit=10):
        # Return (200, {"items": slice_list, "total": total_count})
        pass

api = MicroserviceAPI()
print(api.post_item({"name": "Python Service"}))`,
    hint: 'In list_items, convert list(self._items.values()), compute start = (page - 1) * limit, and slice [start:start + limit].',
    testCases: [
      {
        id: 'p3_t1',
        name: 'Validates payload and returns 201 / 400',
        testCode: 'svc = MicroserviceAPI()\nassert svc.post_item({})[0] == 400\nstatus, item = svc.post_item({"name": "Auth"})\nassert status == 201 and item["id"] == 1',
      },
      {
        id: 'p3_t2',
        name: 'Fetches existing item and handles 404',
        testCode: 'svc = MicroserviceAPI()\nsvc.post_item({"name": "Billing"})\nassert svc.get_item(1) == (200, {"id": 1, "name": "Billing"})\nassert svc.get_item(99)[0] == 404',
      },
      {
        id: 'p3_t3',
        name: 'Hidden pagination accuracy check',
        hidden: true,
        testCode: 'svc = MicroserviceAPI()\nfor i in range(5): svc.post_item({"name": f"S{i}"})\nst, body = svc.list_items(page=2, limit=2)\nassert st == 200 and body["total"] == 5 and [x["name"] for x in body["items"]] == ["S2", "S3"]',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Build a RESTful Microservice in Python',
      contentNote: 'Original interactive Python controller blueprint and test harness inspired by the referenced project tutorial.',
    },
    published: true,
  },
  {
    id: 'proj-linear-regression-scratch',
    slug: 'linear-regression-from-scratch',
    title: 'Linear Regression From Scratch (Pure Python)',
    summary:
      'Implement Ordinary Least Squares linear regression without scikit-learn to fit slope, intercept, and predict new values.',
    category: 'data_science',
    difficulty: 'intermediate',
    estimatedHours: 3,
    xpReward: 250,
    objectives: [
      'Compute sample means, covariance, and variance in pure Python',
      'Fit optimal slope (m) and intercept (b) parameters from training data',
      'Evaluate predictions and Mean Squared Error (MSE)',
    ],
    milestones: [
      { id: 'm1', title: 'Mean & Variance Math', description: 'Compute x_mean and y_mean cleanly.' },
      { id: 'm2', title: 'Fit Slope & Intercept', description: 'Derive m and b using Ordinary Least Squares.' },
      { id: 'm3', title: 'Predict Values', description: 'Implement predict(x) and verify accuracy.' },
    ],
    starterCode: `class SimpleLinearRegression:
    def __init__(self):
        self.slope = 0.0
        self.intercept = 0.0

    def fit(self, xs, ys):
        # Compute OLS slope m = sum((x-mx)*(y-my)) / sum((x-mx)**2) and b = my - m*mx
        pass

    def predict(self, x):
        return round(self.slope * x + self.intercept, 4)

model = SimpleLinearRegression()
model.fit([1, 2, 3, 4], [3, 5, 7, 9])
print(model.slope, model.intercept, model.predict(5))`,
    hint: 'mx = sum(xs)/len(xs), my = sum(ys)/len(ys). num = sum((x-mx)*(y-my) for x,y in zip(xs,ys)); den = sum((x-mx)**2 for x in xs).',
    testCases: [
      {
        id: 'p4_t1',
        name: 'Fits exact linear relationship y = 2x + 1',
        testCode: 'm = SimpleLinearRegression()\nm.fit([1, 2, 3, 4], [3, 5, 7, 9])\nassert round(m.slope, 2) == 2.0 and round(m.intercept, 2) == 1.0',
      },
      {
        id: 'p4_t2',
        name: 'Predicts unseen value accurately',
        testCode: 'm = SimpleLinearRegression()\nm.fit([1, 2, 3, 4], [3, 5, 7, 9])\nassert m.predict(10) == 21.0',
      },
      {
        id: 'p4_t3',
        name: 'Hidden negative slope dataset test',
        hidden: true,
        testCode: 'm = SimpleLinearRegression()\nm.fit([0, 2, 4], [10, 6, 2])\nassert round(m.slope, 2) == -2.0 and m.predict(5) == 0.0',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Write Linear Regression From Scratch in Python',
      contentNote: 'Original pure-Python educational lab and unit test suite referencing the Machine Learning section.',
    },
    published: true,
  },
  {
    id: 'proj-sentiment-analyzer',
    slug: 'sentiment-analysis-engine',
    title: 'Social Post Sentiment Analyzer',
    summary:
      'Build a lexicon-based text sentiment pipeline that cleans posts, removes punctuation, scores polarity, and classifies sentiment.',
    category: 'intermediate',
    difficulty: 'intermediate',
    estimatedHours: 2,
    xpReward: 180,
    objectives: [
      'Normalize social text by removing URLs, handles, and punctuation',
      'Score positive vs negative lexicon matches accurately',
      'Return structured sentiment labels and numeric polarity scores',
    ],
    milestones: [
      { id: 'm1', title: 'Text Cleaner', description: 'Strip punctuation and lowercase tokens.' },
      { id: 'm2', title: 'Polarity Scoring', description: 'Sum +1 for positive words and -1 for negative words.' },
      { id: 'm3', title: 'Batch Classification', description: 'Classify positive, neutral, and negative posts.' },
    ],
    starterCode: `import re

POSITIVE = {"great", "love", "awesome", "fast", "clean", "helpful", "excellent"}
NEGATIVE = {"bad", "slow", "broken", "hate", "bug", "terrible", "crash"}

def analyze_sentiment(text):
    # Return {"score": int, "label": "positive" | "negative" | "neutral"}
    pass

print(analyze_sentiment("I love how fast and clean Python is!"))`,
    hint: 'Extract words with re.findall(r"[a-z]+", text.lower()). Add +1 if w in POSITIVE, -1 if w in NEGATIVE.',
    testCases: [
      {
        id: 'p5_t1',
        name: 'Detects positive sentiment',
        testCode: 'assert analyze_sentiment("I love how fast and clean Python is!") == {"score": 3, "label": "positive"}',
      },
      {
        id: 'p5_t2',
        name: 'Detects negative sentiment',
        testCode: 'assert analyze_sentiment("Terrible crash and slow bug") == {"score": -4, "label": "negative"}',
      },
      {
        id: 'p5_t3',
        name: 'Hidden neutral balance test',
        hidden: true,
        testCode: 'assert analyze_sentiment("Great design but slow response") == {"score": 0, "label": "neutral"}',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Twitter Sentiment Analysis',
      contentNote: 'Original zero-dependency NLP pipeline authored for browser execution, referencing the Data Science section.',
    },
    published: true,
  },
  {
    id: 'proj-bot-command-router',
    slug: 'chat-bot-command-dispatcher',
    title: 'Automated Chat Bot Command Engine',
    summary:
      'Architect a modular bot command parser and dispatcher inspired by Telegram/Reddit bots with command arguments and rate limits.',
    category: 'automation',
    difficulty: 'intermediate',
    estimatedHours: 3,
    xpReward: 210,
    objectives: [
      'Parse slash commands like "/remind 10m Review loops" into command + arguments',
      'Dispatch commands to registered handlers with fallback help text',
      'Track per-user command counts cleanly',
    ],
    milestones: [
      { id: 'm1', title: 'Command Parser', description: 'Extract command name and argument list.' },
      { id: 'm2', title: 'Handler Execution', description: 'Invoke registered handlers with user & args.' },
      { id: 'm3', title: 'Usage Metrics', description: 'Count commands per user and handle unknown commands.' },
    ],
    starterCode: `class BotEngine:
    def __init__(self):
        self.handlers = {}
        self.user_counts = {}

    def register(self, command, fn):
        self.handlers[command.lstrip("/").lower()] = fn

    def handle_message(self, user_id, message):
        # If message starts with "/", parse command & args, update user_counts, invoke handler
        # Return "Unknown command" if not registered, or None if not a command
        pass

bot = BotEngine()
bot.register("ping", lambda user, args: f"pong {user}")
print(bot.handle_message("ada", "/ping"))`,
    hint: 'Strip message; if not starting with "/", return None. Split parts = msg[1:].split(); cmd = parts[0].lower(); args = parts[1:].',
    testCases: [
      {
        id: 'p6_t1',
        name: 'Executes registered command with args',
        testCode: 'b = BotEngine()\nb.register("echo", lambda u, a: " ".join(a))\nassert b.handle_message("u1", "/echo hello quest") == "hello quest"',
      },
      {
        id: 'p6_t2',
        name: 'Ignores normal chat and flags unknown commands',
        testCode: 'b = BotEngine()\nassert b.handle_message("u1", "just chatting") is None\nassert b.handle_message("u1", "/missing") == "Unknown command"',
      },
      {
        id: 'p6_t3',
        name: 'Hidden per-user count tracking check',
        hidden: true,
        testCode: 'b = BotEngine()\nb.register("hi", lambda u, a: "ok")\nb.handle_message("ada", "/hi")\nb.handle_message("ada", "/hi")\nassert b.user_counts.get("ada") == 2',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Create a Telegram Bot Using Python / Build a Reddit Bot',
      contentNote: 'Original bot engine kata created for Code Quest referencing the Python Bots section.',
    },
    published: true,
  },
  {
    id: 'proj-sqlite-query-repository',
    slug: 'sqlite-inventory-database',
    title: 'SQLite Database Repository (Pure Python sqlite3)',
    summary:
      'Use Python’s built-in sqlite3 module inside Pyodide to create relational tables, run parameterized inserts, and execute aggregate queries.',
    category: 'database',
    difficulty: 'intermediate',
    estimatedHours: 3,
    xpReward: 240,
    objectives: [
      'Create normalized SQLite tables using Python’s standard sqlite3 library',
      'Use parameterized SQL statements to prevent SQL injection',
      'Run grouped aggregate queries and return structured dicts',
    ],
    milestones: [
      { id: 'm1', title: 'Schema Creation', description: 'Create courses table in an in-memory SQLite DB.' },
      { id: 'm2', title: 'Parameterized Insert', description: 'Insert rows using ? placeholders safely.' },
      { id: 'm3', title: 'Aggregate Query', description: 'Query total XP grouped by category.' },
    ],
    starterCode: `import sqlite3

def build_course_totals(rows):
    # rows is a list of (title, category, xp) tuples
    # Create an in-memory sqlite3 DB, insert safely with ?, and return {category: total_xp}
    conn = sqlite3.connect(":memory:")
    cur = conn.cursor()
    cur.execute("CREATE TABLE courses (title TEXT, category TEXT, xp INTEGER)")
    # Insert rows and aggregate GROUP BY category
    pass

print(build_course_totals([("Flask 101", "web", 120), ("FastAPI", "web", 180), ("Pandas", "data", 200)]))`,
    hint: 'Use cur.executemany("INSERT INTO courses VALUES (?, ?, ?)", rows) then SELECT category, SUM(xp) FROM courses GROUP BY category.',
    testCases: [
      {
        id: 'p7_t1',
        name: 'Aggregates XP totals per category using sqlite3',
        testCode: 'assert build_course_totals([("Flask 101", "web", 120), ("FastAPI", "web", 180), ("Pandas", "data", 200)]) == {"web": 300, "data": 200}',
      },
      {
        id: 'p7_t2',
        name: 'Handles empty rows list cleanly',
        testCode: 'assert build_course_totals([]) == {}',
      },
      {
        id: 'p7_t3',
        name: 'Hidden SQL-injection-safe string handling',
        hidden: true,
        testCode: 'assert build_course_totals([("O\'Reilly; DROP TABLE courses;--", "books", 50)]) == {"books": 50}',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Python Web & Database Applications Reference',
      contentNote: 'Original sqlite3 repository exercise authored for Code Quest’s Database track.',
    },
    published: true,
  },
  {
    id: 'proj-neural-perceptron',
    slug: 'neural-network-perceptron-scratch',
    title: 'Perceptron Neural Unit From Scratch',
    summary:
      'Implement a binary perceptron neuron with weights, bias, step activation, and gradient weight updates in pure Python.',
    category: 'advanced',
    difficulty: 'advanced',
    estimatedHours: 5,
    xpReward: 320,
    objectives: [
      'Implement dot-product forward pass with step activation function',
      'Train weights across epochs using the perceptron learning rule',
      'Verify the trained neuron learns the logical AND gate accurately',
    ],
    milestones: [
      { id: 'm1', title: 'Forward Pass', description: 'Compute dot(weights, inputs) + bias >= 0.' },
      { id: 'm2', title: 'Training Loop', description: 'Adjust weights and bias on prediction error.' },
      { id: 'm3', title: 'AND Gate Convergence', description: 'Converge to 100% accuracy on AND truth table.' },
    ],
    starterCode: `class Perceptron:
    def __init__(self, n_features, lr=0.1):
        self.weights = [0.0] * n_features
        self.bias = 0.0
        self.lr = lr

    def predict(self, x):
        # Return 1 if sum(w*xi) + bias >= 0 else 0
        pass

    def fit(self, X, y, epochs=20):
        # Update weights and bias using error = target - pred
        pass

p = Perceptron(2, lr=0.1)
X = [[0, 0], [0, 1], [1, 0], [1, 1]]
y = [0, 0, 0, 1]
p.fit(X, y, epochs=25)
print([p.predict(row) for row in X])`,
    hint: 'In predict: total = sum(w * xi for w, xi in zip(self.weights, x)) + self.bias; return 1 if total >= 0 else 0. In fit: err = target - pred; self.weights[i] += self.lr * err * xi; self.bias += self.lr * err.',
    testCases: [
      {
        id: 'p8_t1',
        name: 'Learns logical AND gate',
        testCode: 'p = Perceptron(2, lr=0.1)\nX = [[0,0],[0,1],[1,0],[1,1]]\np.fit(X, [0,0,0,1], epochs=25)\nassert [p.predict(r) for r in X] == [0, 0, 0, 1]',
      },
      {
        id: 'p8_t2',
        name: 'Learns logical OR gate',
        testCode: 'p = Perceptron(2, lr=0.1)\nX = [[0,0],[0,1],[1,0],[1,1]]\np.fit(X, [0,1,1,1], epochs=25)\nassert [p.predict(r) for r in X] == [0, 1, 1, 1]',
      },
      {
        id: 'p8_t3',
        name: 'Hidden 3-feature linear separator check',
        hidden: true,
        testCode: 'p = Perceptron(3, lr=0.1)\nX = [[0,0,0],[1,0,0],[0,1,0],[1,1,1]]\np.fit(X, [0,0,0,1], epochs=30)\nassert p.predict([1,1,1]) == 1 and p.predict([0,0,0]) == 0',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Build Your Own Neural Net from Scratch in Python',
      contentNote: 'Original interactive perceptron lab and unit tests referencing the Machine Learning section.',
    },
    published: true,
  },
  {
    id: 'proj-portfolio-recommender',
    slug: 'portfolio-item-recommender',
    title: 'Portfolio Capstone: Cosine Similarity Recommender',
    summary:
      'Build a showcase-ready recommendation engine using cosine similarity on user preference vectors to rank top personalized items.',
    category: 'portfolio',
    difficulty: 'advanced',
    estimatedHours: 5,
    xpReward: 350,
    objectives: [
      'Implement vector dot product, Euclidean magnitude, and cosine similarity',
      'Rank candidate items cleanly while excluding already-seen items',
      'Handle zero-magnitude vectors safely without ZeroDivisionError',
    ],
    milestones: [
      { id: 'm1', title: 'Cosine Similarity Math', description: 'Compute cosine similarity safely for any two vectors.' },
      { id: 'm2', title: 'Ranking Pipeline', description: 'Rank unseen candidates descending by similarity.' },
      { id: 'm3', title: 'Portfolio Polish', description: 'Pass all unit tests and attach your GitHub repository link.' },
    ],
    starterCode: `import math

def cosine_similarity(vec_a, vec_b):
    # Return dot(a, b) / (norm(a) * norm(b)), or 0.0 if either norm is 0
    pass

def recommend_top(user_vec, catalog, top_k=2):
    # catalog is list of {"title": str, "vector": list[float]}
    # Return list of top_k titles sorted by descending cosine similarity
    pass

catalog = [
    {"title": "Python ML", "vector": [1, 1, 0]},
    {"title": "Web CSS", "vector": [0, 0, 1]},
    {"title": "Data Science", "vector": [1, 0.8, 0.1]},
]
print(recommend_top([1, 1, 0], catalog, top_k=2))`,
    hint: 'dot = sum(a*b for a,b in zip(vec_a, vec_b)); mag_a = math.sqrt(sum(a*a for a in vec_a)); mag_b = math.sqrt(sum(b*b for b in vec_b)).',
    testCases: [
      {
        id: 'p9_t1',
        name: 'Cosine similarity of identical vectors is 1.0',
        testCode: 'assert round(cosine_similarity([1, 2, 3], [1, 2, 3]), 4) == 1.0',
      },
      {
        id: 'p9_t2',
        name: 'Zero vector safely returns 0.0',
        testCode: 'assert cosine_similarity([0, 0], [1, 2]) == 0.0',
      },
      {
        id: 'p9_t3',
        name: 'Hidden recommendation ordering check',
        hidden: true,
        testCode: 'c = [{"title":"A","vector":[0,1]},{"title":"B","vector":[1,0]},{"title":"C","vector":[0.9,0.2]}]\nassert recommend_top([1,0], c, 2) == ["B", "C"]',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: `${PROJECT_LAB_SOURCE_URL}#python`,
      license: 'MIT License',
      referenceTitle: 'Recommendation Systems',
      contentNote: 'Original portfolio-grade Python implementation and test harness referencing the Data Science & ML catalog.',
    },
    published: true,
  },
];

export const ALL_PROJECT_LAB_ITEMS: ProjectLabItem[] = [
  ...BASE_PROJECT_LAB_ITEMS,
  ...EXPANDED_PROJECT_LAB_ITEMS,
];

