CREATE TABLE User {
  user_id int [primary key]
  userName varchar(30)
  password varchar
  email varchar
  lighting float /*TBD. This is for adjusting
   lighting of app to user environment*/
  
}

CREATE TABLE Stats {
  user_id int [primary key]
  questionsDone int
  lessonOn int /*[unit].[subunit]*/
  minutesToday int
  daysStreak int
}

CREATE TABLE Friends {
  user_id int 
  friend_id int /*might need to connect 
  to the friend's id on "user" table */
  dateAdded date

}

CREATE TABLE Questions {
  question_id int [primary key]
  lesson_id int
  question_text text
  correct text 
  correctReason text 
  wrong1 text
  wrong1Reason text 
  wrong2 text 
  wrong2Reason text
  wrong3 text
  wrong3Reason text 
  topic text
}

CREATE TABLE UserSettings {
  user_id int [primary key]
  notifications bool 
  streakReminder bool

  showStreak bool
  showLesson bool
  showQsDone bool

  qsDoneGoal int
  minTdyGoal int
  lessonsGoal int /*which lesson User wants to complete*/ 
  daysStreakGoal int
}

CREATE TABLE UserWrong {
  entry_id int [primary key]
  user_id int 
  question_id int
  topic varchar
}

CREATE TABLE Lessons {
  lesson_id int [primary key]
  lessonTitle varchar 
  unit_id int
  description text
}

CREATE TABLE Units {
  unit_id int [primary key]
  unitTitle varchar

}

Ref: User.user_id < Stats.user_id
Ref: User.user_id < Friends.user_id
Ref: User.user_id < UserSettings.user_id
Ref: Units.unit_id < Lessons.unit_id
Ref: Lessons.lesson_id < Questions.lesson_id
Ref: Lessons.lesson_id < Stats.lessonOn
Ref: Questions.question_id < UserWrong.question_id
Ref: User.user_id < Friends.friend_id
Ref: User.user_id < UserWrong.user_id
Ref: Questions.topic < UserWrong.topic
