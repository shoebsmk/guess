## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend]
    B --> C[Express.js Backend API]
    C --> D[Supabase Client SDK]
    D --> E[Supabase Auth]
    D --> F[Supabase Database]
    D --> G[Supabase Storage]
    
    C --> H[Redis Client]
    H --> I[Redis Cache]
    
    C --> J[Stripe SDK]
    J --> K[Stripe Payments]
    
    L[Admin Browser] --> M[Admin Dashboard]
    M --> C
    
    subgraph "Frontend Layer"
        B
    end
    
    subgraph "Backend Layer"
        C
    end
    
    subgraph "Service Layer"
        E
        F
        G
        I
        K
    end
```

## 2. Technology Description

* **Frontend**: React\@18 + TypeScript\@5 + Tailwind CSS\@3 + Vite

* **Initialization Tool**: vite-init

* **Backend**: Node.js\@20 + Express.js\@4 + Supabase Client SDK

* **Database**: Supabase (PostgreSQL)

* **Caching**: Redis\@7 (for real-time leaderboards and game state)

* **Payments**: Stripe SDK

* **Authentication**: Supabase JWT with Express middleware

* **Deployment**: Vercel (frontend) + Railway/Render (backend) + Supabase (database)

## 3. Route Definitions

| Route                | Purpose                                     |
| -------------------- | ------------------------------------------- |
| /                    | Landing page with game preview and features |
| /auth/login          | User authentication page                    |
| /auth/signup         | User registration page                      |
| /auth/reset-password | Password recovery page                      |
| /dashboard           | Main user dashboard with daily challenge    |
| /challenge/\[id]     | Active challenge gameplay page              |
| /leaderboard         | Daily/weekly/all-time rankings              |
| /profile             | User profile and statistics                 |
| /achievements        | Achievement gallery and progress            |
| /subscription        | Premium subscription management             |
| /admin               | Admin dashboard overview                    |
| /admin/challenges    | Challenge management interface              |
| /admin/users         | User management interface                   |
| /admin/analytics     | Analytics and reporting dashboard           |

## 4. API Definitions

### 4.1 Authentication APIs

```
POST /api/auth/register
```

Request:

| Param Name | Param Type | isRequired | Description                 |
| ---------- | ---------- | ---------- | --------------------------- |
| email      | string     | true       | User email address          |
| password   | string     | true       | User password (min 8 chars) |
| username   | string     | true       | Unique username             |

Response:

| Param Name   | Param Type | Description                          |
| ------------ | ---------- | ------------------------------------ |
| user         | object     | User object with id, email, username |
| token        | string     | JWT access token                     |
| refreshToken | string     | JWT refresh token                    |

```
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    total_points INTEGER DEFAULT 0,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'premium', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Challenges table
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard')),
    time_limit INTEGER DEFAULT 30,
    is_daily BOOLEAN DEFAULT false,
    is_premium BOOLEAN DEFAULT false,
    challenge_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Questions table
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) DEFAULT 'multiple_choice',
    order_index INTEGER NOT NULL,
    points_value INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Answers table
CREATE TABLE answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    answer_text VARCHAR(255) NOT NULL,
    is_correct BOOLEAN DEFAULT false,
    order_index INTEGER NOT NULL
);

-- Challenge attempts table
CREATE TABLE challenge_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    completion_time INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User answers table
CREATE TABLE user_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID REFERENCES challenge_attempts(id) ON DELETE CASCADE,
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    selected_answer_id UUID REFERENCES answers(id),
    is_correct BOOLEAN NOT NULL,
    time_spent INTEGER DEFAULT 0
);

-- Achievements table
CREATE TABLE achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_url VARCHAR(255),
    points_reward INTEGER DEFAULT 0,
    criteria JSONB
);

-- User achievements table
CREATE TABLE user_achievements (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, achievement_id)
);

