import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import authRouter from "./routes/auth.js";
import skoleRouter from "./routes/skole.js";
import razrediRouter from "./routes/razredi.js";
import uceniciRouter from "./routes/ucenici.js";
import nastavniSatiRouter from "./routes/nastavniSati.js";
import biljeskeRouter from "./routes/biljeske.js";
import rasporedRouter from "./routes/raspored.js";
import provjereRouter from "./routes/provjere.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/skole", skoleRouter);
app.use("/api", razrediRouter);
app.use("/api", uceniciRouter);
app.use("/api", nastavniSatiRouter);
app.use("/api", biljeskeRouter);
app.use("/api", rasporedRouter);
app.use("/api", provjereRouter);

app.get("/", (req, res) => {
  res.json({ poruka: "Dobrodosli u API aplikacije Uciteljski planer" });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Uspjesno povezivanje s MongoDB bazom");

    app.listen(PORT, () => {
      console.log(`Server pokrenut na portu ${PORT}`);
    });
  })
  .catch((greska) => {
    console.log("Greska pri povezivanju s MongoDB bazom:", greska.message);
    process.exit(1);
  });
