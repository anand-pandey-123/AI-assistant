import express from "express";
import { generateResponse } from "./main.js";

const app = express();

app.use(express.json());

const port = process.env.PORT || 3000;

app.get("/ping", (req, res) => {
  return res.status(200).json({ message: "pong" });
});

app.post("/chat", async (req, res) => {
  const { message } = req.body;

  const response = await generateResponse(message);
  return res.status(200).json({
    message: response,
  });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
