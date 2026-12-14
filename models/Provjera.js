import mongoose from "mongoose";

const provjeraSchema = new mongoose.Schema({
  datum: {
    type: Date,
    required: true,
  },
  vrsta: {
    type: String,
    required: true,
    enum: ["pisana", "usmena"],
  },
  nastavnaCjelina: {
    type: String,
    required: true,
    trim: true,
  },
  napomena: {
    type: String,
    default: "",
  },
  razredId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Razred",
    required: true,
  },
  korisnikId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Korisnik",
    required: true,
  },
});

const Provjera = mongoose.model("Provjera", provjeraSchema, "provjere");

export default Provjera;
