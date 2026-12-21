import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import apiRoutes from "./src/routes/index.js";
import { ServerConfig } from "./src/config/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded assets statically
app.use("/uploads/files", express.static(path.join(__dirname, "public/uploads")));

app.get("/", (req, res) => {
    res.json({ success: true, message: "RK Printers API is running" });
});

app.use("/api", apiRoutes);
app.use("/", apiRoutes);

const PORT = Number(ServerConfig.Base.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});