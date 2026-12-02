/**
 * Built-in skill dictionary used for deterministic keyword matching (no AI / embeddings).
 * Entry format: 'Display Name|alias|alias...'  — matching is case-insensitive.
 * Add a line to teach the engine a new skill; nothing else changes.
 * Avoid ambiguous aliases ("go", "r", "express", "spring" alone is OK because of context-free tech JDs).
 */
const TECH: string[] = [
  // Languages
  'Java', 'JavaScript|js|ecmascript|es6', 'TypeScript|ts', 'Python', 'C++|cpp', 'C#|csharp|c sharp', 'C language|c programming',
  'Golang|go lang|go programming', 'Kotlin', 'Swift', 'PHP', 'Ruby', 'Rust', 'Scala', 'Dart', 'MATLAB',
  'R programming|r language', 'Perl', 'Bash|shell scripting|shell script', 'PowerShell', 'SQL', 'PL/SQL|plsql',
  'HTML|html5', 'CSS|css3', 'SASS|scss',
  // Frontend
  'React|react.js|reactjs|react js', 'Angular|angularjs|angular.js', 'Vue.js|vue|vuejs|vue js', 'Next.js|nextjs|next js',
  'Nuxt.js|nuxt', 'Redux|redux toolkit', 'Tailwind CSS|tailwind|tailwindcss', 'Bootstrap', 'Material UI|mui', 'jQuery',
  'Webpack', 'Vite', 'Svelte', 'Responsive Design|responsive web design', 'Figma',
  // Backend
  'Node.js|node|nodejs|node js', 'Express.js|expressjs|express js', 'NestJS|nest.js|nest js', 'Spring Boot|springboot',
  'Spring Framework|spring mvc|spring core', 'Hibernate', 'JPA|java persistence api', 'Django', 'Flask', 'FastAPI', 'Laravel',
  'Ruby on Rails|rails', 'ASP.NET|asp.net core|asp.net mvc', '.NET|dotnet|.net core|.net framework', 'GraphQL',
  'REST API|rest apis|restful api|restful apis|restful services|rest services|restful|rest web services',
  'gRPC', 'WebSocket|websockets', 'Microservices|microservice|micro-services', 'JWT|json web token|json web tokens',
  'OAuth|oauth2|oauth 2.0', 'Maven', 'Gradle', 'Swagger|openapi', 'Kafka|apache kafka', 'RabbitMQ',
  // Databases
  'MySQL', 'PostgreSQL|postgres|psql', 'MongoDB|mongo', 'Redis', 'Oracle|oracle db|oracle database',
  'SQL Server|mssql|microsoft sql server', 'SQLite', 'DynamoDB', 'Cassandra', 'Elasticsearch|elastic search',
  'Firebase', 'Prisma', 'Sequelize', 'TypeORM', 'NoSQL|no-sql', 'Snowflake', 'Database Design|database modeling|database modelling',
  // Cloud / DevOps
  'AWS|amazon web services', 'EC2', 'S3|amazon s3', 'AWS Lambda|lambda', 'Azure|microsoft azure', 'GCP|google cloud|google cloud platform',
  'Docker', 'Kubernetes|k8s', 'Terraform', 'Ansible', 'Jenkins', 'CI/CD|ci cd|cicd|continuous integration|continuous delivery',
  'GitHub Actions', 'GitLab CI', 'Linux|unix', 'Nginx', 'DevOps', 'Serverless', 'Cloud Computing',
  // Tools / practices
  'Git', 'GitHub', 'GitLab', 'Bitbucket', 'Jira', 'Postman', 'Agile', 'Scrum', 'Kanban', 'TDD|test driven development|test-driven development',
  'Unit Testing|unit tests|unit test', 'Jest', 'JUnit', 'Mockito', 'Selenium', 'Cypress', 'Playwright', 'Pytest',
  'OOP|oops|object oriented programming|object-oriented programming|object oriented|object-oriented',
  'Data Structures|data structures and algorithms|dsa', 'Algorithms', 'Design Patterns', 'System Design',
  'SDLC|software development life cycle|software development lifecycle', 'Code Review|code reviews', 'Version Control',
  'Debugging', 'Performance Optimization|performance tuning',
  // Data / ML (as keywords only)
  'Machine Learning', 'Deep Learning', 'NLP|natural language processing', 'TensorFlow', 'PyTorch', 'scikit-learn|sklearn',
  'Pandas', 'NumPy', 'Data Analysis|data analytics', 'Power BI|powerbi', 'Tableau', 'Excel|microsoft excel|ms excel',
  'Apache Spark|pyspark', 'Hadoop', 'ETL', 'Data Science', 'Statistics', 'Computer Vision', 'Jupyter',
  // Mobile
  'Android', 'iOS', 'React Native', 'Flutter', 'Xcode',
  // Web fundamentals / tools
  'JSON', 'AJAX', 'DOM|dom manipulation', 'npm', 'VS Code|vscode|visual studio code',
  'DBMS|rdbms|database management system|database management systems|database management',
  'Authentication|authorization|authentication and authorization',
  // AI / data tooling
  'OpenAI API|openai', 'LLM|llms|large language model|large language models', 'Ollama', 'OCR', 'LangChain',
  'Data Visualization|data visualisation', 'Dashboards|dashboard development', 'Computer Networks|computer networking',
];

const SOFT: string[] = [
  'Communication|communication skills', 'Leadership', 'Problem Solving|problem-solving', 'Teamwork|team player|collaboration',
  'Time Management', 'Project Management',
];

export interface DictionaryEntry {
  name: string;
  terms: string[]; // lowercase, includes the canonical name
  kind: 'skill' | 'soft';
}

function build(lines: string[], kind: 'skill' | 'soft'): DictionaryEntry[] {
  return lines.map((line) => {
    const [name, ...aliases] = line.split('|');
    return { name, terms: [name.toLowerCase(), ...aliases.map((a) => a.toLowerCase())], kind };
  });
}

export const SKILL_DICTIONARY: DictionaryEntry[] = [...build(TECH, 'skill'), ...build(SOFT, 'soft')];
