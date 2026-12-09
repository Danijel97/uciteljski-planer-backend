import mongoose from "mongoose";

const biljeskaSchema = new mongoose.Schema({
  datum: {
    type: Date,
    required: true,
  },
  vrsta: {
    type: String,
    required: true,
    enum: ["aktivnost", "ponasanje", "napredak", "ostalo"],
  },
  tekst: {
    type: String,
    required: true,
    trim: true,
  },
  ucenikId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Ucenik",
    required: true,
  },
  razredId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Razred",
    required: true,
  },
  nastavniSatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "NastavniSat",
    default: null,
  },
  korisnikId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Korisnik",
    required: true,
  },
});

const Biljeska = mongoose.model("Biljeska", biljeskaSchema, "biljeske");

export default Biljeska;
