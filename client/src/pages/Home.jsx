import { API_BASE_URL } from '../App';

// Esta página contiene la biblioteca principal de SeriesHub.

function Header({ apiStatus, apiOnline, currentDate, currentTime }) {
  return (
    <header className="header">
      <div className="system-status">

        <p className="status-item">
          <span className="status-dot status-pending" />
          Base de datos
        </p>
        
        <p className="status-item">
          <span
            className={`status-dot ${
              apiOnline === null
                ? "status-pending"
                : apiOnline
                  ? "status-online"
                  : "status-offline"
            }`}
          />
          Backend
          <span className="status-message">{apiStatus}</span>
        </p>
      </div>

      <a className="brand" href="/" aria-label="SeriesHub, página principal">
        <span className="brand-symbol" aria-hidden="true">
          <span>SH</span>
        </span>
        <span className="brand-name">SeriesHub</span>
      </a>

      <div className="date-time">
        <p>{currentDate}</p>
        <p>{currentTime}</p>
      </div>
    </header>
  );
}

function SearchBar({ search, onSearchChange }) {
  return (
    <div className="search-container">
      <label className="visually-hidden" htmlFor="series-search">
        Buscar serie por nombre
      </label>
      <input
        id="series-search"
        className="search-input"
        type="search"
        placeholder="Buscar serie por nombre"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />
    </div>
  );
}

function SeasonCard({ series, season, seasonLabel, coverUrl, onSelect }) {
  return (
    <article className="season-card">
      <button
        className="season-cover"
        type="button"
        onClick={onSelect}
        aria-label={`Abrir ${series}: ${seasonLabel}`}
      >
        {coverUrl ? (
          <img
            className="season-cover-image"
            src={`${API_BASE_URL}${coverUrl}`}
            alt={`Portada de ${series}, temporada ${season}`}
            loading="lazy"
            onError={(event) => event.currentTarget.remove()}
          />
        ) : null}
        <span className="placeholder-mark" aria-hidden="true" />
      </button>
      <p className="season-title">
        {series}{seasonLabel ? `: ${seasonLabel}` : ""}
      </p>
    </article>
  );
}

function SeasonGrid({ seasons, onSelectSeason }) {
  if (seasons.length === 0) {
    return (
      <p className="empty-message">
        No se encontraron temporadas con ese nombre.
      </p>
    );
  }

  //esta funcion dentro de season-grid recorre las temporadas y crea una tarjeta para cada una
  return (
    <section className="season-grid" aria-label="Biblioteca de temporadas">
      {seasons.map((item) => (
        <SeasonCard
          key={item.id}
          series={item.series}
          season={item.season}
          seasonLabel={
            item.season === null
              ? ""
              : item.seasonLabel || `Temporada ${item.season}`
          }
          coverUrl={item.coverUrl}
          onSelect={() => onSelectSeason(item)}
        />
      ))}
    </section>
  );
}

export default function Home({
  apiStatus,
  apiOnline,
  currentDate,
  currentTime,
  search,
  onSearchChange,
  seasons,
  onSelectSeason,
}) {
  return (
    <>
      <Header
        apiStatus={apiStatus}
        apiOnline={apiOnline}
        currentDate={currentDate}
        currentTime={currentTime}
      />
      <main className="main-content">
        <SearchBar search={search} onSearchChange={onSearchChange} />
        <SeasonGrid seasons={seasons} onSelectSeason={onSelectSeason} />
      </main>
    </>
  );
}