-- Subscriptions table
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    stripe_subscription_id VARCHAR(255) UNIQUE,
    status VARCHAR(50) NOT NULL,
    plan_type VARCHAR(50) NOT NULL,
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_challenges_daily ON challenges(challenge_date) WHERE is_daily = true;
CREATE INDEX idx_questions_challenge ON questions(challenge_id);
CREATE INDEX idx_answers_question ON answers(question_id);
CREATE INDEX idx_attempts_user ON challenge_attempts(user_id);
CREATE INDEX idx_attempts_challenge ON challenge_attempts(challenge_id);
CREATE INDEX idx_attempts_created ON challenge_attempts(created_at DESC);
CREATE INDEX idx_user_answers_attempt ON user_answers(attempt_id);

-- Grant permissions
GRANT SELECT ON ALL TABLES TO anon;
GRANT ALL PRIVILEGES ON ALL TABLES TO authenticated;

-- Grant backend service role access
GRANT ALL PRIVILEGES ON ALL TABLES TO service_role;

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Users can view all challenges but only attempt allowed ones
CREATE POLICY "Users can view challenges" ON challenges FOR SELECT USING (true);
CREATE POLICY "Users can create own attempts" ON challenge_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own attempts" ON challenge_attempts FOR SELECT USING (auth.uid() = user_id);

-- Subscription policies
CREATE POLICY "Users can view own subscription" ON subscriptions FOR SELECT USING (auth.uid() = user_id);
```

Request:

| Param Name | Param Type | isRequired | Description        |
| ---------- | ---------- | ---------- | ------------------ |
| email      | string     | true       | User email address |
| password   | string     | true       | User password      |

Response:

| Param Name   | Param Type | Description                          |
| ------------ | ---------- | ------------------------------------ |
| user         | object     | User object with id, email, username |
| token        | string     | JWT access token                     |
| refreshToken | string     | JWT refresh token                    |

```
POST /api/auth/logout
```

Headers: Authorization: Bearer {token}
Response: 200 OK

```
POST /api/auth/refresh
```

Request:

| Param Name   | Param Type | isRequired | Description       |
| ------------ | ---------- | ---------- | ----------------- |
| refreshToken | string     | true       | JWT refresh token |

Response:

| Param Name   | Param Type | Description           |
| ------------ | ---------- | --------------------- |
| token        | string     | New JWT access token  |
| refreshToken | string     | New JWT refresh token |

### 4.2 Challenge APIs

```
GET /api/challenges/daily
```

Headers: Authorization: Bearer {token}
Request: None (requires auth)

Response:

| Param Name  | Param Type | Description                                     |
| ----------- | ---------- | ----------------------------------------------- |
| challenge   | object     | Daily challenge with questions, timer, category |
| userAttempt | object     | Previous attempt status if exists               |

```
graph TD
    A[Client Requests] --> B[Express.js Routes]
    B --> C[Authentication Middleware]
    C --> D[Supabase Client]
    D --> E[Authentication Layer]
    D --> F[Database Layer]
    
    B --> G[Redis Client]
    G --> H[Cache Layer]
    
    B --> I[Business Logic Layer]
    I --> J[Scoring Engine]
    I --> K[Leaderboard Service]
    I --> L[Streak Calculator]
    I --> M[Payment Service]
    
    subgraph "Express.js Backend"
        B
        C
        I
    end
    
    subgraph "External Services"
        D
        G
    end
