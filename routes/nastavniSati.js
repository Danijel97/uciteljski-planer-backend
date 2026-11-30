import express from "express";
import mongoose from "mongoose";
import NastavniSat from "../models/NastavniSat.js";
import Razred from "../models/Razred.js";
import provjeriToken from "../middleware/auth.js";

const router = express.Router();

// Sve rute zahtijevaju prijavu
router.use(provjeriToken);

// POST - dodavanje nastavnog sata
router.post("/razredi/:razredId/sati", async (req, res) => {
  try {
    const razredId = req.params.razredId;

    const {
      datum,
      pocetak,
      kraj,
      nastavnaCjelina,
      obradeno,
      biljeske,
      planZaSljedeciSat,
    } = req.body;

    // Provjera ID-a razreda
    if (!mongoose.isValidObjectId(razredId)) {
      return res.status(400).json({
        greska: "Neispravan ID razreda",
      });
    }

    // Provjera obaveznih podataka
    if (
      typeof datum !== "string" ||
      typeof pocetak !== "string" ||
      typeof kraj !== "string" ||
      typeof nastavnaCjelina !== "string" ||
      !nastavnaCjelina.trim()
    ) {
      return res.status(400).json({
        greska: "Potrebno je unijeti datum, vrijeme i nastavnu cjelinu",
      });
    }

    // Provjera formata datuma (GGGG-MM-DD)
    const ispravanDatum = /^\d{4}-\d{2}-\d{2}$/.test(datum);
    const datumSata = new Date(datum);

    if (
      !ispravanDatum ||
      Number.isNaN(datumSata.getTime()) ||
      datumSata.toISOString().slice(0, 10) !== datum
    ) {
      return res.status(400).json({
        greska: "Datum mora biti ispravan i u formatu GGGG-MM-DD",
      });
    }

    // Provjera formata vremena (HH:MM)
    const formatVremena = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!formatVremena.test(pocetak) || !formatVremena.test(kraj)) {
      return res.status(400).json({
        greska: "Vrijeme mora biti u formatu HH:MM",
      });
    }

    // Kraj sata mora biti nakon pocetka
    if (pocetak >= kraj) {
      return res.status(400).json({
        greska: "Kraj sata mora biti nakon pocetka",
      });
    }

    // Provjera neobaveznih tekstualnih podataka
    if (
      (obradeno !== undefined && typeof obradeno !== "string") ||
      (biljeske !== undefined && typeof biljeske !== "string") ||
      (planZaSljedeciSat !== undefined && typeof planZaSljedeciSat !== "string")
    ) {
      return res.status(400).json({
        greska: "Biljeske i opis sata moraju biti tekst",
      });
    }

    // Provjera pripada li razred prijavljenom ucitelju
    const razred = await Razred.findOne({
      _id: razredId,
      korisnikId: req.korisnikId,
    });

    if (!razred) {
      return res.status(404).json({
        greska: "Razred nije pronaden",
      });
    }

    // Spremanje nastavnog sata
    const noviSat = new NastavniSat({
      datum: datumSata,
      pocetak: pocetak,
      kraj: kraj,
      nastavnaCjelina: nastavnaCjelina.trim(),
      obradeno: obradeno ? obradeno.trim() : "",
      biljeske: biljeske ? biljeske.trim() : "",
      planZaSljedeciSat: planZaSljedeciSat ? planZaSljedeciSat.trim() : "",
      razredId: razredId,
      korisnikId: req.korisnikId,
    });

    await noviSat.save();

    return res.status(201).json({
      poruka: "Nastavni sat je uspjesno evidentiran",
      sat: noviSat,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

export default router;
