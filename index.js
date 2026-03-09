import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import bcrypt from "bcryptjs";
import session from "express-session";

const app = express();
const port = 3000;
const saltRounds = 10;

app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));

app.use(
  session({
    secret: "quizsecret",
    resave: false,
    saveUninitialized: false,
  }),
);

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "world",
  password: "Chaiti@2005",
  port: 5432,
});

db.connect();

let currentQuestion = {};
let totalScore = 0;

async function getRandomQuestion() {
  const result = await db.query(
    "SELECT country, capital FROM capitals ORDER BY RANDOM() LIMIT 1",
  );

  currentQuestion = result.rows[0];
}


app.get("/", async (req, res) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }

  await getRandomQuestion();

  res.render("index.ejs", {
    question: currentQuestion,
    totalScore: totalScore,
  });
});

app.post("/submit", async (req, res) => {
  const answer = req.body.answer;
  let isCorrect = false;

  if (answer.toLowerCase() === currentQuestion.capital.toLowerCase()) {
    totalScore++;
    isCorrect = true;
  }

  if (!isCorrect) {
    await db.query("UPDATE users SET score = GREATEST(score,$1) WHERE id=$2", [
      totalScore,
      req.session.userId,
    ]);

    totalScore = 0;
  }

  await getRandomQuestion();

  res.render("index.ejs", {
    question: currentQuestion,
    totalScore: totalScore,
    wasCorrect: isCorrect,
  });
});

app.get("/leaderboard", async (req, res) => {
  const result = await db.query(
    "SELECT name, score FROM users ORDER BY score DESC LIMIT 10",
  );

  res.render("leaderboard.ejs", {
    players: result.rows,
  });
});

app.get("/login", (req, res) => {
  res.render("login.ejs");
});

app.get("/signup", (req, res) => {
  res.render("signup.ejs");
});

app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
 

  try {
    const checkUser = await db.query("SELECT * FROM users WHERE email=$1", [
      email,
    ]);

    if (checkUser.rows.length > 0) {
      return res.send("Email already registered. Please login.");
    }

    const hash = await bcrypt.hash(password, 10);

    const result = await db.query(
      "INSERT INTO users(name,email,password) VALUES($1,$2,$3) RETURNING *",
      [name, email, hash],
    );

    req.session.userId = result.rows[0].id;

    res.redirect("/");
  } catch (err) {
    console.log(err);
    res.send("Signup error");
  }
});
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  

  const result = await db.query("SELECT * FROM users WHERE email=$1", [email]);

  if (result.rows.length === 0) {
    return res.send("User not found");
  }

  const user = result.rows[0];

  const match = await bcrypt.compare(password, user.password);

  if (match) {
    req.session.userId = user.id;
    res.redirect("/");
  } else {
    res.send("Wrong password");
  }
});

app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