```

Request:

| Param Name     | Param Type | isRequired | Description                                                |
| -------------- | ---------- | ---------- | ---------------------------------------------------------- |
| challengeId    | string     | true       | Challenge identifier                                       |
| answers        | array      | true       | Array of answer objects with questionId and selectedAnswer |
| completionTime | number     | true       | Time taken to complete in seconds                          |

Response:

| Param Name     | Param Type | Description                     |
| -------------- | ---------- | ------------------------------- |
| score          | number     | Calculated score with bonuses   |
| correctAnswers | number     | Count of correct answers        |
| streakBonus    | number     | Streak multiplier applied       |
| speedBonus     | number     | Speed bonus points              |
| ranking        | object     | Current position in leaderboard |

### 4.3 Leaderboard APIs

```
GET /api/leaderboard/{period}
```

Request Parameters:

| Param Name | Param Type | Description                      |
| ---------- | ---------- | -------------------------------- |
| period     | string     | daily, weekly, or all-time       |
| limit      | number     | Number of results (default: 100) |

Response:

| Param Name | Param Type | Description                                 |
| ---------- | ---------- | ------------------------------------------- |
| rankings   | array      | Array of user rankings with score and stats |
| userRank   | object     | Current user's rank and score               |

### 4.4 User Profile APIs

```
GET /api/user/profile
```

Headers: Authorization: Bearer {token}
Request: None (requires auth)

Response:

| Param Name  | Param Type | Description                                         |
| ----------- | ---------- | --------------------------------------------------- |
| user        | object     | User profile with stats, achievements, subscription |
| streakData  | object     | Current streak information                          |
| totalPoints | number     | Loyalty points balance                              |
| gameHistory | array      | Recent game results                                 |

## 5. Server Architecture Diagram

```mermaid
graph TD
    A[Client Requests] --> B[Express.js Routes]
    B --> C[Authentication Middleware]
    C --> D[Supabase Client]
    D --> E[Authentication Layer]
    D --> F[Database Layer]
    
    B --> G[Redis Client]
    G --> H[Cache Layer]
    
    B --> I[Business Logic Layer]
    I --> J[Scoring Engine]
    I --> K[Leaderboard Service]
    I --> L[Streak Calculator]
    I --> M[Payment Service]
    
    subgraph "Express.js Backend"
        B
        C
        I
    end
    
    subgraph "External Services"
        D
        G
    end
