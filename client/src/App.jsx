import { useEffect, useState } from "react";
import "./App.css";
import Home from "./pages/Home";
import SeasonDetail from "./pages/SeasonDetail";
import Player from "./pages/player";

//Esto permite que la aplicación use el mismo servidor 
//tanto desde tu computadora como desde otro dispositivo de la red local.
export const API_BASE_URL = `${window.location.protocol}//${window.location.hostname}:3000`;

// El pie de página se comparte entre las dos pantallas.
function Footer() {
  return <footer className="footer">Created by me</footer>;
}

function App() {
  const [apiStatus, setApiStatus] = useState("Comprobando conexión...");
  const [apiOnline, setApiOnline] = useState(null);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [search, setSearch] = useState("");
  const [now, setNow] = useState(() => new Date());
  const [selectedEpisodeIndex, setSelectedEpisodeIndex] = useState(null); //estado que guarda el no. de episodio

  //constantes agregadas para leer la libreria con series reales
  const [seasons, setSeasons] = useState([]);
  const [libraryError, setLibraryError] = useState("");

  // Comprueba el estado del backend existente.
  useEffect(() => {
    //console.log("API_BASE_URL:", API_BASE_URL);
    fetch(`${API_BASE_URL}/api/health`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Error al conectar con el backend");
        }
        return response.json();
      })
      .then((data) => {
        setApiStatus(data.message);
        setApiOnline(true);
      })
      .catch((error) => {
        console.error(error);
        setApiStatus("Sin conexión");
        setApiOnline(false);
      });
  }, []);

  // Actualiza la fecha y la hora que aparecen en el encabezado.
  useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(intervalId);
  }, []);


  // intenta llamar a la biblioteca
  useEffect(() => {
  fetch(`${API_BASE_URL}/api/library`)
    .then((response) => {
      if (!response.ok) {
        throw new Error("No se pudo cargar la biblioteca");
      }

      return response.json();
    })
    .then((data) => {
      setSeasons(data.seasons);
      setLibraryError("");
    })
    .catch((error) => {
      console.error(error);
      setLibraryError(
        "No se pudo cargar la biblioteca multimedia."
      );
    });
}, []);

  // Filtra las temporadas por el nombre de la serie.
  const filteredSeasons = seasons
    .filter((item) =>
      item.series.toLowerCase().includes(search.trim().toLowerCase())
    )
    .sort((a, b) => {
      const seriesComparison = a.series.localeCompare(b.series);
      return seriesComparison !== 0
        ? seriesComparison
        : a.season - b.season;
    });

  const currentDate = new Intl.DateTimeFormat("es-GT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);

  const currentTime = new Intl.DateTimeFormat("es-GT", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);

  return (
    <div className="app-shell">
      {selectedSeason ? (
        selectedEpisodeIndex !== null ? (
          <Player
            seriesName={selectedSeason.series}
            seasonNumber={selectedSeason.season}
            episodes={selectedSeason.episodes}
            currentEpisodeIndex={selectedEpisodeIndex}
            onBack={() => setSelectedEpisodeIndex(null)}
            onSelectEpisode={setSelectedEpisodeIndex}
          />
        ) : (
          <SeasonDetail
            season={selectedSeason}
            onBack={() => {
              setSelectedSeason(null);
              setSelectedEpisodeIndex(null);
            }}
            onSelectEpisode={setSelectedEpisodeIndex}
          />
        )
      ) : (
        <Home
          apiStatus={apiStatus}
          apiOnline={apiOnline}
          currentDate={currentDate}
          currentTime={currentTime}
          search={search}
          onSearchChange={setSearch}
          seasons={filteredSeasons}
          onSelectSeason={setSelectedSeason}
        />
      )}
    </div>
  );
  
}

export default App;
