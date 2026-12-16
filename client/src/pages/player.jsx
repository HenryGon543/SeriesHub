
import '../App.css';

function Player({
  seriesName,
  seasonNumber,
  episodes = [],
  currentEpisodeIndex = 0,
  onBack,
  onSelectEpisode,
}) {
  const currentEpisode = episodes[currentEpisodeIndex];

  const goToPreviousEpisode = () => {
    if (currentEpisodeIndex > 0) {
      onSelectEpisode(currentEpisodeIndex - 1);
    }
  };

  const goToNextEpisode = () => {
    if (currentEpisodeIndex < episodes.length - 1) {
      onSelectEpisode(currentEpisodeIndex + 1);
    }
  };

  const videoSrc = currentEpisode?.videoUrl
  ? `${window.location.protocol}//${window.location.hostname}:3000${currentEpisode.videoUrl}`
  : "";

  return (
    <main className="player-page">
      <header className="player-header">
        <button
          className="player-back"
          onClick={onBack}
          aria-label="Volver"
        >
          ‹
        </button>

        <nav className="episode-navigation">
          <button
            className="episode-nav-button"
            onClick={goToPreviousEpisode}
            disabled={currentEpisodeIndex === 0}
          >
            Anterior episodio
          </button>

          <button
            className="episode-nav-button"
            onClick={goToNextEpisode}
            disabled={
              currentEpisodeIndex >= episodes.length - 1
            }
          >
            Siguiente episodio
          </button>
        </nav>
      </header>

      <section className="player-content">
        <div className="episode-heading">
          <h1>
            {'Episodio '}{currentEpisodeIndex + 1}
          </h1>

          <p>
            {seriesName}
            {seasonNumber != null
              ? `: temporada ${seasonNumber}`
              : ''}
          </p>
        </div>
        
        <div className="video-placeholder"> 
            {videoSrc ? ( //aqui es donde se reporduce el video, usa el reproductor nativo del navegador
                <video
                key={currentEpisode.id}
                className="video-player"
                src={videoSrc}
                controls //mantiene los controles de reproducción.
                //autoPlay //el video comienza solo cuando carga el componente
                playsInline //permite reproducir el video dentro de la página en dispositivos compatibles, incluidos los móviles.
                preload="metadata" //permite cargar información básica del video, como su duración, sin solicitar que comience a reproducirse.
                >
                Tu navegador no admite la reproducción de video.
                </video>
            ) : (
                <p>No hay ningún video disponible.</p>
            )}
            </div>
      </section>

    </main>
  );
}

export default Player;
