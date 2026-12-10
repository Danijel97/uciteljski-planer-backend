import express from "express";
import mongoose from "mongoose";
import Raspored from "../models/Raspored.js";
import Skola from "../models/Skola.js";
import Razred from "../models/Razred.js";
import provjeriToken from "../middleware/auth.js";

const router = express.Router();

// Sve rute zahtijevaju prijavu
router.use(provjeriToken);

// POST - dodavanje termina u tjedni raspored
router.post("/raspored", async (req, res) => {
  try {
    const { danUTjednu, pocetak, kraj, skolaId, razredId } = req.body || {};

    // Provjera dana u tjednu
    if (!Number.isInteger(danUTjednu) || danUTjednu < 1 || danUTjednu > 5) {
      return res.status(400).json({
        greska: "Dan u tjednu mora biti broj od 1 do 5",
      });
    }

    // Provjera formata vremena
    const formatVremena = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      typeof pocetak !== "string" ||
      typeof kraj !== "string" ||
      !formatVremena.test(pocetak) ||
      !formatVremena.test(kraj)
    ) {
      return res.status(400).json({
        greska: "Vrijeme mora biti u formatu HH:MM",
      });
    }

    // Provjera trajanja termina
    if (pocetak >= kraj) {
      return res.status(400).json({
        greska: "Kraj termina mora biti nakon pocetka",
      });
    }

    // Provjera ID-jeva
    if (
      !mongoose.isValidObjectId(skolaId) ||
      !mongoose.isValidObjectId(razredId)
    ) {
      return res.status(400).json({
        greska: "Neispravan ID skole ili razreda",
      });
    }

    // Provjera pripada li skola ucitelju
    const skola = await Skola.findOne({
      _id: skolaId,
      korisnikId: req.korisnikId,
    });

    if (!skola) {
      return res.status(404).json({
        greska: "Skola nije pronadena",
      });
    }

    // Provjera pripada li razred odabranoj skoli i ucitelju
    const razred = await Razred.findOne({
      _id: razredId,
      skolaId: skolaId,
      korisnikId: req.korisnikId,
    });

    if (!razred) {
      return res.status(404).json({
        greska: "Razred nije pronaden u odabranoj skoli",
      });
    }

    // Provjera preklapanja termina istog ucitelja
    const postojeciTermin = await Raspored.findOne({
      korisnikId: req.korisnikId,
      danUTjednu: danUTjednu,
      pocetak: { $lt: kraj },
      kraj: { $gt: pocetak },
    });

    if (postojeciTermin) {
      return res.status(409).json({
        greska: "Termin se preklapa s postojecim rasporedom",
      });
    }

    // Spremanje novog termina
    const noviTermin = new Raspored({
      danUTjednu: danUTjednu,
      pocetak: pocetak,
      kraj: kraj,
      skolaId: skolaId,
      razredId: razredId,
      korisnikId: req.korisnikId,
    });

    await noviTermin.save();

    return res.status(201).json({
      poruka: "Termin je uspjesno dodan u raspored",
      termin: noviTermin,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - pregled cijelog tjednog rasporeda
router.get("/raspored", async (req, res) => {
  try {
    const termini = await Raspored.find({
      korisnikId: req.korisnikId,
    }).sort({ danUTjednu: 1, pocetak: 1 });

    return res.status(200).json(termini);
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - pregled pojedinog termina
router.get("/raspored/:id", async (req, res) => {
  try {
    const id = req.params.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID termina",
      });
    }

    const termin = await Raspored.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!termin) {
      return res.status(404).json({
        greska: "Termin nije pronaden",
      });
    }

    return res.status(200).json(termin);
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// PATCH - uredjivanje termina rasporeda
router.patch("/raspored/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a termina
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID termina",
      });
    }

    // Provjera pripada li termin prijavljenom ucitelju
    const termin = await Raspored.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!termin) {
      return res.status(404).json({
        greska: "Termin nije pronaden",
      });
    }

    const promjene = req.body || {};

    // Polja koja se smiju mijenjati
    const dozvoljenaPolja = [
      "danUTjednu",
      "pocetak",
      "kraj",
      "skolaId",
      "razredId",
    ];

    const poslanaPolja = Object.keys(promjene);

    if (poslanaPolja.length === 0) {
      return res.status(400).json({
        greska: "Nisu poslani podaci za izmjenu",
      });
    }

    for (const polje of poslanaPolja) {
      if (!dozvoljenaPolja.includes(polje)) {
        return res.status(400).json({
          greska: "Nije dozvoljeno mijenjati polje: " + polje,
        });
      }
    }

    // Ako podatak nije poslan, zadrzavamo postojecu vrijednost
    const danUTjednu =
      promjene.danUTjednu === undefined
        ? termin.danUTjednu
        : promjene.danUTjednu;

    const pocetak =
      promjene.pocetak === undefined ? termin.pocetak : promjene.pocetak;

    const kraj = promjene.kraj === undefined ? termin.kraj : promjene.kraj;

    const skolaId =
      promjene.skolaId === undefined
        ? termin.skolaId.toString()
        : promjene.skolaId;

    const razredId =
      promjene.razredId === undefined
        ? termin.razredId.toString()
        : promjene.razredId;

    // Provjera dana
    if (!Number.isInteger(danUTjednu) || danUTjednu < 1 || danUTjednu > 5) {
      return res.status(400).json({
        greska: "Dan u tjednu mora biti broj od 1 do 5",
      });
    }

    // Provjera vremena
    const formatVremena = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      typeof pocetak !== "string" ||
      typeof kraj !== "string" ||
      !formatVremena.test(pocetak) ||
      !formatVremena.test(kraj)
    ) {
      return res.status(400).json({
        greska: "Vrijeme mora biti u formatu HH:MM",
      });
    }

    if (pocetak >= kraj) {
      return res.status(400).json({
        greska: "Kraj termina mora biti nakon pocetka",
      });
    }

    // Provjera ID-jeva skole i razreda
    if (
      typeof skolaId !== "string" ||
      typeof razredId !== "string" ||
      !mongoose.isValidObjectId(skolaId) ||
      !mongoose.isValidObjectId(razredId)
    ) {
      return res.status(400).json({
        greska: "Neispravan ID skole ili razreda",
      });
    }

    // Provjera skole
    const skola = await Skola.findOne({
      _id: skolaId,
      korisnikId: req.korisnikId,
    });

    if (!skola) {
      return res.status(404).json({
        greska: "Skola nije pronadena",
      });
    }

    // Provjera pripada li razred odabranoj skoli
    const razred = await Razred.findOne({
      _id: razredId,
      skolaId: skolaId,
      korisnikId: req.korisnikId,
    });

    if (!razred) {
      return res.status(404).json({
        greska: "Razred nije pronaden u odabranoj skoli",
      });
    }

    // Provjera preklapanja s drugim terminima ucitelja
    const postojeciTermin = await Raspored.findOne({
      _id: { $ne: id },
      korisnikId: req.korisnikId,
      danUTjednu: danUTjednu,
      pocetak: { $lt: kraj },
      kraj: { $gt: pocetak },
    });

    if (postojeciTermin) {
      return res.status(409).json({
        greska: "Termin se preklapa s postojecim rasporedom",
      });
    }

    // Spremanje promjena
    termin.danUTjednu = danUTjednu;
    termin.pocetak = pocetak;
    termin.kraj = kraj;
    termin.skolaId = skolaId;
    termin.razredId = razredId;

    await termin.save();

    return res.status(200).json({
      poruka: "Termin je uspjesno azuriran",
      termin: termin,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// DELETE - brisanje termina iz tjednog rasporeda
router.delete("/raspored/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a termina
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID termina",
      });
    }

    // Provjera postoji li termin i pripada li ucitelju
    const termin = await Raspored.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!termin) {
      return res.status(404).json({
        greska: "Termin nije pronaden",
      });
    }

    // Brisanje termina
    await Raspored.deleteOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    return res.status(200).json({
      poruka: "Termin je uspjesno obrisan iz rasporeda",
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

export default router;
