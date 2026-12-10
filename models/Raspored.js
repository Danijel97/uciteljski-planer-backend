import mongoose from "mongoose";

const rasporedSchema = new mongoose.Schema({
  danUTjednu: {
    type: Number,
    required: true,
    enum: [1, 2, 3, 4, 5],
  },
  pocetak: {
    type: String,
    required: true,
  },
  kraj: {
    type: String,
    required: true,
  },
  skolaId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Skola",
    required: true,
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

const Raspored = mongoose.model("Raspored", rasporedSchema, "rasporedi");

export default Raspored;
