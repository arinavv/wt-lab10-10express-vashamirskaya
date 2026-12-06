const express = require("express");
const pool = require("./db");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Express работает!");
});

app.get("/api/info", (req, res) => {
  res.json({
    application: "Web Technologies",
    technology: "Node.js + Express",
    database: "PostgreSQL",
  });
});

app.post("/api/test", (req, res) => {
  res.json({
    message: "Данные получены",
    data: req.body,
  });
});

app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка подключения к базе данных" });
  }
});

app.get("/api/accounts", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT "Id", "OwnerName", "Balance", "AccountType", "Description"
      FROM "Accounts"
      ORDER BY "Id"
    `);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка получения счетов",
    });
  }
});

app.get("/api/accounts/search", async (req, res) => {
  try {
    const ownerName = req.query.ownerName || "";

    const result = await pool.query(
      `
      SELECT "Id", "OwnerName", "Balance", "AccountType", "Description"
      FROM "Accounts"
      WHERE "OwnerName" ILIKE $1
      ORDER BY "Id"
      `,
      [`%${ownerName}%`],
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка поиска счетов",
    });
  }
});

app.get("/api/accounts/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const result = await pool.query(
      `
      SELECT "Id", "OwnerName", "Balance", "AccountType", "Description"
      FROM "Accounts"
      WHERE "Id" = $1
      `,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Счёт не найден",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка получения счёта",
    });
  }
});

app.post("/api/accounts", async (req, res) => {
  try {
    const { ownerName, balance, accountType, description } = req.body;

    if (
      !ownerName ||
      !accountType ||
      balance === undefined ||
      isNaN(Number(balance))
    ) {
      return res.status(400).json({
        error: "Некорректные данные счёта",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO "Accounts" ("OwnerName", "Balance", "AccountType", "Description")
      VALUES ($1, $2, $3, $4)
      RETURNING *
      `,
      [ownerName, balance, accountType, description || ""],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка создания счёта",
    });
  }
});

app.put("/api/accounts/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { ownerName, balance, accountType, description } = req.body;

    if (
      !ownerName ||
      !accountType ||
      balance === undefined ||
      isNaN(Number(balance))
    ) {
      return res.status(400).json({
        error: "Некорректные данные счёта",
      });
    }

    const result = await pool.query(
      `
      UPDATE "Accounts"
      SET "OwnerName" = $1,
          "Balance" = $2,
          "AccountType" = $3,
          "Description" = $4
      WHERE "Id" = $5
      RETURNING *
      `,
      [ownerName, balance, accountType, description || "", id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Счёт не найден",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка изменения счёта",
    });
  }
});

app.delete("/api/accounts/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const result = await pool.query(
      `
      DELETE FROM "Accounts"
      WHERE "Id" = $1
      RETURNING *
      `,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Счёт не найден",
      });
    }

    res.json({
      message: "Счёт удалён",
      account: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка удаления счёта",
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    error: "Маршрут не найден",
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server started on port ${port}`);
});
