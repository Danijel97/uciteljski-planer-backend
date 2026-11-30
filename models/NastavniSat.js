import mongoose from "mongoose";

const nastavniSatSchema = new mongoose.Schema({
  datum: {
    type: Date,
    required: true,
  },
  pocetak: {
    type: String,
    required: true,
  },
  kraj: {
    type: String,
    required: true,
  },
  nastavnaCjelina: {
    type: String,
    required: true,
    trim: true,
  },
  obradeno: {
    type: String,
    default: "",
  },
  biljeske: {
    type: String,
    default: "",
  },
  planZaSljedeciSat: {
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

const NastavniSat = mongoose.model(
  "NastavniSat",
  nastavniSatSchema,
  "nastavnisati",
);

export default NastavniSat;
