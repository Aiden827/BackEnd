CREATE TABLE Units (
  unit_id SERIAL PRIMARY KEY,
  unitTitle VARCHAR(100)
);

CREATE TABLE Lessons (
  lesson_id SERIAL PRIMARY KEY,
  lessonTitle VARCHAR(100),
  unit_id INT REFERENCES Units(unit_id),
  description TEXT
);

CREATE TABLE Users (
  user_id SERIAL PRIMARY KEY,
  userName VARCHAR(30) UNIQUE NOT NULL,
  password VARCHAR NOT NULL,
  email VARCHAR UNIQUE NOT NULL,
  lighting FLOAT DEFAULT 1.0
);

CREATE TABLE Stats (
  user_id INT PRIMARY KEY REFERENCES Users(user_id),
  questionsDone INT DEFAULT 0,
  current_lesson_id INT REFERENCES Lessons(lesson_id),
  minutesToday INT DEFAULT 0,
  daysStreak INT DEFAULT 0
);

CREATE TABLE Friends (
  user_id INT REFERENCES Users(user_id),
  friend_id INT REFERENCES Users(user_id),
  dateAdded DATE DEFAULT CURRENT_DATE,
  status VARCHAR(10) DEFAULT 'pending',
  PRIMARY KEY (user_id, friend_id)
);

CREATE TABLE Questions (
  question_id SERIAL PRIMARY KEY,
  lesson_id INT REFERENCES Lessons(lesson_id),
  question_text TEXT,
  correct TEXT,
  correctReason TEXT,
  wrong1 TEXT,
  wrong1Reason TEXT,
  wrong2 TEXT,
  wrong2Reason TEXT,
  wrong3 TEXT,
  wrong3Reason TEXT
);

CREATE TABLE UserSettings (
  user_id INT PRIMARY KEY REFERENCES Users(user_id),
  notifications BOOL DEFAULT true,
  streakReminder BOOL DEFAULT true,
  showStreak BOOL DEFAULT true,
  showLesson BOOL DEFAULT true,
  showQsDone BOOL DEFAULT true,
  qsDoneGoal INT,
  minTdyGoal INT,
  lessonsGoal INT REFERENCES Lessons(lesson_id),
  daysStreakGoal INT
);

CREATE TABLE UserWrong (
  entry_id SERIAL PRIMARY KEY,
  user_id INT REFERENCES Users(user_id),
  question_id INT REFERENCES Questions(question_id),
  attempted_at TIMESTAMP DEFAULT NOW()
);