import express from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import path from "node:path";
import { fileURLToPath } from "node:url";
import userRoutes from "./routes/userRoutes.js";
import patchnotesRoutes from './routes/patchnotesRoutes.js'
import heroesRoutes from './routes/heroesRoutes.js'
import itemsRoutes from './routes/itemsRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import buildsRoutes from './routes/buildsRoutes.js';
import guideRoutes from "./routes/guideRoutes.js";
import { notFound, errorHandler } from './middlewares/errorHandler.js';

//Mongoose connection. Serveren starter ikke, hvis der ikke er forbindelse inden 5 sekunder
//MONGODB_URI sættes i vitest.config.js, så testene bruger deres egen database
await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/deadlock", { serverSelectionTimeoutMS: 5000 });

const app = express();
app.use(morgan("dev")); //Logger alle requests i terminalen
app.use(express.json());
app.get("/items/builds", (req, res) => {
    res.sendFile(path.join(path.dirname(fileURLToPath(import.meta.url)), "public", "builds.html"));
});
app.use(express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "public"),
    { extensions: ["html"] }
));

app.use("/api/user", userRoutes);
app.use("/api/deadlock/patchnotes", patchnotesRoutes);
app.use("/api/deadlock/scoreboards", heroesRoutes);
app.use("/api/deadlock/items", itemsRoutes);
app.use("/api/deadlock/builds", buildsRoutes);
app.use("/api/guides", guideRoutes);
app.use("/api/heroes", heroesRoutes);
app.use("/api/admin", adminRoutes);

//Skal stå efter alle routes
app.use("/api", notFound);
app.use(errorHandler);

export default app;
