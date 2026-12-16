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

function SeasonCard({ series, season, onSelect }) {
  return (
    <article className="season-card">
      <div
        className="season-cover"
        role="img"
        onClick={onSelect}
        aria-label={`Portada de ${series}, temporada ${season}`}
      >
        <span className="placeholder-mark" aria-hidden="true" />
      </div>
      <p className="season-title">
        {series}: temporada {season}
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

  return (
    <section className="season-grid" aria-label="Biblioteca de temporadas">
      {seasons.map((item) => (
        <SeasonCard
          key={item.id}
          series={item.series}
          season={item.season}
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
