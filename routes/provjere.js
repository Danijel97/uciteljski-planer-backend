import express from "express";
import mongoose from "mongoose";
import Provjera from "../models/Provjera.js";
import Razred from "../models/Razred.js";
import provjeriToken from "../middleware/auth.js";

const router = express.Router();

// Sve rute zahtijevaju prijavu
router.use(provjeriToken);

// POST - dodavanje provjere znanja
router.post("/razredi/:razredId/provjere", async (req, res) => {
  try {
    const razredId = req.params.razredId;

    const { datum, vrsta, nastavnaCjelina, napomena } = req.body || {};

    // Provjera ID-a razreda
    if (!mongoose.isValidObjectId(razredId)) {
      return res.status(400).json({
        greska: "Neispravan ID razreda",
      });
    }

    // Provjera obaveznih podataka
    if (
      typeof datum !== "string" ||
      typeof vrsta !== "string" ||
      typeof nastavnaCjelina !== "string" ||
      !nastavnaCjelina.trim()
    ) {
      return res.status(400).json({
        greska: "Potrebno je unijeti datum, vrstu i nastavnu cjelinu",
      });
    }

    // Provjera datuma
    const datumProvjere = new Date(datum);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(datum) ||
      Number.isNaN(datumProvjere.getTime()) ||
      datumProvjere.toISOString().slice(0, 10) !== datum
    ) {
      return res.status(400).json({
        greska: "Datum nije ispravan",
      });
    }

    // Provjera vrste provjere
    const dozvoljeneVrste = ["pisana", "usmena"];

    if (!dozvoljeneVrste.includes(vrsta)) {
      return res.status(400).json({
        greska: "Vrsta mora biti pisana ili usmena",
      });
    }

    // Provjera neobavezne napomene
    if (napomena !== undefined && typeof napomena !== "string") {
      return res.status(400).json({
        greska: "Napomena mora biti tekst",
      });
    }

    // Provjera postoji li razred i pripada li ucitelju
    const razred = await Razred.findOne({
      _id: razredId,
      korisnikId: req.korisnikId,
    });

    if (!razred) {
      return res.status(404).json({
        greska: "Razred nije pronaden",
      });
    }

    // Spremanje provjere
    const novaProvjera = new Provjera({
      datum: datumProvjere,
      vrsta: vrsta,
      nastavnaCjelina: nastavnaCjelina.trim(),
      napomena: napomena === undefined ? "" : napomena.trim(),
      razredId: razredId,
      korisnikId: req.korisnikId,
    });

    await novaProvjera.save();

    return res.status(201).json({
      poruka: "Provjera je uspjesno dodana",
      provjera: novaProvjera,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - pregled svih provjera prijavljenog ucitelja
router.get("/provjere", async (req, res) => {
  try {
    const provjere = await Provjera.find({
      korisnikId: req.korisnikId,
    }).sort({ datum: 1 });

    return res.status(200).json(provjere);
  } catch (greska) {
    console.error(greska);
    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - pregled provjera odredenog razreda
router.get("/razredi/:razredId/provjere", async (req, res) => {
  try {
    const razredId = req.params.razredId;

    if (!mongoose.isValidObjectId(razredId)) {
      return res.status(400).json({
        greska: "Neispravan ID razreda",
      });
    }

    const razred = await Razred.findOne({
      _id: razredId,
      korisnikId: req.korisnikId,
    });

    if (!razred) {
      return res.status(404).json({
        greska: "Razred nije pronaden",
      });
    }

    const provjere = await Provjera.find({
      razredId: razredId,
      korisnikId: req.korisnikId,
    }).sort({ datum: 1 });

    return res.status(200).json(provjere);
  } catch (greska) {
    console.error(greska);
    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - pregled pojedine provjere
router.get("/provjere/:id", async (req, res) => {
  try {
    const id = req.params.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID provjere",
      });
    }

    const provjera = await Provjera.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!provjera) {
      return res.status(404).json({
        greska: "Provjera nije pronadena",
      });
    }

    return res.status(200).json(provjera);
  } catch (greska) {
    console.error(greska);
    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// PATCH - uredjivanje provjere znanja
router.patch("/provjere/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a provjere
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID provjere",
      });
    }

    // Provjera postoji li provjera i pripada li ucitelju
    const provjera = await Provjera.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!provjera) {
      return res.status(404).json({
        greska: "Provjera nije pronadena",
      });
    }

    const promjene = req.body || {};

    // Polja koja se smiju mijenjati
    const dozvoljenaPolja = ["datum", "vrsta", "nastavnaCjelina", "napomena"];

    const poslanaPolja = Object.keys(promjene);

    if (poslanaPolja.length === 0) {
      return res.status(400).json({
        greska: "Nisu poslani podaci za izmjenu",
      });
    }

    // Provjera nedozvoljenih polja
    for (const polje of poslanaPolja) {
      if (!dozvoljenaPolja.includes(polje)) {
        return res.status(400).json({
          greska: "Nije dozvoljeno mijenjati polje: " + polje,
        });
      }
    }

    // Provjera i izmjena datuma
    if (promjene.datum !== undefined) {
      const datum = promjene.datum;

      if (typeof datum !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(datum)) {
        return res.status(400).json({
          greska: "Datum mora biti u formatu GGGG-MM-DD",
        });
      }

      const noviDatum = new Date(datum);

      if (
        Number.isNaN(noviDatum.getTime()) ||
        noviDatum.toISOString().slice(0, 10) !== datum
      ) {
        return res.status(400).json({
          greska: "Neispravan datum",
        });
      }

      provjera.datum = noviDatum;
    }

    // Provjera i izmjena vrste provjere
    if (promjene.vrsta !== undefined) {
      const dozvoljeneVrste = ["pisana", "usmena"];

      if (!dozvoljeneVrste.includes(promjene.vrsta)) {
        return res.status(400).json({
          greska: "Vrsta mora biti pisana ili usmena",
        });
      }

      provjera.vrsta = promjene.vrsta;
    }

    // Provjera i izmjena nastavne cjeline
    if (promjene.nastavnaCjelina !== undefined) {
      if (
        typeof promjene.nastavnaCjelina !== "string" ||
        !promjene.nastavnaCjelina.trim()
      ) {
        return res.status(400).json({
          greska: "Nastavna cjelina ne smije biti prazna",
        });
      }

      provjera.nastavnaCjelina = promjene.nastavnaCjelina.trim();
    }

    // Provjera i izmjena napomene
    if (promjene.napomena !== undefined) {
      if (typeof promjene.napomena !== "string") {
        return res.status(400).json({
          greska: "Napomena mora biti tekst",
        });
      }

      provjera.napomena = promjene.napomena.trim();
    }

    // Spremanje promjena
    await provjera.save();

    return res.status(200).json({
      poruka: "Provjera je uspjesno azurirana",
      provjera: provjera,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// DELETE - brisanje provjere znanja
router.delete("/provjere/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a provjere
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID provjere",
      });
    }

    // Provjera postoji li provjera i pripada li ucitelju
    const provjera = await Provjera.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!provjera) {
      return res.status(404).json({
        greska: "Provjera nije pronadena",
      });
    }

    // Brisanje provjere
    await Provjera.deleteOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    return res.status(200).json({
      poruka: "Provjera je uspjesno obrisana",
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

export default router;