```

### 5.1 Backend Dependencies

**Core Dependencies:**

* express\@4.18.2 - Web framework

* @supabase/supabase-js\@2.39.0 - Supabase client

* jsonwebtoken\@9.0.2 - JWT token handling

* bcrypt\@5.1.1 - Password hashing

* cors\@2.8.5 - CORS middleware

* helmet\@7.1.0 - Security headers

* express-rate-limit\@7.1.5 - Rate limiting

**Caching & Session:**

* redis\@4.6.10 - Redis client

* express-session\@1.17.3 - Session management

**Payment & External Services:**

* stripe\@14.7.0 - Payment processing

* axios\@1.6.2 - HTTP client for external APIs

### 5.2 Supabase Integration

**Authentication Flow:**

1. Express.js backend handles authentication requests
2. Supabase auth service validates credentials
3. Backend generates JWT tokens for session management
4. Frontend stores tokens in secure storage
5. All protected API calls include JWT in Authorization header

**Database Access:**

* Backend uses Supabase client with service role key for full database access

* Row Level Security (RLS) policies enforced at database level

* Application-level permissions managed through middleware

**JWT Middleware Example:**

```javascript
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.sendStatus(401);
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};
```

## 6. Data Model

### 6.1 Data Model Definition

```mermaid
erDiagram
    USERS ||--o{ CHALLENGE_ATTEMPTS : makes
    USERS ||--o{ ACHIEVEMENTS : earns
    USERS ||--o{ SUBSCRIPTIONS : has
    CHALLENGES ||--o{ QUESTIONS : contains
    CHALLENGES ||--o{ CHALLENGE_ATTEMPTS : receives
    QUESTIONS ||--o{ ANSWERS : has
    CHALLENGE_ATTEMPTS ||--o{ USER_ANSWERS : includes

    USERS {
        uuid id PK
        string email UK
        string username UK
        string password_hash
        integer total_points
        integer current_streak
        integer longest_streak
        string role
        timestamp created_at
        timestamp updated_at
    }
    
    CHALLENGES {
        uuid id PK
        string title
        string description
        string category
        string difficulty
        integer time_limit
        boolean is_daily
        boolean is_premium
        date challenge_date
        timestamp created_at
    }
    
    QUESTIONS {
        uuid id PK
        uuid challenge_id FK
        string question_text
        string question_type
        integer order_index
        integer points_value
        timestamp created_at
    }
    
    ANSWERS {
        uuid id PK
        uuid question_id FK
        string answer_text
        boolean is_correct
        integer order_index
    }
    
    CHALLENGE_ATTEMPTS {
        uuid id PK
        uuid user_id FK
        uuid challenge_id FK
        integer score
        integer correct_answers
        integer total_questions
        integer completion_time
        timestamp created_at
    }
    
    USER_ANSWERS {
        uuid id PK
        uuid attempt_id FK
        uuid question_id FK
        uuid selected_answer_id FK
        boolean is_correct
        integer time_spent
    }
    
    ACHIEVEMENTS {
        uuid id PK
        string name
        string description
        string icon_url
        integer points_reward
        json criteria
    }
    
    USER_ACHIEVEMENTS {
        uuid user_id FK
        uuid achievement_id FK
        timestamp earned_at
    }
    
    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        string stripe_subscription_id
        string status
        string plan_type
        timestamp current_period_start
        timestamp current_period_end
        timestamp created_at
    }
```

### 6.2 Data Definition Language

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    total_points INTEGER DEFAULT 0,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'premium', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Challenges table
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard')),
    time_limit INTEGER DEFAULT 30,
    is_daily BOOLEAN DEFAULT false,
    is_premium BOOLEAN DEFAULT false,
    challenge_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Questions table
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) DEFAULT 'multiple_choice',
    order_index INTEGER NOT NULL,
    points_value INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Answers table
CREATE TABLE answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    answer_text VARCHAR(255) NOT NULL,
    is_correct BOOLEAN DEFAULT false,
    order_index INTEGER NOT NULL
);

-- Challenge attempts table
CREATE TABLE challenge_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    completion_time INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User answers table
CREATE TABLE user_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID REFERENCES challenge_attempts(id) ON DELETE CASCADE,
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    selected_answer_id UUID REFERENCES answers(id),
    is_correct BOOLEAN NOT NULL,
    time_spent INTEGER DEFAULT 0
);

-- Achievements table
CREATE TABLE achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_url VARCHAR(255),
    points_reward INTEGER DEFAULT 0,
    criteria JSONB
);

-- User achievements table
CREATE TABLE user_achievements (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, achievement_id)
);

-- Subscriptions table
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    stripe_subscription_id VARCHAR(255) UNIQUE,
    status VARCHAR(50) NOT NULL,
    plan_type VARCHAR(50) NOT NULL,
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_challenges_daily ON challenges(challenge_date) WHERE is_daily = true;
CREATE INDEX idx_questions_challenge ON questions(challenge_id);
CREATE INDEX idx_answers_question ON answers(question_id);
CREATE INDEX idx_attempts_user ON challenge_attempts(user_id);
CREATE INDEX idx_attempts_challenge ON challenge_attempts(challenge_id);
CREATE INDEX idx_attempts_created ON challenge_attempts(created_at DESC);
CREATE INDEX idx_user_answers_attempt ON user_answers(attempt_id);

-- Grant permissions
GRANT SELECT ON ALL TABLES TO anon;
GRANT ALL PRIVILEGES ON ALL TABLES TO authenticated;

-- Grant backend service role access
GRANT ALL PRIVILEGES ON ALL TABLES TO service_role;

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Users can view all challenges but only attempt allowed ones
CREATE POLICY "Users can view challenges" ON challenges FOR SELECT USING (true);
CREATE POLICY "Users can create own attempts" ON challenge_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own attempts" ON challenge_attempts FOR SELECT USING (auth.uid() = user_id);

-- Subscription policies
CREATE POLICY "Users can view own subscription" ON subscriptions FOR SELECT USING (auth.uid() = user_id);
```

