import express from "express";
import mongoose from "mongoose";
import Biljeska from "../models/Biljeska.js";
import Ucenik from "../models/Ucenik.js";
import NastavniSat from "../models/NastavniSat.js";
import provjeriToken from "../middleware/auth.js";

const router = express.Router();

// Sve rute zahtijevaju prijavu
router.use(provjeriToken);

// POST - dodavanje biljeske uceniku
router.post("/ucenici/:ucenikId/biljeske", async (req, res) => {
  try {
    const ucenikId = req.params.ucenikId;
    const { datum, vrsta, tekst, nastavniSatId } = req.body || {};

    // Provjera ID-a ucenika
    if (!mongoose.isValidObjectId(ucenikId)) {
      return res.status(400).json({
        greska: "Neispravan ID ucenika",
      });
    }

    // Provjera obaveznih podataka
    if (
      typeof datum !== "string" ||
      typeof vrsta !== "string" ||
      typeof tekst !== "string" ||
      !tekst.trim()
    ) {
      return res.status(400).json({
        greska: "Potrebno je unijeti datum, vrstu i tekst biljeske",
      });
    }

    // Provjera datuma
    const datumBiljeske = new Date(datum);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(datum) ||
      Number.isNaN(datumBiljeske.getTime()) ||
      datumBiljeske.toISOString().slice(0, 10) !== datum
    ) {
      return res.status(400).json({
        greska: "Datum nije ispravan",
      });
    }

    // Provjera vrste biljeske
    const dozvoljeneVrste = ["aktivnost", "ponasanje", "napredak", "ostalo"];

    if (!dozvoljeneVrste.includes(vrsta)) {
      return res.status(400).json({
        greska: "Neispravna vrsta biljeske",
      });
    }

    // Provjera postoji li ucenik i pripada li ucitelju
    const ucenik = await Ucenik.findOne({
      _id: ucenikId,
      korisnikId: req.korisnikId,
    });

    if (!ucenik) {
      return res.status(404).json({
        greska: "Ucenik nije pronaden",
      });
    }

    // Neobavezno povezivanje s nastavnim satom
    if (nastavniSatId !== undefined && nastavniSatId !== null) {
      if (!mongoose.isValidObjectId(nastavniSatId)) {
        return res.status(400).json({
          greska: "Neispravan ID nastavnog sata",
        });
      }

      const sat = await NastavniSat.findOne({
        _id: nastavniSatId,
        razredId: ucenik.razredId,
        korisnikId: req.korisnikId,
      });

      if (!sat) {
        return res.status(404).json({
          greska: "Nastavni sat nije pronaden",
        });
      }
    }

    // Spremanje biljeske
    const novaBiljeska = new Biljeska({
      datum: datumBiljeske,
      vrsta: vrsta,
      tekst: tekst.trim(),
      ucenikId: ucenikId,
      razredId: ucenik.razredId,
      nastavniSatId: nastavniSatId || null,
      korisnikId: req.korisnikId,
    });

    await novaBiljeska.save();

    return res.status(201).json({
      poruka: "Biljeska je uspjesno dodana",
      biljeska: novaBiljeska,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - prikaz svih biljeski odredenog ucenika
router.get("/ucenici/:ucenikId/biljeske", async (req, res) => {
  try {
    const ucenikId = req.params.ucenikId;

    // Provjera ID-a ucenika
    if (!mongoose.isValidObjectId(ucenikId)) {
      return res.status(400).json({
        greska: "Neispravan ID ucenika",
      });
    }

    // Provjera pripada li ucenik prijavljenom ucitelju
    const ucenik = await Ucenik.findOne({
      _id: ucenikId,
      korisnikId: req.korisnikId,
    });

    if (!ucenik) {
      return res.status(404).json({
        greska: "Ucenik nije pronaden",
      });
    }

    // Dohvacanje biljeski ucenika
    const biljeske = await Biljeska.find({
      ucenikId: ucenikId,
      korisnikId: req.korisnikId,
    }).sort({ datum: -1, _id: -1 });

    return res.status(200).json(biljeske);
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// GET - prikaz pojedine biljeske
router.get("/biljeske/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a biljeske
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID biljeske",
      });
    }

    // Dohvacanje biljeske prijavljenog ucitelja
    const biljeska = await Biljeska.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!biljeska) {
      return res.status(404).json({
        greska: "Biljeska nije pronadena",
      });
    }

    return res.status(200).json(biljeska);
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// PATCH - uredjivanje biljeske
router.patch("/biljeske/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a biljeske
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID biljeske",
      });
    }

    // Provjera postoji li biljeska i pripada li ucitelju
    const biljeska = await Biljeska.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!biljeska) {
      return res.status(404).json({
        greska: "Biljeska nije pronadena",
      });
    }

    // Polja koja ucitelj smije mijenjati
    const dozvoljenaPolja = ["datum", "vrsta", "tekst", "nastavniSatId"];

    const promjene = req.body || {};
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

      biljeska.datum = noviDatum;
    }

    // Provjera i izmjena vrste biljeske
    if (promjene.vrsta !== undefined) {
      const dozvoljeneVrste = ["aktivnost", "ponasanje", "napredak", "ostalo"];

      if (!dozvoljeneVrste.includes(promjene.vrsta)) {
        return res.status(400).json({
          greska: "Neispravna vrsta biljeske",
        });
      }

      biljeska.vrsta = promjene.vrsta;
    }

    // Provjera i izmjena teksta
    if (promjene.tekst !== undefined) {
      if (typeof promjene.tekst !== "string" || !promjene.tekst.trim()) {
        return res.status(400).json({
          greska: "Tekst biljeske ne smije biti prazan",
        });
      }

      biljeska.tekst = promjene.tekst.trim();
    }

    // Izmjena povezanog nastavnog sata
    if (promjene.nastavniSatId !== undefined) {
      const satId = promjene.nastavniSatId;

      if (satId === null) {
        biljeska.nastavniSatId = null;
      } else {
        if (!mongoose.isValidObjectId(satId)) {
          return res.status(400).json({
            greska: "Neispravan ID nastavnog sata",
          });
        }

        const sat = await NastavniSat.findOne({
          _id: satId,
          razredId: biljeska.razredId,
          korisnikId: req.korisnikId,
        });

        if (!sat) {
          return res.status(404).json({
            greska: "Nastavni sat nije pronaden",
          });
        }

        biljeska.nastavniSatId = satId;
      }
    }

    // Spremanje promjena
    await biljeska.save();

    return res.status(200).json({
      poruka: "Biljeska je uspjesno azurirana",
      biljeska: biljeska,
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});
// DELETE - brisanje biljeske
router.delete("/biljeske/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Provjera ID-a biljeske
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        greska: "Neispravan ID biljeske",
      });
    }

    // Provjera postoji li biljeska i pripada li ucitelju
    const biljeska = await Biljeska.findOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    if (!biljeska) {
      return res.status(404).json({
        greska: "Biljeska nije pronadena",
      });
    }

    // Brisanje biljeske
    await Biljeska.deleteOne({
      _id: id,
      korisnikId: req.korisnikId,
    });

    return res.status(200).json({
      poruka: "Biljeska je uspjesno obrisana",
    });
  } catch (greska) {
    console.error(greska);

    return res.status(500).json({
      greska: "Greska na serveru",
    });
  }
});

export default router;
