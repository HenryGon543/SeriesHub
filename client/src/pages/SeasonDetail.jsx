import { API_BASE_URL } from '../App';
// Esta página muestra la información y los episodios de una temporada.
export default function SeasonDetail({
  season,
  onBack,
  onSelectEpisode,
}) {
  return ( 
      // este boton de back debe ser corregido porque solo la parte de hasta arriba se deja seleccionar en mi nivel de zoom por defecto de firefox pero si lo aleja funciona
    <main className="detail-page"> 
      <button
        className="player-back"
        onClick={onBack}
        aria-label="Volver"
      >
        ‹
      </button> 
      
      <section className="detail-layout">
        <div className="season-information">
          <div className="detail-cover-wrapper">
            

            {season.coverUrl ? (
              <img
                className="detail-cover"
                src={`${API_BASE_URL}${season.coverUrl}`}
              />
            ) : (
              <div
                className="detail-cover"
                role="img"
                aria-label={`Portada de ${season.series}: ${
                  season.seasonLabel || `temporada ${season.season}`
                }`}
              />
              
            )}
            
            {/*
            <span className="season-check" aria-label="Temporada">
              ✓
            </span>
            */}
          </div>

          <h1 className="detail-title">
            {season.series}
            {season.season === null
              ? ""
              : `: ${season.seasonLabel || `temporada ${season.season}`}`}
          </h1>
          <p className="season-description">{season.description}</p>
        </div>

        <div className="episode-section">
          {season.episodes.length > 0 ? (

            //esta parte se encarga de enviar el no. de index a app.jsx
            <ul className="episode-list">
              {season.episodes.map((episode, index) => (
                <li key={episode.id}>
                  <button
                    className="episode-item"
                    type="button"
                    onClick={() => onSelectEpisode(index)}
                  >
                    {`Episodio ${index + 1}`}
                  </button>
                </li>
              ))}

            </ul>
          ) : (
            <p className="no-episodes">No hay episodios disponibles.</p>
          )}
        </div>
      </section>
    </main>
  );
}
