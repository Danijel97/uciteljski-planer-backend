import express from "express";
import mongoose from "mongoose";
import NastavniSat from "../models/NastavniSat.js";
import Razred from "../models/Razred.js";
import provjeriToken from "../middleware/auth.js";
import Biljeska from "../models/Biljeska.js";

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
// GET - prikaz svih nastavnih sati odredenog razreda
router.get("/razredi/:razredId/sati", async (req, res) => {
  try {
    const razredId = req.params.razredId;

    // Provjera ID-a razreda
    if (!mongoose.isValidObjectId(razredId)) {
      return res.status(400).json({
        greska: "Neispravan ID razreda",
      });
    }

    // Provjera pripada li razred ucitelju
    const razred = await Razred.findOne({
      _id: razredId,
      korisnikId: req.korisnikId,
    });

    if (!razred) {
      return res.status(404).json({
        greska: "Razred nije pronaden",
      });
    }

    // Dohvacanje nastavnih sati
    const sati = await NastavniSat.find({
      razredId: razredId,
      korisnikId: req.korisnikId,
    }).sort({ datum: -1, pocetak: 1 });

    return res.status(200).json(sati);
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - prikaz pojedinog nastavnog sata
router.get("/sati/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a nastavnog sata
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID nastavnog sata",
      });
    }

    // Dohvacanje sata koji pripada prijavljenom ucitelju
    const sat = await NastavniSat.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!sat) {
      return res.status(404).json({
        greska: "Nastavni sat nije pronaden",
      });
    }

    return res.status(200).json(sat);
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

// PATCH - uredjivanje nastavnog sata
router.patch("/sati/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a nastavnog sata
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID nastavnog sata",
      });
    }

    // Provjera postoji li sat i pripada li ucitelju
    const sat = await NastavniSat.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!sat) {
      return res.status(404).json({
        greska: "Nastavni sat nije pronaden",
      });
    }

    // Polja koja ucitelj smije mijenjati
    const dozvoljenaPolja = [
      "datum",
      "pocetak",
      "kraj",
      "nastavnaCjelina",
      "obradeno",
      "biljeske",
      "planZaSljedeciSat",
    ];

    const poslanaPolja = Object.keys(req.body);

    if (poslanaPolja.length === 0) {
      return res.status(400).json({
        greska: "Nisu poslani podaci za izmjenu",
      });
    }

    // Provjera jesu li poslana samo dozvoljena polja
    for (const polje of poslanaPolja) {
      if (!dozvoljenaPolja.includes(polje)) {
        return res.status(400).json({
          greska: "Nije dozvoljeno mijenjati polje: " + polje,
        });
      }
    }

    // Provjera i izmjena datuma
    if (req.body.datum !== undefined) {
      const datum = req.body.datum;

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

      sat.datum = noviDatum;
    }

    // Provjera i izmjena pocetka sata
    const formatVremena = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (req.body.pocetak !== undefined) {
      if (
        typeof req.body.pocetak !== "string" ||
        !formatVremena.test(req.body.pocetak)
      ) {
        return res.status(400).json({
          greska: "Pocetak mora biti u formatu HH:MM",
        });
      }

      sat.pocetak = req.body.pocetak;
    }

    // Provjera i izmjena kraja sata
    if (req.body.kraj !== undefined) {
      if (
        typeof req.body.kraj !== "string" ||
        !formatVremena.test(req.body.kraj)
      ) {
        return res.status(400).json({
          greska: "Kraj mora biti u formatu HH:MM",
        });
      }

      sat.kraj = req.body.kraj;
    }

    // Provjera odnosa pocetka i kraja
    if (sat.pocetak >= sat.kraj) {
      return res.status(400).json({
        greska: "Kraj sata mora biti nakon pocetka",
      });
    }

    // Provjera i izmjena nastavne cjeline
    if (req.body.nastavnaCjelina !== undefined) {
      if (
        typeof req.body.nastavnaCjelina !== "string" ||
        !req.body.nastavnaCjelina.trim()
      ) {
        return res.status(400).json({
          greska: "Nastavna cjelina ne smije biti prazna",
        });
      }

      sat.nastavnaCjelina = req.body.nastavnaCjelina.trim();
    }

    // Izmjena neobaveznih tekstualnih podataka
    const tekstualnaPolja = ["obradeno", "biljeske", "planZaSljedeciSat"];

    for (const polje of tekstualnaPolja) {
      if (req.body[polje] !== undefined) {
        if (typeof req.body[polje] !== "string") {
          return res.status(400).json({
            greska: polje + " mora biti tekst",
          });
        }

        sat[polje] = req.body[polje].trim();
      }
    }

    // Spremanje promjena u bazu
    await sat.save();

    return res.status(200).json({
      poruka: "Nastavni sat je uspjesno azuriran",
      sat: sat,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

// DELETE - brisanje nastavnog sata
router.delete("/sati/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a nastavnog sata
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID nastavnog sata",
      });
    }

    // Provjera postoji li sat i pripada li ucitelju
    const sat = await NastavniSat.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!sat) {
      return res.status(404).json({
        greska: "Nastavni sat nije pronaden",
      });
    }
    // Provjera postoje li biljeske povezane s nastavnim satom
    const brojBiljeski = await Biljeska.countDocuments({
      nastavniSatId: sat._id,
      korisnikId: req.korisnikId,
    });

    if (brojBiljeski > 0) {
      return res.status(409).json({
        greska: "Nastavni sat ima povezane biljeske i ne moze se obrisati",
      });
    }
    // Brisanje nastavnog sata
    await NastavniSat.deleteOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    return res.status(200).json({
      poruka: "Nastavni sat je uspjesno obrisan",
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

export default router;
