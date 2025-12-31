const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();

/* ================= MIDDLEWARE ================= */
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/* ================= CONFIG ================= */
const ADMIN_ID = "shanawar22";
const ADMIN_PASS = "9876";

/* ================= DATA ================= */
let loggedInUsers = new Set();

const movieFile = path.join(__dirname, "movies.json");

if (!fs.existsSync(movieFile)) {
  fs.writeFileSync(movieFile, JSON.stringify([]));
}

const getMovies = () => {
  try {
    return JSON.parse(fs.readFileSync(movieFile, "utf-8"));
  } catch {
    return [];
  }
};

const saveMovies = (movies) => {
  fs.writeFileSync(movieFile, JSON.stringify(movies, null, 2));
};

/* ================= ROUTES ================= */

// TEST ROUTE (IMPORTANT)
app.get("/test", (req, res) => {
  res.send("✅ SERVER IS WORKING");
});

/* ===== USER LOGIN ===== */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "login.html"));
});

app.post("/login", (req, res) => {
  const username = req.body.username?.trim();
  if (!username) return res.redirect("/");

  loggedInUsers.add(username);
  const movies = getMovies();

  const movieCards = movies.length
    ? movies.map((m, i) => `
      <div style="width:180px;margin:15px;display:inline-block;text-align:center">
        <img src="${m.thumbnail}" width="180" height="250"><br>
        <b>${m.title}</b><br>
        <a href="/watch/${i}">▶ Watch</a>
      </div>
    `).join("")
    : "<p>No movies uploaded</p>";

  res.send(`
    <h1>Welcome ${username}</h1>
    ${movieCards}
    <br><br>
    <a href="/logout/${username}">Logout</a>
  `);
});

app.get("/logout/:username", (req, res) => {
  loggedInUsers.delete(req.params.username);
  res.redirect("/");
});

/* ===== ADMIN ===== */
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin.html"));
});

app.post("/admin-login", (req, res) => {
  const { adminId, password } = req.body;

  if (adminId === ADMIN_ID && password === ADMIN_PASS) {
    return res.redirect("/dashboard?admin=true");
  }

  res.send("<h2>Invalid Admin Login</h2>");
});

app.get("/dashboard", (req, res) => {
  if (req.query.admin !== "true") {
    return res.send("<h2>Access Denied</h2>");
  }

  const movies = getMovies();

  const movieList = movies.length
    ? movies.map((m, i) => `
      <li>
        <img src="${m.thumbnail}" width="50">
        ${m.title}
        <a href="/delete/${i}?admin=true">❌</a>
      </li>
    `).join("")
    : "<li>No movies</li>";

  res.send(`
    <h1>Admin Dashboard</h1>
    <h3>Active Users: ${loggedInUsers.size}</h3>
    <ul>${[...loggedInUsers].map(u => `<li>${u}</li>`).join("")}</ul>
    <h3>Movies</h3>
    <ul>${movieList}</ul>
    <a href="/upload?admin=true">➕ Upload Movie</a>
  `);
});

app.get("/upload", (req, res) => {
  if (req.query.admin !== "true") {
    return res.send("<h2>Access Denied</h2>");
  }
  res.sendFile(path.join(__dirname, "views", "upload.html"));
});

app.post("/upload-movie", (req, res) => {
  const { title, embed, thumbnail } = req.body;
  if (!title || !embed || !thumbnail) {
    return res.redirect("/upload?admin=true");
  }

  const movies = getMovies();
  movies.push({ title, embed, thumbnail });
  saveMovies(movies);

  res.redirect("/dashboard?admin=true");
});

app.get("/watch/:index", (req, res) => {
  const movies = getMovies();
  const movie = movies[req.params.index];

  if (!movie) return res.send("<h2>Movie not found</h2>");

  res.send(`
    <h1>${movie.title}</h1>
    <iframe src="${movie.embed}" width="100%" height="500"></iframe>
    <br><a href="/">⬅ Back</a>
  `);
});

app.get("/delete/:index", (req, res) => {
  if (req.query.admin !== "true") {
    return res.send("<h2>Access Denied</h2>");
  }

  const movies = getMovies();
  movies.splice(req.params.index, 1);
  saveMovies(movies);

  res.redirect("/dashboard?admin=true");
});

/* ================= SERVER ================= */
const PORT = 3000;
app.listen(PORT, () => {
  console.log("✅ Server running on http://localhost:" + PORT);
});
