
const express = require("express");
const cors = require("cors");
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({
  path: path.join(__dirname, "../.env"),
});

const app = express();
const PORT = process.env.PORT || 3000;

const SERIES_DIR = path.resolve(process.env.SERIES_DIR );

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "API funcionando correctamente",
  });
});

// Comprueba que la biblioteca existe y obtiene su ruta real.
async function getLibraryRoot() {
  const root = await fs.promises.realpath(SERIES_DIR);
  const stats = await fs.promises.stat(root);

  if (!stats.isDirectory()) {
    throw new Error("La biblioteca multimedia no es una carpeta");
  }

  return root;
}

// Lee las carpetas de la biblioteca y encuentra los episodios MP4.

async function scanLibrary() {
  const root = await getLibraryRoot();

  const seriesEntries = await fs.promises.readdir(root, {
    withFileTypes: true,
  });

  const seasons = [];

  const sortedSeries = seriesEntries
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  for (const seriesEntry of sortedSeries) {
    const seriesPath = path.join(root, seriesEntry.name);

    const seriesContents = await fs.promises.readdir(seriesPath, {
      withFileTypes: true,
    });

    // Identifica las subcarpetas que representan temporadas.
    const sortedSeasons = seriesContents
      .filter((entry) => entry.isDirectory())
      .sort((a, b) =>
        a.name.localeCompare(b.name, "es", {
          numeric: true,
        })
      );

    // Caso 1: la serie tiene archivos MP4 directamente en su carpeta.
    const rootVideos = seriesContents
      .filter(
        (entry) =>
          entry.isFile() && /\.mp4$/i.test(entry.name)
      )
      .sort((a, b) =>
        a.name.localeCompare(b.name, "es", {
          numeric: true,
        })
      );

    if (rootVideos.length > 0) {
      const coverEntry = seriesContents.find(
        (entry) =>
          entry.isFile() &&
          entry.name.toLowerCase() === "img.png"
      );

      const seriesId = seriesEntry.name;

      const episodes = rootVideos.map((entry) => {
        const relativePath = path.posix.join(
          seriesEntry.name,
          entry.name
        );

        return {
          id: relativePath,
          title: path.parse(entry.name).name,
          videoUrl: `/api/video?path=${encodeURIComponent(
            relativePath
          )}`,
        };
      });

      seasons.push({
        id: seriesId,
        series: seriesEntry.name,
        season: null,
        seasonLabel: "",
        description: "",
        coverUrl: coverEntry
          ? `/api/cover?path=${encodeURIComponent(seriesId)}`
          : null,
        episodes,
      });
    }

    // Caso 2: la serie tiene una o varias carpetas de temporada.
    for (const seasonEntry of sortedSeasons) {
      const seasonPath = path.join(
        seriesPath,
        seasonEntry.name
      );

      const seasonId = path.posix.join(
        seriesEntry.name,
        seasonEntry.name
      );

      const episodeEntries = await fs.promises.readdir(
        seasonPath,
        { withFileTypes: true }
      );

      const coverEntry = episodeEntries.find(
        (entry) =>
          entry.isFile() &&
          entry.name.toLowerCase() === "img.png"
      );

      const episodes = episodeEntries
        .filter(
          (entry) =>
            entry.isFile() && /\.mp4$/i.test(entry.name)
        )
        .sort((a, b) =>
          a.name.localeCompare(b.name, "es", {
            numeric: true,
          })
        )
        .map((entry) => {
          const relativePath = path.posix.join(
            seriesEntry.name,
            seasonEntry.name,
            entry.name
          );

          return {
            id: relativePath,
            title: path.parse(entry.name).name,
            videoUrl: `/api/video?path=${encodeURIComponent(
              relativePath
            )}`,
          };
        });

      const seasonMatch = seasonEntry.name.match(/(\d+)/);

      seasons.push({
        id: seasonId,
        series: seriesEntry.name,
        season: seasonMatch
          ? Number(seasonMatch[1])
          : seasonEntry.name,
        seasonLabel: `Temporada ${
          seasonMatch ? Number(seasonMatch[1]) : seasonEntry.name
        }`,
        description: "",
        coverUrl: coverEntry
          ? `/api/cover?path=${encodeURIComponent(seasonId)}`
          : null,
        episodes,
      });
    }
  }

  return seasons;
}


// Devuelve las temporadas y sus episodios disponibles.
app.get("/api/library", async (req, res) => {
  try {
    const seasons = await scanLibrary();
    res.json({ seasons });
  } catch (error) {
    console.error("Error al escanear la biblioteca:", error.message);
    res.status(500).json({
      error: "No se pudo leer la biblioteca multimedia.",
    });
  }
});

// Sirve un MP4 de forma segura y admite HTTP Range para el seek.
app.get("/api/video", async (req, res) => {
  let stream;

  try {
    const relativePath = req.query.path;

    if (
      typeof relativePath !== "string" ||
      !relativePath ||
      relativePath.includes("\0") ||
      path.isAbsolute(relativePath) ||
      !/\.mp4$/i.test(relativePath)
    ) {
      return res.status(400).json({
        error: "Ruta de video no válida.",
      });
    }

    const root = await getLibraryRoot();

    // Convierte la ruta recibida en una ruta interna de la biblioteca.
    const targetPath = path.resolve(
      root,
      ...relativePath.split(/[\\/]+/)
    );

    const relativeCheck = path.relative(root, targetPath);

    if (
      !relativeCheck ||
      relativeCheck.startsWith("..") ||
      path.isAbsolute(relativeCheck)
    ) {
      return res.status(403).json({
        error: "Acceso al archivo denegado.",
      });
    }

    // También comprueba la ruta real para impedir escapes mediante enlaces.
    const realTarget = await fs.promises.realpath(targetPath);
    const realRelative = path.relative(root, realTarget);
    const stats = await fs.promises.stat(realTarget);

    if (
      realRelative.startsWith("..") ||
      path.isAbsolute(realRelative) ||
      !stats.isFile() ||
      !/\.mp4$/i.test(realTarget)
    ) {
      return res.status(403).json({
        error: "Acceso al archivo denegado.",
      });
    }

    const fileSize = stats.size;
    const range = req.headers.range;

    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "no-store");

    if (!range) {
      res.setHeader("Content-Length", fileSize);

      stream = fs.createReadStream(realTarget);
      stream.on("error", (error) => {
        console.error("Error leyendo el video:", error.message);
        if (!res.headersSent) res.sendStatus(500);
        else res.destroy(error);
      });

      return stream.pipe(res);
    }

    const match = /^bytes=(\d*)-(\d*)$/.exec(range);

    if (!match || fileSize === 0) {
      res.setHeader("Content-Range", `bytes */${fileSize}`);
      return res.sendStatus(416);
    }

    let start;
    let end;

    if (match[1] === "") {
      // Rango de sufijo, por ejemplo: bytes=-500.
      const suffixLength = Number(match[2]);

      if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
        res.setHeader("Content-Range", `bytes */${fileSize}`);
        return res.sendStatus(416);
      }

      start = Math.max(fileSize - suffixLength, 0);
      end = fileSize - 1;
    } else {
      start = Number(match[1]);
      end = match[2] === "" ? fileSize - 1 : Number(match[2]);
      end = Math.min(end, fileSize - 1);
    }

    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      start >= fileSize ||
      end < start
    ) {
      res.setHeader("Content-Range", `bytes */${fileSize}`);
      return res.sendStatus(416);
    }

    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
    res.setHeader("Content-Length", end - start + 1);

    stream = fs.createReadStream(realTarget, { start, end });

    stream.on("error", (error) => {
      console.error("Error leyendo el video:", error.message);
      if (!res.headersSent) res.sendStatus(500);
      else res.destroy(error);
    });

    stream.pipe(res);
  } catch (error) {
    console.error("Error al servir el video:", error.message);

    if (!res.headersSent) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") {
        return res.status(404).json({
          error: "No se encontró el video solicitado.",
        });
      }

      return res.status(500).json({
        error: "No se pudo abrir el video.",
      });
    }

    res.destroy(error);
  }
});


// Sirve la portada img.png de una temporada sin permitir salir de la biblioteca.
app.get("/api/cover", async (req, res) => {
  try {
    const relativePath = req.query.path;

    if (
      typeof relativePath !== "string" ||
      !relativePath ||
      relativePath.includes("\0") ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(400).json({ error: "Ruta de portada no válida." });
    }

    const root = await getLibraryRoot();
    const seasonPath = path.resolve(root, ...relativePath.split(/[\\/]+/));
    const relativeCheck = path.relative(root, seasonPath);

    if (
      !relativeCheck ||
      relativeCheck.startsWith("..") ||
      path.isAbsolute(relativeCheck)
    ) {
      return res.status(403).json({ error: "Acceso a la portada denegado." });
    }

    const realSeasonPath = await fs.promises.realpath(seasonPath);
    const realRelative = path.relative(root, realSeasonPath);
    const seasonStats = await fs.promises.stat(realSeasonPath);

    if (
      realRelative.startsWith("..") ||
      path.isAbsolute(realRelative) ||
      !seasonStats.isDirectory()
    ) {
      return res.status(403).json({ error: "Acceso a la portada denegado." });
    }

    const entries = await fs.promises.readdir(realSeasonPath, { withFileTypes: true });
    const coverEntry = entries.find(
      (entry) => entry.isFile() && entry.name.toLowerCase() === "img.png"
    );

    if (!coverEntry) {
      return res.status(404).json({ error: "La temporada no tiene portada." });
    }

    const coverPath = path.join(realSeasonPath, coverEntry.name);
    const realCoverPath = await fs.promises.realpath(coverPath);
    const coverRelative = path.relative(root, realCoverPath);
    const coverStats = await fs.promises.stat(realCoverPath);

    if (
      coverRelative.startsWith("..") ||
      path.isAbsolute(coverRelative) ||
      !coverStats.isFile()
    ) {
      return res.status(403).json({ error: "Acceso a la portada denegado." });
    }

    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.sendFile(realCoverPath);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      return res.status(404).json({ error: "No se encontró la portada." });
    }

    console.error("Error al servir la portada:", error.message);
    return res.status(500).json({ error: "No se pudo abrir la portada." });
  }
});

//es 0.0.0.0 porque escucha para todos los dispositivos de una red LAN
app.listen(PORT, "0.0.0.0", () => {
  console.log(`API ejecutándose en el puerto ${PORT}`);
  console.log(`Biblioteca configurada: ${SERIES_DIR}`);
});
